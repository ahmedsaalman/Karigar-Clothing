const express = require('express');
const rateLimit = require('express-rate-limit');
const { body, validationResult } = require('express-validator');
const db = require('../config/db');
const { pick } = require('../utils');

const router = express.Router();

router.post(
  '/',
  rateLimit({ windowMs: 15 * 60 * 1000, max: 600, standardHeaders: true, legacyHeaders: false }),
  express.json({ limit: '2kb' }),
  [
    body('visitor').isUUID(),
    body('type').isIn(['page', 'product', 'cart', 'checkout']),
    body('path').optional().isString().isLength({ max: 200 }),
    body('product').optional().isUUID(),
    body('device').optional().isIn(['mobile', 'tablet', 'desktop']),
    body('source').optional().isString().isLength({ min: 1, max: 100 }),
  ],
  async (req, res, next) => {
    try {
      if (!validationResult(req).isEmpty()) return res.sendStatus(400);
      const { product, ...event } = pick(req.body, [
        'visitor', 'type', 'path', 'product', 'device', 'source',
      ]);
      await db.insert('events', { ...event, ...(product && { productId: product }) });
      res.sendStatus(204);
    } catch (error) {
      next(error);
    }
  }
);

module.exports = router;
