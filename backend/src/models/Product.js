const mongoose = require('mongoose');
const { PRODUCT_CATEGORIES } = require('../constants/orderStatus');

const productVariantSchema = new mongoose.Schema(
  {
    option: {
      type: String,
      trim: true,
      default: '',
      maxlength: [80, 'Option name cannot exceed 80 characters'],
    },
    size: {
      type: String,
      trim: true,
      default: '',
      maxlength: [60, 'Size label cannot exceed 60 characters'],
    },
    price: {
      type: Number,
      required: [true, 'Variant rate is required'],
      min: [0, 'Variant rate cannot be negative'],
    },
    stock: {
      type: Number,
      required: [true, 'Variant stock is required'],
      min: [0, 'Variant stock cannot be negative'],
      default: 0,
    },
    isAvailable: {
      type: Boolean,
      default: true,
    },
  },
  { _id: true }
);

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true,
      minlength: [2, 'Product name must be at least 2 characters'],
      maxlength: [140, 'Product name cannot exceed 140 characters'],
    },
    description: {
      type: String,
      required: [true, 'Product description is required'],
      trim: true,
      maxlength: [2000, 'Description cannot exceed 2000 characters'],
    },
    price: {
      type: Number,
      required: [true, 'Product price is required'],
      min: [0, 'Price cannot be negative'],
    },
    category: {
      type: String,
      enum: PRODUCT_CATEGORIES,
      default: 'Photo Frames',
    },
    brand: {
      type: String,
      trim: true,
      default: 'Twinn Treasures',
    },
    packInfo: {
      type: String,
      trim: true,
      default: 'Gift Boxed',
    },
    isCustomizable: {
      type: Boolean,
      default: false,
    },
    hasVariants: {
      type: Boolean,
      default: false,
    },
    variants: {
      type: [productVariantSchema],
      default: [],
    },
    imageUrl: {
      type: String,
      required: [true, 'Product image URL is required'],
      trim: true,
    },
    imagePublicId: {
      type: String,
      trim: true,
      default: '',
    },
    stock: {
      type: Number,
      required: [true, 'Stock quantity is required'],
      min: [0, 'Stock cannot be negative'],
      default: 0,
    },
    isAvailable: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

productSchema.pre('validate', function syncVariantSummary(next) {
  if (this.hasVariants) {
    if (!Array.isArray(this.variants) || this.variants.length === 0) {
      this.invalidate(
        'variants',
        'At least one Option / Size rate row is required when variants are enabled.'
      );
      return next();
    }

    for (const v of this.variants) {
      const hasOption = Boolean(v.option && v.option.trim());
      const hasSize = Boolean(v.size && v.size.trim());
      if (!hasOption && !hasSize) {
        this.invalidate(
          'variants',
          'Each variant must specify at least an Option (e.g. Wooden) or a Size (e.g. 8x12").'
        );
        return next();
      }
    }

    const availableVariants = this.variants.filter((v) => v.isAvailable !== false);
    const pricePool = availableVariants.length > 0 ? availableVariants : this.variants;
    this.price = Math.min(...pricePool.map((v) => Number(v.price) || 0));
    this.stock = availableVariants.reduce(
      (sum, v) => sum + Math.max(0, Number(v.stock) || 0),
      0
    );
  }
  return next();
});

productSchema.index({ name: 'text', description: 'text', brand: 'text' });

module.exports = mongoose.model('Product', productSchema);
