const express = require('express');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

function signToken(user) {
  return jwt.sign(
    { id: user._id.toString(), role: user.role, email: user.email },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

// Public Customer Registration — ALWAYS enforces role: 'user'
router.post('/register', async (req, res, next) => {
  try {
    const { name, email, password, phone = '', address = {} } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        message: 'Name, email, and password are required.',
      });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(409).json({
        message: 'An account with this email already exists.',
      });
    }

    const user = await User.create({
      name: String(name).trim(),
      email: normalizedEmail,
      password: String(password),
      phone: String(phone || '').trim(),
      address: {
        street: address.street || '',
        city: address.city || '',
        state: address.state || '',
        postalCode: address.postalCode || '',
        landmark: address.landmark || '',
      },
      role: 'user',
    });

    const token = signToken(user);
    return res.status(201).json({
      message: 'Account registered successfully.',
      token,
      user: user.toSafeJSON(),
    });
  } catch (err) {
    return next(err);
  }
});

// Customer Login — blocks admin accounts from customer portal
router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required.' });
    }

    const user = await User.findOne({ email: String(email).trim().toLowerCase() });
    if (!user || !(await user.comparePassword(String(password)))) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    if (user.role !== 'user') {
      return res.status(403).json({
        message: 'Admin accounts must sign in through the restricted Admin portal.',
      });
    }

    if (!user.isActive) {
      return res.status(403).json({ message: 'Your account has been deactivated.' });
    }

    const token = signToken(user);
    return res.json({
      message: 'Signed in successfully.',
      token,
      user: user.toSafeJSON(),
    });
  } catch (err) {
    return next(err);
  }
});

// Restricted Admin Login — strictly requires role: 'admin'
router.post('/admin/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Admin email and password are required.' });
    }

    const user = await User.findOne({ email: String(email).trim().toLowerCase() });
    if (!user || !(await user.comparePassword(String(password)))) {
      return res.status(401).json({ message: 'Invalid administrator credentials.' });
    }

    if (user.role !== 'admin') {
      return res.status(403).json({
        message: 'Restricted portal: customer accounts cannot sign in as admin.',
      });
    }

    if (!user.isActive) {
      return res.status(403).json({ message: 'Administrator account is inactive.' });
    }

    const token = signToken(user);
    return res.json({
      message: 'Administrator authenticated successfully.',
      token,
      user: user.toSafeJSON(),
    });
  } catch (err) {
    return next(err);
  }
});

// Get Current Authenticated User
router.get('/me', authenticate, async (req, res) => {
  return res.json({ user: req.user.toSafeJSON() });
});

// Update Current Customer Profile / Default Delivery Address
router.put('/profile', authenticate, async (req, res, next) => {
  try {
    const { name, phone, address } = req.body;
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    if (name !== undefined && String(name).trim().length >= 2) {
      user.name = String(name).trim();
    }
    if (phone !== undefined) {
      user.phone = String(phone).trim();
    }
    if (address && typeof address === 'object') {
      user.address = {
        street: address.street ?? user.address?.street ?? '',
        city: address.city ?? user.address?.city ?? '',
        state: address.state ?? user.address?.state ?? '',
        postalCode: address.postalCode ?? user.address?.postalCode ?? '',
        landmark: address.landmark ?? user.address?.landmark ?? '',
      };
    }

    await user.save();
    return res.json({
      message: 'Profile updated successfully.',
      user: user.toSafeJSON(),
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
