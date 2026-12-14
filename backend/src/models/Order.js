const mongoose = require('mongoose');
const { ORDER_STATUSES } = require('../constants/orderStatus');

const orderBuilderAddonSchema = new mongoose.Schema(
  {
    name: { type: String, trim: true, required: true },
    price: { type: Number, min: 0, default: 0 },
    quantity: { type: Number, min: 1, default: 1 },
  },
  { _id: false }
);

const orderBuilderColorQtySchema = new mongoose.Schema(
  {
    name: { type: String, trim: true, required: true },
    quantity: { type: Number, min: 0, default: 0 },
  },
  { _id: false }
);

const orderBuilderConfigSchema = new mongoose.Schema(
  {
    mode: { type: String, enum: ['', 'bouquet', 'hamper'], default: '' },
    bouquetType: { type: String, trim: true, default: '' },
    bouquetStyle: { type: String, trim: true, default: '' },
    roseColor: { type: String, trim: true, default: '' },
    roseCount: { type: Number, min: 0, default: 0 },
    colorQuantities: { type: [orderBuilderColorQtySchema], default: [] },
    hamperGroup: { type: String, trim: true, default: '' },
    isCustomized: { type: Boolean, default: false },
    selectedAddons: { type: [orderBuilderAddonSchema], default: [] },
  },
  { _id: false }
);

const orderItemSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
    },
    name: { type: String, required: true, trim: true },
    variantId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },
    selectedOption: { type: String, trim: true, default: '' },
    selectedSize: { type: String, trim: true, default: '' },
    customNote: { type: String, trim: true, default: '' },
    builderConfig: {
      type: orderBuilderConfigSchema,
      default: undefined,
    },
    price: { type: Number, required: true, min: 0 },
    imageUrl: { type: String, required: true, trim: true },
    quantity: { type: Number, required: true, min: 1 },
  },
  { _id: false }
);

const statusHistorySchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: ORDER_STATUSES,
      required: true,
    },
    note: { type: String, trim: true, default: '' },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const shippingAddressSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    street: { type: String, required: true, trim: true },
    city: { type: String, required: true, trim: true },
    state: { type: String, required: true, trim: true },
    postalCode: { type: String, required: true, trim: true },
    notes: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    orderNumber: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    items: {
      type: [orderItemSchema],
      required: true,
      validate: {
        validator: (items) => Array.isArray(items) && items.length > 0,
        message: 'Order must contain at least one item',
      },
    },
    totalAmount: {
      type: Number,
      required: true,
      min: [0, 'Total amount cannot be negative'],
    },
    giftMessage: {
      type: String,
      trim: true,
      maxlength: 300,
      default: '',
    },
    requestedDeliveryDate: {
      type: String,
      trim: true,
      maxlength: 40,
      default: '',
    },
    paymentMethod: {
      type: String,
      enum: ['COD'],
      default: 'COD',
      required: true,
    },
    paymentStatus: {
      type: String,
      enum: ['Pending', 'Collected', 'Cancelled'],
      default: 'Pending',
    },
    shippingAddress: {
      type: shippingAddressSchema,
      required: true,
    },
    status: {
      type: String,
      enum: ORDER_STATUSES,
      default: 'Order Placed',
      index: true,
    },
    deliveredAt: {
      type: Date,
      default: null,
      index: true,
    },
    statusHistory: {
      type: [statusHistorySchema],
      default: [],
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Order', orderSchema);
