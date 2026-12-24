const Order = require('../models/Order');
const Product = require('../models/Product');
const DiscountCode = require('../models/DiscountCode');
const Cart = require('../models/Cart');
const Settings = require('../models/Settings');
const { validationResult } = require('express-validator');
const { escapeRegex, httpError, getPaging } = require('../utils');

const { ORDER_STATUSES, PAYMENT_STATUSES } = Order;

// Cancelled and returned orders are final: their stock is already back on sale
const NEXT_STATUSES = {
  pending: ['confirmed', 'shipped', 'delivered', 'cancelled'],
  confirmed: ['pending', 'shipped', 'delivered', 'cancelled'],
  shipped: ['confirmed', 'delivered', 'cancelled', 'returned'],
  delivered: ['shipped', 'returned'],
  cancelled: [],
  returned: [],
};

// The stock check and the decrease happen in one database operation, so two
// customers can never buy the same last item.
const takeStock = async (item) => {
  const { modifiedCount } = await Product.updateOne(
    { _id: item.product, stockCount: { $gte: item.quantity } },
    { $inc: { stockCount: -item.quantity } }
  );
  if (!modifiedCount) return false;
  await Product.updateOne({ _id: item.product, stockCount: 0 }, { inStock: false });
  return true;
};

const returnStock = (items) =>
  Promise.all(
    items.map((item) =>
      Product.updateOne(
        { _id: item.product },
        { $inc: { stockCount: item.quantity }, $set: { inStock: true } }
      )
    )
  );

const claimDiscount = async (code) => {
  const discount = await DiscountCode.findOneAndUpdate(
    {
      code: String(code).trim().toUpperCase(),
      isActive: true,
      $and: [
        { $or: [{ expiresAt: null }, { expiresAt: { $gt: new Date() } }] },
        { $or: [{ usageLimit: null }, { $expr: { $lt: ['$usageCount', '$usageLimit'] } }] },
      ],
    },
    { $inc: { usageCount: 1 } },
    { returnDocument: 'after' }
  );
  if (!discount) throw httpError(400, 'Discount code is invalid, expired or fully used');
  return discount;
};

// ── POST /api/orders ─────────────────────────────────────────
// Works on any MongoDB setup (no transactions): if a step fails, the steps
// before it are undone.
const placeOrder = async (req, res, next) => {
  const taken = [];
  let discount = null;

  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { items, shippingAddress, paymentMethod, orderNotes, discountCode } = req.body;

    const products = await Product.find({
      _id: { $in: items.map((item) => item.productId) },
      isActive: { $ne: false },
    });
    const byId = new Map(products.map((product) => [product.id, product]));

    const orderItems = items.map((item) => {
      const product = byId.get(String(item.productId).toLowerCase());
      if (!product) throw httpError(400, 'A product in your cart is no longer available');
      if (!product.sizes.includes(item.size)) {
        throw httpError(400, `${product.name} is not available in size ${item.size}`);
      }
      return {
        product: product._id,
        name: product.name,
        price: product.price,
        size: item.size,
        color: product.colorNames.includes(item.color) ? item.color : '',
        quantity: Number(item.quantity),
        image: product.thumbnail,
      };
    });

    if (discountCode) discount = await claimDiscount(discountCode);

    for (const item of orderItems) {
      if (!(await takeStock(item))) {
        throw httpError(400, `Not enough stock left for ${item.name}`);
      }
      taken.push(item);
    }

    const { shippingFee, freeShippingThreshold } = await Settings.get();
    const subtotal = orderItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const discountPercent = discount?.discountPercent || 0;
    const discounted = subtotal - Math.round(subtotal * (discountPercent / 100));
    const shipping = discounted >= freeShippingThreshold ? 0 : shippingFee;

    const order = await Order.create({
      user: req.user._id,
      items: orderItems,
      shippingAddress,
      paymentMethod,
      orderNotes: orderNotes || '',
      discountCode: discount?.code || null,
      discountPercent,
      subtotal,
      shipping,
      grandTotal: discounted + shipping,
      statusHistory: [{ status: 'pending' }],
    });

    // The order is already saved, so a failure here must not undo it
    await Cart.updateOne({ user: req.user._id }, { $set: { items: [] } }).catch((err) =>
      console.error('Could not clear cart:', err.message)
    );

    res.status(201).json({ success: true, order });
  } catch (error) {
    await Promise.all([
      returnStock(taken),
      discount && DiscountCode.updateOne({ _id: discount._id }, { $inc: { usageCount: -1 } }),
    ]).catch((err) => console.error('Could not undo a failed order:', err.message));
    next(error);
  }
};

// ── GET /api/orders  (current user's orders) ─────────────────
const getMyOrders = async (req, res, next) => {
  try {
    const orders = await Order.find({ user: req.user._id })
      .select('-adminNote')
      .sort({ createdAt: -1 });
    res.json({ success: true, count: orders.length, orders });
  } catch (error) {
    next(error);
  }
};

// ── GET /api/orders/:id ──────────────────────────────────────
const getOrderById = async (req, res, next) => {
  try {
    const isAdmin = req.user.role === 'admin';
    const query = Order.findById(req.params.id);
    if (isAdmin) query.populate('user', 'name email');
    else query.select('-adminNote');

    const order = await query;
    // Users can only view their own orders; admins can view all
    if (!order || (!isAdmin && !order.user.equals(req.user._id))) {
      throw httpError(404, 'Order not found');
    }
    res.json({ success: true, order, nextStatuses: isAdmin ? NEXT_STATUSES[order.status] : [] });
  } catch (error) {
    next(error);
  }
};

// ── GET /api/orders/admin/all  (admin only) ──────────────────
// Supports: ?search=&status=&payment=&from=&to=&page=&limit=
const getAllOrders = async (req, res, next) => {
  try {
    const { page, limit, skip } = getPaging(req.query);
    const { search, status, payment, from, to } = req.query;
    const filter = {};

    if (ORDER_STATUSES.includes(status)) filter.status = status;
    if (PAYMENT_STATUSES.includes(payment)) filter.paymentStatus = payment;
    if (from || to) {
      filter.createdAt = {};
      if (from) filter.createdAt.$gte = new Date(from);
      if (to) filter.createdAt.$lte = new Date(to);
    }
    if (search) {
      const regex = { $regex: escapeRegex(String(search).trim()), $options: 'i' };
      filter.$or = [
        { orderId: regex },
        { 'shippingAddress.firstName': regex },
        { 'shippingAddress.lastName': regex },
        { 'shippingAddress.email': regex },
        { 'shippingAddress.phone': regex },
        { 'shippingAddress.city': regex },
      ];
    }

    const [orders, total, counts] = await Promise.all([
      Order.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).populate('user', 'name email'),
      Order.countDocuments(filter),
      Order.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    ]);

    res.json({
      success: true,
      count: orders.length,
      orders,
      total,
      page,
      limit,
      statusCounts: Object.fromEntries(counts.map((c) => [c._id, c.count])),
    });
  } catch (error) {
    next(error);
  }
};

// ── PATCH /api/orders/:id/status  (admin only) ───────────────
const updateOrderStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!ORDER_STATUSES.includes(status)) throw httpError(400, 'Invalid status value');

    const current = await Order.findById(req.params.id);
    if (!current) throw httpError(404, 'Order not found');
    if (!NEXT_STATUSES[current.status].includes(status)) {
      throw httpError(400, `A ${current.status} order cannot be changed to ${status}`);
    }

    const changes = { status };
    // Cash on delivery is collected when the parcel is handed over
    if (status === 'delivered' && current.paymentMethod === 'cod') changes.paymentStatus = 'paid';

    // Matching on the old status means a double click cannot restock twice
    const order = await Order.findOneAndUpdate(
      { _id: current._id, status: current.status },
      { $set: changes, $push: { statusHistory: { status, at: new Date() } } },
      { returnDocument: 'after' }
    ).populate('user', 'name email');
    if (!order) throw httpError(409, 'This order was just changed by someone else. Reload and try again.');

    if (status === 'cancelled' || status === 'returned') await returnStock(order.items);

    res.json({ success: true, order, nextStatuses: NEXT_STATUSES[order.status] });
  } catch (error) {
    next(error);
  }
};

// ── PATCH /api/orders/:id  (admin only) ──────────────────────
const updateOrderDetails = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id).populate('user', 'name email');
    if (!order) throw httpError(404, 'Order not found');
    for (const key of ['paymentStatus', 'courier', 'trackingNumber', 'adminNote']) {
      if (req.body[key] !== undefined) order[key] = req.body[key];
    }
    await order.save();
    res.json({ success: true, order, nextStatuses: NEXT_STATUSES[order.status] });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  placeOrder,
  getMyOrders,
  getOrderById,
  getAllOrders,
  updateOrderStatus,
  updateOrderDetails,
};
