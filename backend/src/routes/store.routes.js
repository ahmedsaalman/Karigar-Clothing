const express = require('express');
const Settings = require('../models/Settings');

const router = express.Router();

// ── GET /api/store — what the shop needs for cart and checkout ──
router.get('/', async (req, res, next) => {
  try {
    const s = await Settings.get();
    res.json({
      success: true,
      store: {
        shippingFee: s.shippingFee,
        freeShippingThreshold: s.freeShippingThreshold,
        supportPhone: s.supportPhone,
        bankName: s.bankName,
        bankAccountTitle: s.bankAccountTitle,
        bankAccountNumber: s.bankAccountNumber,
        easypaisaNumber: s.easypaisaNumber,
      },
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
