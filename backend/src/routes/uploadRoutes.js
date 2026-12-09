const express = require('express');
const { authenticate, requireRole } = require('../middleware/auth');
const { uploadImage } = require('../middleware/upload');
const { uploadBufferToCloudinary } = require('../config/cloudinary');

const router = express.Router();

router.post(
  '/product-image',
  authenticate,
  requireRole('admin'),
  uploadImage.single('image'),
  async (req, res, next) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: 'Please attach an image file under "image".' });
      }

      const baseUrl = `${req.protocol}://${req.get('host')}`;
      const uploaded = await uploadBufferToCloudinary(
        req.file.buffer,
        'twinn-treasures/products',
        { mimeType: req.file.mimetype, baseUrl }
      );
      return res.status(201).json({
        message: 'Image uploaded successfully.',
        ...uploaded,
      });
    } catch (err) {
      return next(err);
    }
  }
);

module.exports = router;
