const Order = require('../models/Order');
const StoreStats = require('../models/StoreStats');

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

async function purgeExpiredDeliveredOrders(now = new Date()) {
  const cutoff = new Date(now.getTime() - SEVEN_DAYS_MS);
  let purgedCount = 0;
  let purgedRevenue = 0;

  while (true) {
    const deleted = await Order.findOneAndDelete({
      status: 'Delivered',
      $or: [
        { deliveredAt: { $ne: null, $lte: cutoff } },
        { deliveredAt: null, updatedAt: { $lte: cutoff } },
      ],
    }).select('_id totalAmount');

    if (!deleted) break;
    purgedCount += 1;
    purgedRevenue += Number(deleted.totalAmount || 0);
  }

  purgedRevenue = Number(purgedRevenue.toFixed(2));
  if (purgedCount > 0) {
    await StoreStats.findOneAndUpdate(
      { key: 'global' },
      {
        $inc: {
          archivedTotalOrders: purgedCount,
          archivedDeliveredOrders: purgedCount,
          archivedTotalRevenue: purgedRevenue,
        },
      },
      { upsert: true, new: true }
    );
  }

  return { purgedCount, purgedRevenue };
}

async function getArchivedStats() {
  const doc = await StoreStats.findOne({ key: 'global' });
  return {
    archivedTotalOrders: doc?.archivedTotalOrders || 0,
    archivedDeliveredOrders: doc?.archivedDeliveredOrders || 0,
    archivedTotalRevenue: Number((doc?.archivedTotalRevenue || 0).toFixed(2)),
  };
}

module.exports = {
  SEVEN_DAYS_MS,
  purgeExpiredDeliveredOrders,
  getArchivedStats,
};
