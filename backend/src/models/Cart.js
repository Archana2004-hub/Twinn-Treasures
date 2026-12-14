const mongoose = require('mongoose');

const builderAddonSchema = new mongoose.Schema(
  {
    name: { type: String, trim: true, required: true },
    price: { type: Number, min: 0, default: 0 },
    quantity: { type: Number, min: 1, default: 1 },
  },
  { _id: false }
);

const builderColorQtySchema = new mongoose.Schema(
  {
    name: { type: String, trim: true, required: true },
    quantity: { type: Number, min: 0, default: 0 },
  },
  { _id: false }
);

const builderConfigSchema = new mongoose.Schema(
  {
    mode: { type: String, enum: ['', 'bouquet', 'hamper'], default: '' },
    bouquetType: { type: String, trim: true, default: '' },
    bouquetStyle: { type: String, trim: true, default: '' },
    roseColor: { type: String, trim: true, default: '' },
    roseCount: { type: Number, min: 0, default: 0 },
    colorQuantities: { type: [builderColorQtySchema], default: [] },
    hamperGroup: { type: String, trim: true, default: '' },
    isCustomized: { type: Boolean, default: false },
    selectedAddons: { type: [builderAddonSchema], default: [] },
  },
  { _id: false }
);

const cartItemSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
    },
    variantId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },
    selectedOption: {
      type: String,
      trim: true,
      default: '',
    },
    selectedSize: {
      type: String,
      trim: true,
      default: '',
    },
    customNote: {
      type: String,
      trim: true,
      maxlength: 250,
      default: '',
    },
    builderConfig: {
      type: builderConfigSchema,
      default: undefined,
    },
    quantity: {
      type: Number,
      required: true,
      min: [1, 'Quantity must be at least 1'],
      default: 1,
    },
  },
  { _id: true }
);

const cartSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    items: {
      type: [cartItemSchema],
      default: [],
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Cart', cartSchema);
