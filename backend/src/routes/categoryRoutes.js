const express = require('express');
const Category = require('../models/Category');
const Product = require('../models/Product');
const { authenticate, optionalAuth, requireRole } = require('../middleware/auth');

const router = express.Router();

const DEFAULT_CATEGORIES = [
  { name: 'Flower Bouquets', shortLabel: 'Bouquets', icon: 'rose', sortOrder: 1, isActive: true },
  { name: 'Cards', shortLabel: 'Gift Cards', icon: 'mail-open', sortOrder: 2, isActive: true },
  { name: 'Photo Frames', shortLabel: 'Frames', icon: 'image', sortOrder: 3, isActive: true },
  { name: 'Chocolate Boxes', shortLabel: 'Choc Box', icon: 'cafe', sortOrder: 4, isActive: true },
  { name: 'Personalized Gifts', shortLabel: 'Custom', icon: 'heart', sortOrder: 5, isActive: true },
  { name: 'Gift Hampers', shortLabel: 'Hampers', icon: 'gift', sortOrder: 6, isActive: true },
];

async function ensureDefaultCategories() {
  const count = await Category.countDocuments();
  if (count === 0) {
    await Category.insertMany(DEFAULT_CATEGORIES);
    return;
  }
  const hasChoc = await Category.findOne({ name: 'Chocolate Boxes' });
  if (!hasChoc) {
    await Category.create(DEFAULT_CATEGORIES[3]).catch(() => {});
  }
  await Category.updateOne(
    { name: 'Cards', shortLabel: 'Cards' },
    { $set: { shortLabel: 'Gift Cards' } }
  );
}

// Public: list active categories (Admin can pass includeInactive=true)
router.get('/', optionalAuth, async (req, res, next) => {
  try {
    await ensureDefaultCategories();
    const isAdmin = req.user && req.user.role === 'admin';
    const includeInactive = req.query.includeInactive === 'true';
    const filter = !isAdmin || !includeInactive ? { isActive: true } : {};

    const categories = await Category.find(filter).sort({ sortOrder: 1, createdAt: 1 });
    return res.json({ categories });
  } catch (err) {
    return next(err);
  }
});

// Admin: add a new category
router.post('/', authenticate, requireRole('admin'), async (req, res, next) => {
  try {
    await ensureDefaultCategories();
    const name = String(req.body.name || '').trim();
    const shortLabel = String(req.body.shortLabel || '').trim() || name.slice(0, 18);
    const icon = String(req.body.icon || 'gift').trim() || 'gift';
    const sortOrder = Number(req.body.sortOrder ?? 0) || 0;
    const isActive = req.body.isActive === undefined ? true : Boolean(req.body.isActive);

    if (name.length < 2) {
      return res.status(400).json({ message: 'Category name must be at least 2 characters.' });
    }

    const existing = await Category.findOne({
      name: new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i'),
    });
    if (existing) {
      return res.status(409).json({ message: `Category "${existing.name}" already exists.` });
    }

    const category = await Category.create({
      name,
      shortLabel,
      icon,
      sortOrder,
      isActive,
    });

    return res.status(201).json({
      message: 'Category added successfully.',
      category,
    });
  } catch (err) {
    return next(err);
  }
});

// Admin: edit category (renames linked products when name changes)
router.put('/:id', authenticate, requireRole('admin'), async (req, res, next) => {
  try {
    const category = await Category.findById(req.params.id);
    if (!category) {
      return res.status(404).json({ message: 'Category not found.' });
    }

    const oldName = category.name;
    if (req.body.name !== undefined) {
      const nextName = String(req.body.name).trim();
      if (nextName.length < 2) {
        return res.status(400).json({ message: 'Category name must be at least 2 characters.' });
      }
      if (nextName.toLowerCase() !== oldName.toLowerCase()) {
        const duplicate = await Category.findOne({
          _id: { $ne: category._id },
          name: new RegExp(`^${nextName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i'),
        });
        if (duplicate) {
          return res.status(409).json({ message: `Category "${duplicate.name}" already exists.` });
        }
      }
      category.name = nextName;
    }

    if (req.body.shortLabel !== undefined) {
      category.shortLabel = String(req.body.shortLabel).trim() || category.name.slice(0, 18);
    }
    if (req.body.icon !== undefined) {
      category.icon = String(req.body.icon).trim() || 'gift';
    }
    if (req.body.sortOrder !== undefined) {
      category.sortOrder = Number(req.body.sortOrder) || 0;
    }
    if (req.body.isActive !== undefined) {
      category.isActive = Boolean(req.body.isActive);
    }

    await category.save();

    if (category.name !== oldName) {
      await Product.updateMany({ category: oldName }, { $set: { category: category.name } });
    }

    return res.json({
      message: 'Category updated successfully.',
      category,
    });
  } catch (err) {
    return next(err);
  }
});

// Admin: delete category
router.delete('/:id', authenticate, requireRole('admin'), async (req, res, next) => {
  try {
    const category = await Category.findByIdAndDelete(req.params.id);
    if (!category) {
      return res.status(404).json({ message: 'Category not found.' });
    }
    return res.json({ message: 'Category deleted successfully.' });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
module.exports.ensureDefaultCategories = ensureDefaultCategories;
