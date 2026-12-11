const express = require('express');
const crypto = require('crypto');
const Cart = require('../models/Cart');
const Order = require('../models/Order');
const Product = require('../models/Product');
const { authenticate, requireRole } = require('../middleware/auth');
const { resolveProductSelection, restoreOrderStock } = require('../utils/variantHelper');
const { purgeExpiredDeliveredOrders } = require('../utils/orderCleanup');

const router = express.Router();

function generateOrderNumber() {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randomPart = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `TT-${datePart}-${randomPart}`;
}

function emitOrderEvent(req, eventName, order) {
  const io = req.app.get('io');
  if (!io) return;
  const userId = order.user?._id ? order.user._id.toString() : order.user.toString();
  io.to('admin').emit(eventName, { order });
  io.to(`user:${userId}`).emit(eventName, { order });
}

// Place order (User only, Cash on Delivery ONLY)
router.post('/', authenticate, requireRole('user'), async (req, res, next) => {
  const decremented = [];

  try {
    const {
      paymentMethod = 'COD',
      shippingAddress,
      giftMessage = '',
      requestedDeliveryDate = '',
    } = req.body;

    if (String(paymentMethod).toUpperCase() !== 'COD') {
      return res.status(400).json({
        message: 'Cash on Delivery (COD) is the only available payment method.',
      });
    }

    if (
      !shippingAddress ||
      !shippingAddress.fullName ||
      !shippingAddress.phone ||
      !shippingAddress.street ||
      !shippingAddress.city ||
      !shippingAddress.state ||
      !shippingAddress.postalCode
    ) {
      return res.status(400).json({
        message:
          'Complete shipping address is required (fullName, phone, street, city, state, postalCode).',
      });
    }

    const cart = await Cart.findOne({ user: req.user._id }).populate('items.product');
    if (!cart || cart.items.length === 0) {
      return res.status(400).json({ message: 'Your shopping cart is empty.' });
    }

    const orderItems = [];
    let totalAmount = 0;

    for (const cartItem of cart.items) {
      const prod = cartItem.product;
      if (!prod) {
        throw Object.assign(new Error('One of the items in your cart no longer exists.'), {
          statusCode: 400,
        });
      }

      const resolved = resolveProductSelection(prod, {
        variantId: cartItem.variantId,
        selectedOption: cartItem.selectedOption,
        selectedSize: cartItem.selectedSize,
        builderConfig: cartItem.builderConfig,
      });

      if (resolved.error) {
        throw Object.assign(
          new Error(`Selected option/size for ${prod.name} is no longer valid.`),
          { statusCode: 400 }
        );
      }

      let updated = null;
      if (resolved.variant) {
        updated = await Product.findOneAndUpdate(
          {
            _id: prod._id,
            isAvailable: true,
            variants: {
              $elemMatch: {
                _id: resolved.variant._id,
                isAvailable: { $ne: false },
                stock: { $gte: cartItem.quantity },
              },
            },
          },
          {
            $inc: {
              'variants.$.stock': -cartItem.quantity,
              stock: -cartItem.quantity,
            },
          },
          { new: true }
        );
      } else {
        updated = await Product.findOneAndUpdate(
          {
            _id: prod._id,
            isAvailable: true,
            stock: { $gte: cartItem.quantity },
          },
          { $inc: { stock: -cartItem.quantity } },
          { new: true }
        );
      }

      if (!updated) {
        const label = [resolved.selectedOption, resolved.selectedSize].filter(Boolean).join(' • ');
        throw Object.assign(
          new Error(
            `Insufficient stock or unavailable item: ${prod.name}${label ? ` (${label})` : ''}. Please review your cart.`
          ),
          { statusCode: 400 }
        );
      }

      decremented.push({
        productId: prod._id,
        variantId: resolved.variant ? resolved.variant._id : null,
        quantity: cartItem.quantity,
      });

      orderItems.push({
        product: prod._id,
        name: prod.name,
        variantId: resolved.variant ? resolved.variant._id : null,
        selectedOption: resolved.selectedOption,
        selectedSize: resolved.selectedSize,
        customNote: cartItem.customNote || '',
        builderConfig: resolved.builderConfig,
        price: resolved.unitPrice,
        imageUrl: prod.imageUrl,
        quantity: cartItem.quantity,
      });

      totalAmount += resolved.unitPrice * cartItem.quantity;
    }

    totalAmount = Number(totalAmount.toFixed(2));

    const order = await Order.create({
      orderNumber: generateOrderNumber(),
      user: req.user._id,
      items: orderItems,
      totalAmount,
      giftMessage: String(giftMessage || '').trim(),
      requestedDeliveryDate: String(requestedDeliveryDate || '').trim(),
      paymentMethod: 'COD',
      paymentStatus: 'Pending',
      shippingAddress: {
        fullName: String(shippingAddress.fullName).trim(),
        phone: String(shippingAddress.phone).trim(),
        street: String(shippingAddress.street).trim(),
        city: String(shippingAddress.city).trim(),
        state: String(shippingAddress.state).trim(),
        postalCode: String(shippingAddress.postalCode).trim(),
        notes: shippingAddress.notes ? String(shippingAddress.notes).trim() : '',
      },
      status: 'Order Placed',
      statusHistory: [
        {
          status: 'Order Placed',
          note: 'Order placed via Cash on Delivery (COD).',
          updatedBy: req.user._id,
          timestamp: new Date(),
        },
      ],
    });

    cart.items = [];
    await cart.save();

    const populatedOrder = await Order.findById(order._id).populate(
      'user',
      'name email phone'
    );

    emitOrderEvent(req, 'order:created', populatedOrder || order);

    return res.status(201).json({
      message: 'Gift order placed successfully with Cash on Delivery.',
      order: populatedOrder || order,
    });
  } catch (err) {
    for (const entry of decremented) {
      if (entry.variantId) {
        await Product.findOneAndUpdate(
          { _id: entry.productId, 'variants._id': entry.variantId },
          {
            $inc: {
              'variants.$.stock': entry.quantity,
              stock: entry.quantity,
            },
          }
        ).catch(() => {});
      } else {
        await Product.findByIdAndUpdate(entry.productId, {
          $inc: { stock: entry.quantity },
        }).catch(() => {});
      }
    }
    return next(err);
  }
});

// Get logged-in user's orders (auto-purges delivered orders older than 7 days)
router.get('/my', authenticate, requireRole('user'), async (req, res, next) => {
  try {
    await purgeExpiredDeliveredOrders();
    const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 });
    return res.json({ orders });
  } catch (err) {
    return next(err);
  }
});

// Get single order (owner user OR admin)
router.get('/:id', authenticate, async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id).populate('user', 'name email phone');
    if (!order) {
      return res.status(404).json({ message: 'Order not found.' });
    }

    const isOwner = order.user._id.toString() === req.user._id.toString();
    if (!isOwner && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied for this order.' });
    }

    return res.json({ order });
  } catch (err) {
    return next(err);
  }
});

// Customer cancel order (allowed while Order Placed or Order Confirmed)
router.patch('/:id/cancel', authenticate, requireRole('user'), async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ message: 'Order not found.' });
    }
    if (order.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Access denied for this order.' });
    }

    if (!['Order Placed', 'Order Confirmed'].includes(order.status)) {
      return res.status(400).json({
        message: `Order cannot be cancelled once it is "${order.status}".`,
      });
    }

    await restoreOrderStock(order);

    order.status = 'Cancelled';
    order.paymentStatus = 'Cancelled';
    order.statusHistory.push({
      status: 'Cancelled',
      note: req.body.reason
        ? `Cancelled by customer: ${String(req.body.reason).trim()}`
        : 'Cancelled by customer.',
      updatedBy: req.user._id,
      timestamp: new Date(),
    });

    await order.save();
    emitOrderEvent(req, 'order:updated', order);

    return res.json({
      message: 'Order cancelled and stock restored.',
      order,
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
