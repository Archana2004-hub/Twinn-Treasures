const express = require('express');
const StoreSettings = require('../models/StoreSettings');
const { authenticate, requireRole } = require('../middleware/auth');

const router = express.Router();

async function getOrCreateSettings() {
  let settings = await StoreSettings.findOne({ key: 'global' });
  if (!settings) {
    settings = await StoreSettings.create({
      key: 'global',
      whatsappEnabled: true,
      whatsappNumber: '919788389197',
      whatsappDisplay: '9788389197',
    });
  }
  return settings;
}

function normalizePhone(raw) {
  const digits = String(raw || '').replace(/\D/g, '');
  if (!digits) return null;
  const full = digits.length === 10 ? `91${digits}` : digits;
  const display = digits.length === 12 && digits.startsWith('91') ? digits.slice(2) : digits;
  return { full, display };
}

// Public: Get current store support settings (WhatsApp availability & number)
router.get('/', async (req, res, next) => {
  try {
    const settings = await getOrCreateSettings();
    return res.json({
      settings: {
        whatsappEnabled: settings.whatsappEnabled,
        whatsappNumber: settings.whatsappNumber,
        whatsappDisplay: settings.whatsappDisplay,
      },
    });
  } catch (err) {
    return next(err);
  }
});

// Admin: Toggle WhatsApp availability or update WhatsApp number
router.put('/whatsapp', authenticate, requireRole('admin'), async (req, res, next) => {
  try {
    const settings = await getOrCreateSettings();
    const { whatsappEnabled, whatsappNumber } = req.body;

    if (whatsappEnabled !== undefined) {
      settings.whatsappEnabled = Boolean(whatsappEnabled);
    }

    if (whatsappNumber !== undefined && String(whatsappNumber).trim() !== '') {
      const normalized = normalizePhone(whatsappNumber);
      if (!normalized || normalized.full.length < 10) {
        return res.status(400).json({ message: 'Please enter a valid 10-digit WhatsApp number.' });
      }
      settings.whatsappNumber = normalized.full;
      settings.whatsappDisplay = normalized.display;
    }

    await settings.save();
    return res.json({
      message: settings.whatsappEnabled
        ? 'WhatsApp support is now Available.'
        : 'WhatsApp support is now Unavailable.',
      settings: {
        whatsappEnabled: settings.whatsappEnabled,
        whatsappNumber: settings.whatsappNumber,
        whatsappDisplay: settings.whatsappDisplay,
      },
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
