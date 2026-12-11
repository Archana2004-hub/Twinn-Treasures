const express = require('express');
const Cart = require('../models/Cart');
const Product = require('../models/Product');
const { authenticate, requireRole } = require('../middleware/auth');
const {
  resolveProductSelection,
  buildSelectionKey,
} = require('../utils/variantHelper');

const router = express.Router();

async function getFormattedCart(userId) {
  let cart = await Cart.findOne({ user: userId }).populate('items.product');
  if (!cart) {
    cart = await Cart.create({ user: userId, items: [] });
  }

  // Remove orphaned references if a product was deleted
  const validItems = cart.items.filter((item) => Boolean(item.product));
  if (validItems.length !== cart.items.length) {
    cart.items = validItems.map((i) => ({
      _id: i._id,
      product: i.product._id,
      variantId: i.variantId || null,
      selectedOption: i.selectedOption || '',
      selectedSize: i.selectedSize || '',
      customNote: i.customNote || '',
      builderConfig: i.builderConfig || undefined,
      quantity: i.quantity,
    }));
    await cart.save();
    await cart.populate('items.product');
  }

  const items = cart.items.map((item) => {
    const prod = item.product;
    const resolved = resolveProductSelection(prod, {
      variantId: item.variantId,
      selectedOption: item.selectedOption,
      selectedSize: item.selectedSize,
      builderConfig: item.builderConfig,
    });

    const unitPrice = resolved.error ? Number(prod.price) : resolved.unitPrice;
    const availableStock = resolved.error ? 0 : resolved.availableStock;
    const lineTotal = Number((unitPrice * item.quantity).toFixed(2));

    return {
      _id: item._id,
      product: prod,
      variantId: item.variantId || (resolved.variant ? resolved.variant._id : null),
      selectedOption: resolved.selectedOption || item.selectedOption,
      selectedSize: resolved.selectedSize || item.selectedSize,
      customNote: item.customNote || '',
      builderConfig: resolved.builderConfig || item.builderConfig || undefined,
      unitPrice,
      availableStock,
      quantity: item.quantity,
      lineTotal,
    };
  });

  const subtotal = Number(
    items.reduce((sum, item) => sum + item.lineTotal, 0).toFixed(2)
  );
  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);

  return {
    id: cart._id,
    items,
    subtotal,
    totalItems,
  };
}

// All cart routes are for customer ('user') accounts
router.use(authenticate, requireRole('user'));

router.get('/', async (req, res, next) => {
  try {
    const cart = await getFormattedCart(req.user._id);
    return res.json({ cart });
  } catch (err) {
    return next(err);
  }
});

router.post('/items', async (req, res, next) => {
  try {
    const {
      productId,
      variantId = null,
      selectedOption = '',
      selectedSize = '',
      customNote = '',
      builderConfig = null,
      quantity = 1,
    } = req.body;
    const qty = parseInt(quantity, 10);
    if (!productId || Number.isNaN(qty) || qty < 1) {
      return res.status(400).json({ message: 'Valid productId and quantity (>= 1) are required.' });
    }

    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ message: 'Product not found.' });
    }
    if (!product.isAvailable) {
      return res.status(400).json({ message: 'This item is currently unavailable.' });
    }

    const resolved = resolveProductSelection(product, {
      variantId,
      selectedOption,
      selectedSize,
      builderConfig,
    });
    if (resolved.error) {
      return res.status(400).json({ message: resolved.error });
    }

    if (resolved.availableStock <= 0) {
      return res.status(400).json({ message: 'Selected option/size is currently out of stock.' });
    }

    const resolvedVariantId = resolved.variant ? resolved.variant._id.toString() : null;
    const normalizedNote = String(customNote || '').trim();
    const targetKey = buildSelectionKey(
      productId,
      resolvedVariantId,
      normalizedNote,
      resolved.builderConfig
    );

    let cart = await Cart.findOne({ user: req.user._id });
    if (!cart) {
      cart = await Cart.create({ user: req.user._id, items: [] });
    }

    const existingIndex = cart.items.findIndex((item) => {
      const itemKey = buildSelectionKey(
        item.product.toString(),
        item.variantId ? item.variantId.toString() : null,
        item.customNote || '',
        item.builderConfig
      );
      return itemKey === targetKey;
    });

    const nextQty =
      existingIndex > -1 ? cart.items[existingIndex].quantity + qty : qty;

    if (nextQty > resolved.availableStock) {
      const label = [resolved.selectedOption, resolved.selectedSize].filter(Boolean).join(' • ');
      return res.status(400).json({
        message: `Only ${resolved.availableStock} unit(s) available in stock for ${product.name}${label ? ` (${label})` : ''}.`,
      });
    }

    if (existingIndex > -1) {
      cart.items[existingIndex].quantity = nextQty;
    } else {
      cart.items.push({
        product: product._id,
        variantId: resolved.variant ? resolved.variant._id : null,
        selectedOption: resolved.selectedOption,
        selectedSize: resolved.selectedSize,
        customNote: normalizedNote,
        builderConfig: resolved.builderConfig,
        quantity: qty,
      });
    }

    await cart.save();
    const formatted = await getFormattedCart(req.user._id);
    return res.status(200).json({
      message: 'Cart updated.',
      cart: formatted,
    });
  } catch (err) {
    return next(err);
  }
});

router.put('/items/:itemId', async (req, res, next) => {
  try {
    const { itemId } = req.params;
    const qty = parseInt(req.body.quantity, 10);

    if (Number.isNaN(qty)) {
      return res.status(400).json({ message: 'Valid quantity is required.' });
    }

    const cart = await Cart.findOne({ user: req.user._id });
    if (!cart) {
      return res.status(404).json({ message: 'Cart is empty.' });
    }

    // Match by cart subdocument _id first, then fallback to product _id
    let idx = cart.items.findIndex((i) => i._id && i._id.toString() === itemId);
    if (idx === -1) {
      idx = cart.items.findIndex((i) => i.product.toString() === itemId);
    }
    if (idx === -1) {
      return res.status(404).json({ message: 'Item not found in cart.' });
    }

    if (qty <= 0) {
      cart.items.splice(idx, 1);
      await cart.save();
      const formatted = await getFormattedCart(req.user._id);
      return res.json({ message: 'Item removed from cart.', cart: formatted });
    }

    const cartItem = cart.items[idx];
    const product = await Product.findById(cartItem.product);
    if (!product || !product.isAvailable) {
      return res.status(400).json({ message: 'Product is no longer available.' });
    }

    const resolved = resolveProductSelection(product, {
      variantId: cartItem.variantId,
      selectedOption: cartItem.selectedOption,
      selectedSize: cartItem.selectedSize,
      builderConfig: cartItem.builderConfig,
    });

    if (resolved.error || resolved.availableStock <= 0) {
      return res.status(400).json({ message: 'Selected option/size is no longer available.' });
    }
    if (qty > resolved.availableStock) {
      return res.status(400).json({
        message: `Only ${resolved.availableStock} unit(s) available for ${product.name}.`,
      });
    }

    cart.items[idx].quantity = qty;
    await cart.save();
    const formatted = await getFormattedCart(req.user._id);
    return res.json({ message: 'Quantity updated.', cart: formatted });
  } catch (err) {
    return next(err);
  }
});

router.delete('/items/:itemId', async (req, res, next) => {
  try {
    const { itemId } = req.params;
    const cart = await Cart.findOne({ user: req.user._id });
    if (!cart) {
      const formatted = await getFormattedCart(req.user._id);
      return res.json({ message: 'Cart is empty.', cart: formatted });
    }

    const hasSubId = cart.items.some((i) => i._id && i._id.toString() === itemId);
    cart.items = cart.items.filter((i) =>
      hasSubId
        ? i._id.toString() !== itemId
        : i.product.toString() !== itemId
    );
    await cart.save();
    const formatted = await getFormattedCart(req.user._id);
    return res.json({ message: 'Item removed from cart.', cart: formatted });
  } catch (err) {
    return next(err);
  }
});

router.delete('/', async (req, res, next) => {
  try {
    await Cart.findOneAndUpdate({ user: req.user._id }, { items: [] });
    const formatted = await getFormattedCart(req.user._id);
    return res.json({ message: 'Cart cleared.', cart: formatted });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
