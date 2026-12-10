const express = require('express');
const Banner = require('../models/Banner');
const { authenticate, optionalAuth, requireRole } = require('../middleware/auth');
const { uploadImage } = require('../middleware/upload');
const {
  uploadBufferToCloudinary,
  deleteFromCloudinary,
} = require('../config/cloudinary');

const router = express.Router();

function parseBoolean(val, fallback) {
  if (val === undefined || val === null || val === '') return fallback;
  if (typeof val === 'boolean') return val;
  if (val === 'true' || val === '1') return true;
  if (val === 'false' || val === '0') return false;
  return fallback;
}

// Public: List active home slide banners (Admin can pass includeInactive=true)
router.get('/', optionalAuth, async (req, res, next) => {
  try {
    const isAdmin = req.user && req.user.role === 'admin';
    const includeInactive = req.query.includeInactive === 'true';
    const filter = isAdmin && includeInactive ? {} : { isActive: true };

    const banners = await Banner.find(filter).sort({ sortOrder: 1, createdAt: -1 });
    return res.json({ banners });
  } catch (err) {
    return next(err);
  }
});

// Admin: Create home slide banner
router.post(
  '/',
  authenticate,
  requireRole('admin'),
  uploadImage.single('image'),
  async (req, res, next) => {
    try {
      const {
        title = '',
        subtitle = '',
        sortOrder = 0,
        isActive = true,
        imageUrl: bodyImageUrl = '',
        imagePublicId: bodyPublicId = '',
      } = req.body;

      let imageUrl = String(bodyImageUrl || '').trim();
      let imagePublicId = String(bodyPublicId || '').trim();

      if (req.file) {
        const baseUrl = `${req.protocol}://${req.get('host')}`;
        const uploaded = await uploadBufferToCloudinary(
          req.file.buffer,
          'twinn-treasures/banners',
          { mimeType: req.file.mimetype, baseUrl }
        );
        imageUrl = uploaded.imageUrl;
        imagePublicId = uploaded.imagePublicId;
      }

      if (!imageUrl) {
        return res.status(400).json({
          message: 'Slide image is required. Pick a photo or provide an imageUrl.',
        });
      }

      const banner = await Banner.create({
        title: String(title).trim(),
        subtitle: String(subtitle).trim(),
        sortOrder: Number(sortOrder) || 0,
        isActive: parseBoolean(isActive, true),
        imageUrl,
        imagePublicId,
      });

      return res.status(201).json({
        message: 'Home slide added successfully.',
        banner,
      });
    } catch (err) {
      return next(err);
    }
  }
);

// Admin: Update home slide banner
router.put(
  '/:id',
  authenticate,
  requireRole('admin'),
  uploadImage.single('image'),
  async (req, res, next) => {
    try {
      const banner = await Banner.findById(req.params.id);
      if (!banner) {
        return res.status(404).json({ message: 'Slide not found.' });
      }

      const {
        title,
        subtitle,
        sortOrder,
        isActive,
        imageUrl: bodyImageUrl,
        imagePublicId: bodyPublicId,
      } = req.body;

      if (title !== undefined) banner.title = String(title).trim();
      if (subtitle !== undefined) banner.subtitle = String(subtitle).trim();
      if (sortOrder !== undefined) banner.sortOrder = Number(sortOrder) || 0;
      if (isActive !== undefined) banner.isActive = parseBoolean(isActive, banner.isActive);

      if (req.file) {
        const oldPublicId = banner.imagePublicId;
        const baseUrl = `${req.protocol}://${req.get('host')}`;
        const uploaded = await uploadBufferToCloudinary(
          req.file.buffer,
          'twinn-treasures/banners',
          { mimeType: req.file.mimetype, baseUrl }
        );
        banner.imageUrl = uploaded.imageUrl;
        banner.imagePublicId = uploaded.imagePublicId;
        if (oldPublicId) {
          await deleteFromCloudinary(oldPublicId);
        }
      } else if (bodyImageUrl) {
        const nextUrl = String(bodyImageUrl).trim();
        if (nextUrl !== banner.imageUrl && banner.imagePublicId) {
          await deleteFromCloudinary(banner.imagePublicId);
          banner.imagePublicId = '';
        }
        banner.imageUrl = nextUrl;
        if (bodyPublicId !== undefined) {
          banner.imagePublicId = String(bodyPublicId).trim();
        }
      }

      await banner.save();
      return res.json({
        message: 'Home slide updated.',
        banner,
      });
    } catch (err) {
      return next(err);
    }
  }
);

// Admin: Delete home slide banner
router.delete('/:id', authenticate, requireRole('admin'), async (req, res, next) => {
  try {
    const banner = await Banner.findByIdAndDelete(req.params.id);
    if (!banner) {
      return res.status(404).json({ message: 'Slide not found.' });
    }
    if (banner.imagePublicId) {
      await deleteFromCloudinary(banner.imagePublicId);
    }
    return res.json({ message: 'Home slide deleted.' });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
