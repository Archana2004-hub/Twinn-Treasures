const express = require('express');
const Order = require('../models/Order');
const Product = require('../models/Product');
const { ORDER_STATUSES } = require('../constants/orderStatus');
const { authenticate, requireRole } = require('../middleware/auth');
const { restoreOrderStock } = require('../utils/variantHelper');
const { purgeExpiredDeliveredOrders, getArchivedStats } = require('../utils/orderCleanup');

const router = express.Router();

router.use(authenticate, requireRole('admin'));

// Admin: View all customer orders + dashboard stats (preserves archived totals after 7-day history purge)
router.get('/orders', async (req, res, next) => {
  try {
    await purgeExpiredDeliveredOrders();
    const { status = '', q = '' } = req.query;
    const filter = {};

    if (status && status !== 'All') {
      if (!ORDER_STATUSES.includes(status)) {
        return res.status(400).json({ message: `Invalid status filter: ${status}` });
      }
      filter.status = status;
    }

    if (q && String(q).trim()) {
      const regex = new RegExp(String(q).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [
        { orderNumber: regex },
        { 'shippingAddress.fullName': regex },
        { 'shippingAddress.phone': regex },
      ];
    }

    const [orders, allOrders, archived, totalProducts, lowStockProducts, outOfStockProducts] =
      await Promise.all([
        Order.find(filter)
          .populate('user', 'name email phone')
          .sort({ createdAt: -1 }),
        Order.find({}, 'status totalAmount'),
        getArchivedStats(),
        Product.countDocuments(),
        Product.countDocuments({ stock: { $gt: 0, $lte: 10 } }),
        Product.countDocuments({ $or: [{ stock: 0 }, { isAvailable: false }] }),
      ]);

    const recentRevenue = allOrders
      .filter((o) => o.status !== 'Cancelled')
      .reduce((sum, o) => sum + (o.totalAmount || 0), 0);

    const stats = {
      totalOrders: allOrders.length + archived.archivedTotalOrders,
      activeOrders: allOrders.filter(
        (o) => !['Delivered', 'Cancelled'].includes(o.status)
      ).length,
      deliveredOrders:
        allOrders.filter((o) => o.status === 'Delivered').length +
        archived.archivedDeliveredOrders,
      cancelledOrders: allOrders.filter((o) => o.status === 'Cancelled').length,
      totalRevenue: Number((recentRevenue + archived.archivedTotalRevenue).toFixed(2)),
      totalProducts,
      lowStockProducts,
      outOfStockProducts,
    };

    return res.json({
      orders,
      stats,
      orderStatuses: ORDER_STATUSES,
    });
  } catch (err) {
    return next(err);
  }
});

// Admin: Update order status
router.patch('/orders/:id/status', async (req, res, next) => {
  try {
    const { status, note = '' } = req.body;

    if (!status || !ORDER_STATUSES.includes(status)) {
      return res.status(400).json({
        message: `Invalid status. Allowed values: ${ORDER_STATUSES.join(', ')}`,
      });
    }

    const order = await Order.findById(req.params.id).populate('user', 'name email phone');
    if (!order) {
      return res.status(404).json({ message: 'Order not found.' });
    }

    if (
      ['Delivered', 'Cancelled'].includes(order.status) &&
      order.status !== status
    ) {
      return res.status(400).json({
        message: `Cannot update status once order is finalized as "${order.status}".`,
      });
    }

    if (order.status !== status) {
      if (status === 'Cancelled') {
        await restoreOrderStock(order);
        order.paymentStatus = 'Cancelled';
      } else if (status === 'Delivered') {
        order.paymentStatus = 'Collected';
        order.deliveredAt = new Date();
      }

      order.status = status;
      order.statusHistory.push({
        status,
        note: String(note || `Order marked as ${status}.`).trim(),
        updatedBy: req.user._id,
        timestamp: new Date(),
      });

      await order.save();

      const io = req.app.get('io');
      if (io) {
        const userId = order.user?._id ? order.user._id.toString() : order.user.toString();
        io.to('admin').emit('order:updated', { order });
        io.to(`user:${userId}`).emit('order:updated', { order });
      }
    }

    return res.json({
      message: `Order status updated to "${order.status}".`,
      order,
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
