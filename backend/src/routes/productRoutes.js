const express = require('express');
const Product = require('../models/Product');
const Category = require('../models/Category');
const { ensureDefaultCategories } = require('./categoryRoutes');
const { authenticate, optionalAuth, requireRole } = require('../middleware/auth');
const { uploadImage } = require('../middleware/upload');
const {
  uploadBufferToCloudinary,
  deleteFromCloudinary,
} = require('../config/cloudinary');
const {
  parseVariantsPayload,
  parseGalleryImagesPayload,
  parseBouquetConfigPayload,
  parseHamperConfigPayload,
} = require('../utils/variantHelper');

const router = express.Router();

function parseBoolean(val, fallback) {
  if (val === undefined || val === null || val === '') return fallback;
  if (typeof val === 'boolean') return val;
  if (val === 'true' || val === '1') return true;
  if (val === 'false' || val === '0') return false;
  return fallback;
}

// Browse products (Users see available products; Admin can include unavailable)
router.get('/', optionalAuth, async (req, res, next) => {
  try {
    const {
      q = '',
      category = '',
      includeUnavailable = 'false',
      page = '1',
      limit = '50',
    } = req.query;

    const isAdmin = req.user && req.user.role === 'admin';
    const filter = {};

    if (!isAdmin || includeUnavailable !== 'true') {
      filter.isAvailable = true;
    }

    if (category && category !== 'All') {
      filter.category = category;
    }

    if (q && String(q).trim()) {
      const regex = new RegExp(String(q).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [
        { name: regex },
        { description: regex },
        { brand: regex },
        { 'variants.option': regex },
        { 'variants.size': regex },
      ];
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 50));
    const skip = (pageNum - 1) * limitNum;

    await ensureDefaultCategories();
    const [products, total, categoryDocs] = await Promise.all([
      Product.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limitNum),
      Product.countDocuments(filter),
      Category.find({ isActive: true }).sort({ sortOrder: 1, createdAt: 1 }),
    ]);

    return res.json({
      products,
      total,
      page: pageNum,
      totalPages: Math.ceil(total / limitNum) || 1,
      categories: categoryDocs.map((c) => c.name),
    });
  } catch (err) {
    return next(err);
  }
});

// Get single product details
router.get('/:id', async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found.' });
    }
    return res.json({ product });
  } catch (err) {
    return next(err);
  }
});

// Admin: Create new product (supports option & size variants with dynamic pricing)
router.post(
  '/',
  authenticate,
  requireRole('admin'),
  uploadImage.single('image'),
  async (req, res, next) => {
    try {
      const {
        name,
        description,
        price,
        category,
        brand,
        packInfo,
        isCustomizable,
        hasVariants,
        variants: rawVariants,
        bouquetConfig: rawBouquetConfig,
        hamperConfig: rawHamperConfig,
        stock,
        isAvailable,
        imageUrl: bodyImageUrl,
        imagePublicId: bodyPublicId,
        images: rawImages,
      } = req.body;

      let imageUrl = bodyImageUrl ? String(bodyImageUrl).trim() : '';
      let imagePublicId = bodyPublicId ? String(bodyPublicId).trim() : '';
      const parsedImages = parseGalleryImagesPayload(rawImages) || [];

      if (req.file) {
        const baseUrl = `${req.protocol}://${req.get('host')}`;
        const uploaded = await uploadBufferToCloudinary(
          req.file.buffer,
          'twinn-treasures/products',
          { mimeType: req.file.mimetype, baseUrl }
        );
        imageUrl = uploaded.imageUrl;
        imagePublicId = uploaded.imagePublicId;
      }

      if (!imageUrl && parsedImages.length > 0) {
        imageUrl = parsedImages[0].url;
        imagePublicId = parsedImages[0].publicId || '';
      }

      if (!imageUrl) {
        return res.status(400).json({
          message: 'Product image is required. Upload an image file or provide an imageUrl.',
        });
      }

      const parsedVariants = parseVariantsPayload(rawVariants);
      const parsedBouquet = parseBouquetConfigPayload(rawBouquetConfig);
      const parsedHamper = parseHamperConfigPayload(rawHamperConfig);
      const variantsEnabled =
        parsedBouquet?.enabled || parsedHamper?.enabled
          ? false
          : parseBoolean(
              hasVariants,
              Boolean(parsedVariants && parsedVariants.length > 0)
            );

      const product = await Product.create({
        name,
        description,
        price: Number(price ?? 0),
        category: category || 'Photo Frames',
        brand: brand || 'Twinn Treasures',
        packInfo: packInfo || 'Gift Boxed',
        isCustomizable: parseBoolean(isCustomizable, false),
        hasVariants: variantsEnabled,
        variants: variantsEnabled ? parsedVariants || [] : [],
        ...(parsedBouquet ? { bouquetConfig: parsedBouquet } : {}),
        ...(parsedHamper ? { hamperConfig: parsedHamper } : {}),
        stock: Number(stock ?? 0),
        isAvailable: parseBoolean(isAvailable, true),
        imageUrl,
        imagePublicId,
        images: parsedImages,
      });

      return res.status(201).json({
        message: 'Gift item added successfully.',
        product,
      });
    } catch (err) {
      return next(err);
    }
  }
);

// Admin: Edit product details, variant rates, descriptions, stock, availability, or image
router.put(
  '/:id',
  authenticate,
  requireRole('admin'),
  uploadImage.single('image'),
  async (req, res, next) => {
    try {
      const product = await Product.findById(req.params.id);
      if (!product) {
        return res.status(404).json({ message: 'Product not found.' });
      }

      const {
        name,
        description,
        price,
        category,
        brand,
        packInfo,
        isCustomizable,
        hasVariants,
        variants: rawVariants,
        bouquetConfig: rawBouquetConfig,
        hamperConfig: rawHamperConfig,
        stock,
        isAvailable,
        imageUrl: bodyImageUrl,
        imagePublicId: bodyPublicId,
        images: rawImages,
      } = req.body;

      if (name !== undefined) product.name = name;
      if (description !== undefined) product.description = description;
      if (price !== undefined) product.price = Number(price);
      if (category !== undefined) product.category = category;
      if (brand !== undefined) product.brand = brand;
      if (packInfo !== undefined) product.packInfo = packInfo;
      if (isCustomizable !== undefined) {
        product.isCustomizable = parseBoolean(isCustomizable, product.isCustomizable);
      }

      const parsedVariants = parseVariantsPayload(rawVariants);
      const parsedBouquet = parseBouquetConfigPayload(rawBouquetConfig);
      const parsedHamper = parseHamperConfigPayload(rawHamperConfig);
      if (hasVariants !== undefined) {
        product.hasVariants = parseBoolean(hasVariants, product.hasVariants);
      }
      if (parsedVariants !== undefined) {
        product.variants = parsedVariants;
        if (hasVariants === undefined) {
          product.hasVariants = parsedVariants.length > 0;
        }
      }
      if (parsedBouquet !== undefined) {
        product.bouquetConfig = parsedBouquet;
        if (parsedBouquet.enabled) {
          product.hasVariants = false;
        }
      }
      if (parsedHamper !== undefined) {
        product.hamperConfig = parsedHamper;
        if (parsedHamper.enabled) {
          product.hasVariants = false;
        }
      }
      if (!product.hasVariants) {
        product.variants = [];
      }

      if (stock !== undefined) product.stock = Number(stock);
      if (isAvailable !== undefined) {
        product.isAvailable = parseBoolean(isAvailable, product.isAvailable);
      }

      const parsedImages = parseGalleryImagesPayload(rawImages);
      const removedPublicIds = [];
      if (parsedImages !== undefined) {
        const nextIds = new Set(parsedImages.map((img) => img.publicId).filter(Boolean));
        for (const oldImg of product.images || []) {
          if (oldImg.publicId && !nextIds.has(oldImg.publicId)) {
            removedPublicIds.push(oldImg.publicId);
          }
        }
        product.images = parsedImages;
      }

      if (req.file) {
        const oldPublicId = product.imagePublicId;
        const baseUrl = `${req.protocol}://${req.get('host')}`;
        const uploaded = await uploadBufferToCloudinary(
          req.file.buffer,
          'twinn-treasures/products',
          { mimeType: req.file.mimetype, baseUrl }
        );
        product.imageUrl = uploaded.imageUrl;
        product.imagePublicId = uploaded.imagePublicId;
        if (oldPublicId && !product.images.some((i) => i.publicId === oldPublicId)) {
          removedPublicIds.push(oldPublicId);
        }
      } else if (bodyImageUrl) {
        const nextUrl = String(bodyImageUrl).trim();
        if (
          nextUrl !== product.imageUrl &&
          product.imagePublicId &&
          !product.images.some((i) => i.publicId === product.imagePublicId)
        ) {
          removedPublicIds.push(product.imagePublicId);
          product.imagePublicId = '';
        }
        product.imageUrl = nextUrl;
        if (bodyPublicId !== undefined) {
          product.imagePublicId = String(bodyPublicId).trim();
        }
      }

      for (const pubId of new Set(removedPublicIds)) {
        if (pubId && pubId !== product.imagePublicId) {
          await deleteFromCloudinary(pubId);
        }
      }

      await product.save();
      return res.json({
        message: 'Gift item updated successfully.',
        product,
      });
    } catch (err) {
      return next(err);
    }
  }
);

// Admin: Quick availability & stock management (supports product-level or variant-level)
router.patch(
  '/:id/availability',
  authenticate,
  requireRole('admin'),
  async (req, res, next) => {
    try {
      const product = await Product.findById(req.params.id);
      if (!product) {
        return res.status(404).json({ message: 'Product not found.' });
      }

      const { variantId, isAvailable, stock } = req.body;

      if (variantId && product.hasVariants) {
        const variant = product.variants.id(variantId);
        if (!variant) {
          return res.status(404).json({ message: 'Variant not found.' });
        }
        if (isAvailable !== undefined) {
          variant.isAvailable = parseBoolean(isAvailable, variant.isAvailable);
        }
        if (stock !== undefined) {
          const nextStock = Number(stock);
          if (Number.isNaN(nextStock) || nextStock < 0) {
            return res.status(400).json({ message: 'Stock must be a non-negative number.' });
          }
          variant.stock = nextStock;
        }
      } else {
        if (isAvailable !== undefined) {
          product.isAvailable = parseBoolean(isAvailable, product.isAvailable);
        }
        if (stock !== undefined) {
          const nextStock = Number(stock);
          if (Number.isNaN(nextStock) || nextStock < 0) {
            return res.status(400).json({ message: 'Stock must be a non-negative number.' });
          }
          if (product.hasVariants && product.variants.length > 0) {
            // Adjust first available variant if quick-stepping total stock
            const delta = nextStock - product.stock;
            const target = product.variants.find((v) => v.isAvailable !== false) || product.variants[0];
            target.stock = Math.max(0, (target.stock || 0) + delta);
          } else {
            product.stock = nextStock;
          }
        }
      }

      await product.save();
      return res.json({
        message: 'Product availability updated.',
        product,
      });
    } catch (err) {
      return next(err);
    }
  }
);

// Admin: Delete product (cleans up main image + all gallery images from Cloudinary)
router.delete('/:id', authenticate, requireRole('admin'), async (req, res, next) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found.' });
    }
    const pubIds = new Set(
      [
        product.imagePublicId,
        ...(product.images || []).map((img) => img.publicId),
      ].filter(Boolean)
    );
    for (const pubId of pubIds) {
      await deleteFromCloudinary(pubId);
    }
    return res.json({ message: 'Product deleted successfully.' });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
