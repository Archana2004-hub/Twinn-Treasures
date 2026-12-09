const mongoose = require('mongoose');

const storeStatsSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      required: true,
      unique: true,
      default: 'global',
    },
    archivedTotalOrders: {
      type: Number,
      default: 0,
      min: 0,
    },
    archivedDeliveredOrders: {
      type: Number,
      default: 0,
      min: 0,
    },
    archivedTotalRevenue: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('StoreStats', storeStatsSchema);
