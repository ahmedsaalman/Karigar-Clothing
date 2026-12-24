const crypto = require('crypto');
const fs = require('fs/promises');
const path = require('path');
const mongoose = require('mongoose');
const Category = require('../models/Category');
const DiscountCode = require('../models/DiscountCode');
const Order = require('../models/Order');
const Product = require('../models/Product');
const Settings = require('../models/Settings');
const User = require('../models/User');
const { escapeRegex, slugify, pick, httpError, getPaging } = require('../utils');

const UPLOAD_DIR = path.resolve(__dirname, '../../uploads');
const LOST = ['cancelled', 'returned'];

// ── Images ───────────────────────────────────────────────────
// Trust the file's first bytes, not its name or declared type
const detectImage = (buffer) => {
  if (buffer.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return 'jpg';
  if (buffer.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'))) return 'png';
  if (buffer.toString('latin1', 0, 4) === 'RIFF' && buffer.toString('latin1', 8, 12) === 'WEBP') {
    return 'webp';
  }
  return null;
};

const uploadImage = async (req, res, next) => {
  try {
    const extension = Buffer.isBuffer(req.body) && detectImage(req.body);
    if (!extension) throw httpError(400, 'Only JPG, PNG and WebP images can be uploaded');
    const name = `${crypto.randomUUID()}.${extension}`;
    await fs.mkdir(UPLOAD_DIR, { recursive: true });
    await fs.writeFile(path.join(UPLOAD_DIR, name), req.body);
    res.status(201).json({ success: true, url: `/uploads/${name}` });
  } catch (error) {
    next(error);
  }
};

// ── Categories ───────────────────────────────────────────────
const getCategories = async (req, res, next) => {
  try {
    await Category.ensureDefaults();
    const [categories, counts] = await Promise.all([
      Category.find().sort({ name: 1 }).lean(),
      Product.aggregate([{ $group: { _id: '$category', count: { $sum: 1 } } }]),
    ]);
    const countOf = new Map(counts.map((c) => [c._id, c.count]));
    res.json({
      success: true,
      categories: categories.map((c) => ({ ...c, productCount: countOf.get(c.slug) || 0 })),
    });
  } catch (error) {
    next(error);
  }
};

const createCategory = async (req, res, next) => {
  try {
    const slug = slugify(req.body.name || '');
    if (!slug) throw httpError(400, 'Category name is required');
    if (await Category.exists({ slug })) throw httpError(400, 'This category already exists');
    const category = await Category.create({ name: req.body.name, slug });
    res.status(201).json({ success: true, category });
  } catch (error) {
    next(error);
  }
};

const deleteCategory = async (req, res, next) => {
  try {
    const category = await Category.findById(req.params.id);
    if (!category) throw httpError(404, 'Category not found');
    const used = await Product.countDocuments({ category: category.slug });
    if (used) throw httpError(400, `Move or delete the ${used} product(s) in this category first`);
    await category.deleteOne();
    res.json({ success: true });
  } catch (error) {
    next(error);
  }
};

// ── Discounts ────────────────────────────────────────────────
const updateDiscount = async (req, res, next) => {
  try {
    const discount = await DiscountCode.findById(req.params.id);
    if (!discount) throw httpError(404, 'Discount not found');
    discount.set(pick(req.body, ['discountPercent', 'isActive', 'expiresAt', 'usageLimit']));
    await discount.save();
    res.json({ success: true, discount });
  } catch (error) {
    next(error);
  }
};

const deleteDiscount = async (req, res, next) => {
  try {
    const discount = await DiscountCode.findByIdAndDelete(req.params.id);
    if (!discount) throw httpError(404, 'Discount not found');
    res.json({ success: true });
  } catch (error) {
    next(error);
  }
};

// ── Customers ────────────────────────────────────────────────
const getCustomers = async (req, res, next) => {
  try {
    const { page, limit, skip } = getPaging(req.query);
    const match = {};
    if (['customer', 'admin'].includes(req.query.role)) match.role = req.query.role;
    if (req.query.search) {
      const regex = { $regex: escapeRegex(String(req.query.search).trim()), $options: 'i' };
      match.$or = [{ name: regex }, { email: regex }];
    }
    const sort = {
      spent: { totalSpent: -1, _id: -1 },
      orders: { orderCount: -1, _id: -1 },
    }[req.query.sort] || { createdAt: -1, _id: -1 };

    const [customers, total] = await Promise.all([
      User.aggregate([
        { $match: match },
        { $lookup: { from: 'orders', localField: '_id', foreignField: 'user', as: 'orders' } },
        {
          $project: {
            name: 1, email: 1, role: 1, isBlocked: 1, createdAt: 1, lastLoginAt: 1,
            orderCount: { $size: '$orders' },
            totalSpent: {
              $sum: {
                $map: {
                  input: '$orders',
                  as: 'o',
                  in: { $cond: [{ $in: ['$$o.status', LOST] }, 0, '$$o.grandTotal'] },
                },
              },
            },
            lastOrderAt: { $max: '$orders.createdAt' },
          },
        },
        { $sort: sort },
        { $skip: skip },
        { $limit: limit },
      ]),
      User.countDocuments(match),
    ]);
    res.json({ success: true, customers, total, page, limit });
  } catch (error) {
    next(error);
  }
};

const getCustomer = async (req, res, next) => {
  try {
    const customer = await User.findById(req.params.id);
    if (!customer) throw httpError(404, 'Customer not found');
    const orders = await Order.find({ user: customer._id }).sort({ createdAt: -1 });
    res.json({ success: true, customer, orders });
  } catch (error) {
    next(error);
  }
};

const updateCustomer = async (req, res, next) => {
  try {
    if (req.user._id.equals(req.params.id)) {
      throw httpError(400, 'You cannot change your own access');
    }
    const user = await User.findById(req.params.id);
    if (!user) throw httpError(404, 'Customer not found');

    if (['customer', 'admin'].includes(req.body.role)) user.role = req.body.role;
    if (typeof req.body.isBlocked === 'boolean') user.isBlocked = req.body.isBlocked;
    // Ends every session the person has open
    if (user.isModified()) user.tokenVersion += 1;
    await user.save();
    res.json({ success: true, customer: user });
  } catch (error) {
    next(error);
  }
};

// ── Settings ─────────────────────────────────────────────────
const getSettings = async (req, res, next) => {
  try {
    res.json({ success: true, settings: await Settings.get() });
  } catch (error) {
    next(error);
  }
};

const updateSettings = async (req, res, next) => {
  try {
    const settings = await Settings.get();
    settings.set(
      pick(req.body, [
        'shippingFee', 'freeShippingThreshold', 'lowStockThreshold', 'supportPhone',
        'bankName', 'bankAccountTitle', 'bankAccountNumber', 'easypaisaNumber',
      ])
    );
    await settings.save();
    res.json({ success: true, settings });
  } catch (error) {
    next(error);
  }
};

const requireId = (req, res, next, id) =>
  mongoose.isValidObjectId(id) ? next() : next(httpError(404, 'Not found'));

module.exports = {
  uploadImage,
  getCategories,
  createCategory,
  deleteCategory,
  updateDiscount,
  deleteDiscount,
  getCustomers,
  getCustomer,
  updateCustomer,
  getSettings,
  updateSettings,
  requireId,
};
