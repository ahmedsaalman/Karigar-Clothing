const db = require('../config/db');
const { validationResult } = require('express-validator');
const { pick } = require('../utils');

// ── POST /api/discounts/validate ─────────────────────────────
const validateDiscount = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { code } = req.body;

    if (!code) {
      return res.status(400).json({ success: false, message: 'Discount code is required' });
    }

    const discount = await db.one('select * from discount_codes where code = $1', [code.toUpperCase()]);

    if (!discount) {
      return res.status(404).json({ success: false, message: 'Invalid discount code' });
    }

    if (!discount.isActive) {
      return res.status(400).json({ success: false, message: 'This discount code is no longer active' });
    }

    if (discount.expiresAt && new Date() > discount.expiresAt) {
      return res.status(400).json({ success: false, message: 'This discount code has expired' });
    }

    if (discount.usageLimit !== null && discount.usageCount >= discount.usageLimit) {
      return res.status(400).json({ success: false, message: 'This discount code has reached its usage limit' });
    }

    res.json({
      success: true,
      code: discount.code,
      discountPercent: discount.discountPercent,
      message: `${discount.discountPercent}% discount applied!`,
    });
  } catch (error) {
    next(error);
  }
};

// ── POST /api/discounts  (admin only) ────────────────────────
const createDiscount = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const discount = await db.insert('discount_codes', {
      ...pick(req.body, ['discountPercent', 'isActive', 'expiresAt', 'usageLimit']),
      code: req.body.code.toUpperCase(),
    });
    res.status(201).json({ success: true, discount });
  } catch (error) {
    next(error);
  }
};

// ── GET /api/discounts  (admin only) ─────────────────────────
const getAllDiscounts = async (req, res, next) => {
  try {
    const discounts = await db.query('select * from discount_codes order by created_at desc');
    res.json({ success: true, count: discounts.length, discounts });
  } catch (error) {
    next(error);
  }
};

module.exports = { validateDiscount, createDiscount, getAllDiscounts };
