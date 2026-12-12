const mongoose = require('mongoose');

const productGalleryImageSchema = new mongoose.Schema(
  {
    url: { type: String, required: true, trim: true },
    publicId: { type: String, trim: true, default: '' },
    optionTag: { type: String, trim: true, default: '', maxlength: 80 },
  },
  { _id: true }
);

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

const bouquetTypeSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 60 }, // Natural | Artificial
    perRosePrice: { type: Number, required: true, min: 0, default: 30 },
    photoExtraPrice: { type: Number, required: true, min: 0, default: 100 },
    chocolateExtraPrice: { type: Number, required: true, min: 0, default: 120 },
    customBasePrice: { type: Number, required: true, min: 0, default: 50 },
    minRoses: { type: Number, min: 1, default: 1 },
    maxRoses: { type: Number, min: 1, default: 50 },
    isAvailable: { type: Boolean, default: true },
  },
  { _id: true }
);

const bouquetColorSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 60 },
    isAvailable: { type: Boolean, default: true },
  },
  { _id: true }
);

const customAddonItemSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    price: { type: Number, required: true, min: 0, default: 0 },
    isAvailable: { type: Boolean, default: true },
  },
  { _id: true }
);

const hamperGroupSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 60 }, // Girls | Boys
    basePrice: { type: Number, min: 0, default: 0 },
    customExtraPrice: { type: Number, min: 0, default: 0 },
    isAvailable: { type: Boolean, default: true },
    items: { type: [customAddonItemSchema], default: [] },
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
      required: [true, 'Category is required'],
      trim: true,
      default: 'Photo Frames',
      maxlength: [60, 'Category cannot exceed 60 characters'],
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
    bouquetConfig: {
      enabled: { type: Boolean, default: false },
      types: { type: [bouquetTypeSchema], default: [] },
      colors: { type: [bouquetColorSchema], default: [] },
      customItems: { type: [customAddonItemSchema], default: [] },
    },
    hamperConfig: {
      enabled: { type: Boolean, default: false },
      allowCustomOption: { type: Boolean, default: true },
      groups: { type: [hamperGroupSchema], default: [] },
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
    images: {
      type: [productGalleryImageSchema],
      default: [],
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
  if (this.bouquetConfig && this.bouquetConfig.enabled) {
    const types = Array.isArray(this.bouquetConfig.types)
      ? this.bouquetConfig.types
      : [];
    if (types.length === 0) {
      this.invalidate(
        'bouquetConfig.types',
        'At least one bouquet type (e.g. Natural or Artificial) is required.'
      );
      return next();
    }
    const availTypes = types.filter((t) => t.isAvailable !== false);
    const pool = availTypes.length > 0 ? availTypes : types;
    this.price = Math.min(...pool.map((t) => Math.max(0, Number(t.perRosePrice) || 0)));
    return next();
  }

  if (this.hamperConfig && this.hamperConfig.enabled) {
    const groups = Array.isArray(this.hamperConfig.groups)
      ? this.hamperConfig.groups
      : [];
    if (groups.length === 0) {
      this.invalidate(
        'hamperConfig.groups',
        'At least one hamper group (e.g. Girls or Boys) is required.'
      );
      return next();
    }
    const availGroups = groups.filter((g) => g.isAvailable !== false);
    const pool = availGroups.length > 0 ? availGroups : groups;
    const minStarts = pool.map((g) => {
      const base = Math.max(0, Number(g.basePrice) || 0);
      if (base > 0) return base;
      const availItems = (g.items || []).filter((it) => it.isAvailable !== false);
      if (availItems.length > 0) {
        return Math.min(...availItems.map((it) => Math.max(0, Number(it.price) || 0)));
      }
      return 0;
    });
    this.price = Math.min(...minStarts);
    return next();
  }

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
