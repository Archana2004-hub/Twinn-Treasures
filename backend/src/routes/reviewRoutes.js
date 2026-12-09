const express = require('express');
const Review = require('../models/Review');
const Product = require('../models/Product');
const { authenticate, optionalAuth, requireRole } = require('../middleware/auth');

const router = express.Router();

// Public/Authenticated: Get customer reviews (optional ?productId= filter)
router.get('/', optionalAuth, async (req, res, next) => {
  try {
    const { productId } = req.query;
    const filter = {};
    if (productId) {
      filter.product = productId;
    }

    const reviews = await Review.find(filter).sort({ createdAt: -1 }).limit(100);
    const totalReviews = reviews.length;
    const averageRating =
      totalReviews > 0
        ? Number(
            (
              reviews.reduce((sum, r) => sum + (Number(r.rating) || 0), 0) /
              totalReviews
            ).toFixed(1)
          )
        : 0;

    return res.json({
      reviews,
      totalReviews,
      averageRating,
    });
  } catch (err) {
    return next(err);
  }
});

// Customer: Submit a review (general store review or for a specific gift item)
router.post('/', authenticate, requireRole('user'), async (req, res, next) => {
  try {
    const { rating, comment, productId = null } = req.body;
    const numRating = Number(rating);

    if (Number.isNaN(numRating) || numRating < 1 || numRating > 5) {
      return res.status(400).json({ message: 'Please select a star rating between 1 and 5.' });
    }
    if (!comment || String(comment).trim().length < 2) {
      return res.status(400).json({ message: 'Please write a short review comment.' });
    }

    let productRef = null;
    let productName = '';
    if (productId) {
      const prod = await Product.findById(productId);
      if (!prod) {
        return res.status(404).json({ message: 'Selected gift item not found.' });
      }
      productRef = prod._id;
      productName = prod.name;
    }

    const review = await Review.create({
      user: req.user._id,
      userName: req.user.name,
      product: productRef,
      productName,
      rating: Math.round(numRating),
      comment: String(comment).trim(),
    });

    return res.status(201).json({
      message: 'Thank you for your review!',
      review,
    });
  } catch (err) {
    return next(err);
  }
});

// Admin (or review author): Delete a review
router.delete('/:id', authenticate, async (req, res, next) => {
  try {
    const review = await Review.findById(req.params.id);
    if (!review) {
      return res.status(404).json({ message: 'Review not found.' });
    }

    const isAdmin = req.user.role === 'admin';
    const isAuthor = review.user.toString() === req.user._id.toString();
    if (!isAdmin && !isAuthor) {
      return res.status(403).json({ message: 'Only administrators can delete customer reviews.' });
    }

    await Review.findByIdAndDelete(req.params.id);
    return res.json({ message: 'Review deleted successfully.' });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
