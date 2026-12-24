const Event = require('../models/Event');
const Order = require('../models/Order');
const Product = require('../models/Product');
const Settings = require('../models/Settings');
const User = require('../models/User');

const TIMEZONE = 'Asia/Karachi';
const DAY = 24 * 60 * 60 * 1000;
const LOST = ['cancelled', 'returned'];
const RANGES = [7, 30, 90, 365];

const dayKey = (date) => new Intl.DateTimeFormat('en-CA', { timeZone: TIMEZONE }).format(date);
const perDay = { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: TIMEZONE } };
const revenue = { $sum: '$grandTotal' };
const count = { $sum: 1 };

const totals = async (from, to) => {
  const createdAt = { $gte: from, $lt: to };
  const [[sales], orders, newCustomers, visitors] = await Promise.all([
    Order.aggregate([
      { $match: { createdAt, status: { $nin: LOST } } },
      { $group: { _id: null, revenue, orders: count, units: { $sum: { $sum: '$items.quantity' } } } },
    ]),
    Order.countDocuments({ createdAt }),
    User.countDocuments({ createdAt, role: 'customer' }),
    Event.distinct('visitor', { createdAt }),
  ]);
  return {
    revenue: sales?.revenue || 0,
    orders,
    units: sales?.units || 0,
    averageOrder: sales ? Math.round(sales.revenue / sales.orders) : 0,
    newCustomers,
    visitors: visitors.length,
  };
};

const daily = async (createdAt, days, to) => {
  const [sales, signups, visits] = await Promise.all([
    Order.aggregate([
      { $match: { createdAt } },
      {
        $group: {
          _id: perDay,
          orders: count,
          revenue: { $sum: { $cond: [{ $in: ['$status', LOST] }, 0, '$grandTotal'] } },
        },
      },
    ]),
    User.aggregate([
      { $match: { createdAt, role: 'customer' } },
      { $group: { _id: perDay, count } },
    ]),
    Event.aggregate([
      { $match: { createdAt } },
      { $group: { _id: { day: perDay, visitor: '$visitor' } } },
      { $group: { _id: '$_id.day', count } },
    ]),
  ]);
  const index = (rows) => new Map(rows.map((row) => [row._id, row]));
  const [s, u, v] = [sales, signups, visits].map(index);

  return Array.from({ length: days }, (_, i) => {
    const date = dayKey(new Date(to.getTime() - (days - i) * DAY));
    return {
      date,
      revenue: s.get(date)?.revenue || 0,
      orders: s.get(date)?.orders || 0,
      signups: u.get(date)?.count || 0,
      visitors: v.get(date)?.count || 0,
    };
  });
};

const productStats = async (createdAt) => {
  const sold = [
    { $match: { createdAt, status: { $nin: LOST } } },
    { $unwind: '$items' },
  ];
  const itemRevenue = { $sum: { $multiply: ['$items.price', '$items.quantity'] } };
  const units = { $sum: '$items.quantity' };

  const [top, categories, sizes, views] = await Promise.all([
    Order.aggregate([
      ...sold,
      { $group: { _id: '$items.product', name: { $last: '$items.name' }, image: { $last: '$items.image' }, units, revenue: itemRevenue } },
      { $sort: { units: -1, revenue: -1 } },
      { $limit: 10 },
    ]),
    Order.aggregate([
      ...sold,
      { $lookup: { from: 'products', localField: 'items.product', foreignField: '_id', as: 'product' } },
      { $group: { _id: { $ifNull: [{ $first: '$product.category' }, 'deleted products'] }, units, revenue: itemRevenue } },
      { $sort: { revenue: -1 } },
    ]),
    Order.aggregate([...sold, { $group: { _id: '$items.size', units } }, { $sort: { units: -1 } }]),
    Event.aggregate([
      { $match: { createdAt, type: { $in: ['product', 'cart'] }, product: { $ne: null } } },
      { $group: { _id: { product: '$product', type: '$type', visitor: '$visitor' } } },
      {
        $group: {
          _id: '$_id.product',
          viewers: { $sum: { $cond: [{ $eq: ['$_id.type', 'product'] }, 1, 0] } },
          addedToCart: { $sum: { $cond: [{ $eq: ['$_id.type', 'cart'] }, 1, 0] } },
        },
      },
      { $sort: { viewers: -1 } },
      { $limit: 10 },
      { $lookup: { from: 'products', localField: '_id', foreignField: '_id', as: 'product' } },
      { $match: { 'product.0': { $exists: true } } },
      { $project: { viewers: 1, addedToCart: 1, name: { $first: '$product.name' } } },
    ]),
  ]);
  return { top, categories, sizes, mostViewed: views };
};

const orderStats = async (createdAt) => {
  const [statuses, payments, weekdays] = await Promise.all([
    Order.aggregate([{ $match: { createdAt } }, { $group: { _id: '$status', count } }]),
    Order.aggregate([
      { $match: { createdAt } },
      { $group: { _id: '$paymentMethod', count } },
      { $sort: { count: -1 } },
    ]),
    Order.aggregate([
      { $match: { createdAt } },
      { $group: { _id: { $isoDayOfWeek: { date: '$createdAt', timezone: TIMEZONE } }, count } },
    ]),
  ]);
  return { statuses, payments, weekdays };
};

const customerStats = async (createdAt) => {
  const [total, buyers] = await Promise.all([
    User.countDocuments({ role: 'customer' }),
    Order.aggregate([
      { $match: { createdAt, status: { $nin: LOST } } },
      { $group: { _id: '$user', orders: count, spent: revenue } },
      { $sort: { spent: -1 } },
      { $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'user' } },
      {
        $lookup: {
          from: 'orders',
          let: { user: '$_id' },
          pipeline: [
            { $match: { $expr: { $eq: ['$user', '$$user'] }, createdAt: { $lt: createdAt.$gte }, status: { $nin: LOST } } },
            { $limit: 1 },
            { $project: { _id: 1 } },
          ],
          as: 'earlier',
        },
      },
      {
        $project: {
          orders: 1, spent: 1,
          name: { $ifNull: [{ $first: '$user.name' }, 'Deleted account'] },
          email: { $first: '$user.email' },
          returning: { $or: [{ $gt: ['$orders', 1] }, { $gt: [{ $size: '$earlier' }, 0] }] },
        },
      },
    ]),
  ]);
  const returning = buyers.filter((b) => b.returning).length;
  return {
    total,
    buyers: buyers.length,
    returning,
    firstTime: buyers.length - returning,
    top: buyers.slice(0, 10),
  };
};

const addressStats = (createdAt) => {
  const group = (key, limit) => [
    { $match: { createdAt, status: { $nin: LOST } } },
    // "lahore", "Lahore " and "LAHORE" are the same place
    { $group: { _id: { $toLower: { $trim: { input: key } } }, orders: count, revenue, customers: { $addToSet: '$user' } } },
    { $project: { orders: 1, revenue: 1, customers: { $size: '$customers' }, averageOrder: { $round: [{ $divide: ['$revenue', '$orders'] }, 0] } } },
    { $sort: { orders: -1, revenue: -1 } },
    { $limit: limit },
  ];
  return Promise.all([
    Order.aggregate(group('$shippingAddress.city', 15)),
    Order.aggregate(group('$shippingAddress.province', 10)),
    Order.aggregate(group('$shippingAddress.postalCode', 10)),
  ]).then(([cities, provinces, postalCodes]) => ({ cities, provinces, postalCodes }));
};

const trafficStats = async (createdAt) => {
  const uniqueBy = (field, match = {}) => [
    { $match: { createdAt, ...match } },
    { $group: { _id: { key: field, visitor: '$visitor' } } },
    { $group: { _id: '$_id.key', count } },
    { $sort: { count: -1 } },
    { $limit: 10 },
  ];
  const [pageViews, steps, devices, sources, pages] = await Promise.all([
    Event.countDocuments({ createdAt, type: 'page' }),
    Event.aggregate(uniqueBy('$type')),
    Event.aggregate(uniqueBy('$device')),
    Event.aggregate(uniqueBy('$source', { type: 'page' })),
    // Single products have their own "most viewed" list
    Event.aggregate(uniqueBy('$path', { type: 'page', path: { $not: /^\/products\/./ } })),
  ]);
  return { pageViews, steps, devices, sources, pages };
};

// ── GET /api/admin/analytics?days=30 ─────────────────────────
const getAnalytics = async (req, res, next) => {
  try {
    const days = RANGES.includes(Number(req.query.days)) ? Number(req.query.days) : 30;
    // Whole days in Pakistan time (UTC+5, no daylight saving), today included
    const to = new Date(new Date(`${dayKey(new Date())}T00:00:00+05:00`).getTime() + DAY);
    const from = new Date(to.getTime() - days * DAY);
    const createdAt = { $gte: from, $lt: to };

    const [current, previous, series, products, orders, customers, addresses, traffic] =
      await Promise.all([
        totals(from, to),
        totals(new Date(from.getTime() - days * DAY), from),
        daily(createdAt, days, to),
        productStats(createdAt),
        orderStats(createdAt),
        customerStats(createdAt),
        addressStats(createdAt),
        trafficStats(createdAt),
      ]);

    res.json({
      success: true, days, current, previous, series, products, orders, customers, addresses, traffic,
    });
  } catch (error) {
    next(error);
  }
};

// ── GET /api/admin/attention — what needs doing now ──────────
const getAttention = async (req, res, next) => {
  try {
    const { lowStockThreshold } = await Settings.get();
    const [pendingOrders, toShip, unpaidTransfers, lowStock, lowStockCount, recentOrders] =
      await Promise.all([
        Order.countDocuments({ status: 'pending' }),
        Order.countDocuments({ status: 'confirmed' }),
        Order.countDocuments({
          paymentMethod: { $ne: 'cod' }, paymentStatus: 'unpaid', status: { $nin: LOST },
        }),
        Product.find({ stockCount: { $lte: lowStockThreshold } })
          .sort({ stockCount: 1 })
          .limit(6)
          .select('name stockCount thumbnail'),
        Product.countDocuments({ stockCount: { $lte: lowStockThreshold } }),
        Order.find().sort({ createdAt: -1 }).limit(6)
          .select('orderId status grandTotal createdAt shippingAddress.firstName shippingAddress.lastName shippingAddress.city'),
      ]);
    res.json({
      success: true, pendingOrders, toShip, unpaidTransfers, lowStock, lowStockCount, recentOrders,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getAnalytics, getAttention };
