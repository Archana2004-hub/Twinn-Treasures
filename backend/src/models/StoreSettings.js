const mongoose = require('mongoose');

const storeSettingsSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      required: true,
      unique: true,
      default: 'global',
    },
    whatsappEnabled: {
      type: Boolean,
      default: true,
    },
    whatsappNumber: {
      type: String,
      trim: true,
      default: '919788389197',
    },
    whatsappDisplay: {
      type: String,
      trim: true,
      default: '9788389197',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('StoreSettings', storeSettingsSchema);
