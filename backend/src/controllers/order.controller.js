const crypto = require('crypto');
const { validationResult } = require('express-validator');
const db = require('../config/db');
const { SELECT_ORDER, findOrder } = require('../services/orders');
const { contains, trimmed, pick, httpError, getPaging } = require('../utils');

const ORDER_STATUSES = ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled', 'returned'];
const PAYMENT_STATUSES = ['unpaid', 'paid', 'refunded'];
const ADDRESS_FIELDS = [
  'firstName', 'lastName', 'email', 'phone', 'address', 'city', 'province', 'postalCode',
];

// Cancelled and returned orders are final: their stock is already back on sale
const NEXT_STATUSES = {
  pending: ['confirmed', 'shipped', 'delivered', 'cancelled'],
  confirmed: ['pending', 'shipped', 'delivered', 'cancelled'],
  shipped: ['confirmed', 'delivered', 'cancelled', 'returned'],
  delivered: ['shipped', 'returned'],
  cancelled: [],
  returned: [],
};

const forCustomer = (order) => ({ ...order, adminNote: undefined });

const newOrderId = () => {
  const timestamp = Date.now().toString(36).slice(-6);
  return `LS-${timestamp}${crypto.randomBytes(2).toString('hex')}`.toUpperCase();
};

// Always in the same order, so two orders never wait for each other's products
const byProduct = (items) => [...items].sort((a, b) => (a.product < b.product ? -1 : 1));

// The stock check and the decrease happen in one database operation, so two
// customers can never buy the same last item.
const takeStock = async (tx, items) => {
  for (const item of byProduct(items)) {
    const taken = await tx.one(
      `update products set stock_count = stock_count - $2
       where id = $1 and stock_count >= $2 returning id`,
      [item.product, item.quantity]
    );
    if (!taken) throw httpError(400, `Not enough stock left for ${item.name}`);
  }
};

const returnStock = async (tx, items) => {
  for (const item of byProduct(items)) {
    await tx.query('update products set stock_count = stock_count + $2 where id = $1', [
      item.product, item.quantity,
    ]);
  }
};

const claimDiscount = async (tx, code) => {
  const discount = await tx.one(
    `update discount_codes set usage_count = usage_count + 1
     where code = $1 and is_active
       and (expires_at is null or expires_at > now())
       and (usage_limit is null or usage_count < usage_limit)
     returning *`,
    [String(code).trim().toUpperCase()]
  );
  if (!discount) throw httpError(400, 'Discount code is invalid, expired or fully used');
  return discount;
};

// ── POST /api/orders ─────────────────────────────────────────
// One transaction: if any step fails, no stock or discount use is taken.
const placeOrder = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { items, shippingAddress, paymentMethod, orderNotes, discountCode } = req.body;
    if (discountCode && !req.user) {
      throw httpError(400, 'Log in to use a discount code, or remove it from your cart');
    }

    const order = await db.transaction(async (tx) => {
      const products = await tx.query(
        'select * from products where id = any($1::uuid[]) and is_active',
        [items.map((item) => item.productId)]
      );
      const byId = new Map(products.map((product) => [product._id, product]));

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

      const discount = discountCode ? await claimDiscount(tx, discountCode) : null;
      await takeStock(tx, orderItems);

      const { shippingFee, freeShippingThreshold } = await tx.one('select * from settings');
      const subtotal = orderItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
      const discountPercent = discount?.discountPercent || 0;
      const discounted = subtotal - Math.round(subtotal * (discountPercent / 100));
      // Free delivery is for orders paid in advance; cash on delivery always pays the fee
      const isFree = paymentMethod !== 'cod' && discounted >= freeShippingThreshold;
      const shipping = isFree ? 0 : shippingFee;

      const { _id } = await tx.insert('orders', {
        orderId: newOrderId(),
        userId: req.user?._id || null,
        shippingAddress: pick(shippingAddress, ADDRESS_FIELDS),
        paymentMethod,
        orderNotes: orderNotes || '',
        discountCode: discount?.code || null,
        discountPercent,
        subtotal,
        shipping,
        grandTotal: discounted + shipping,
        statusHistory: JSON.stringify([{ status: 'pending', at: new Date() }]),
      });
      for (const [position, { product, ...item }] of orderItems.entries()) {
        await tx.insert('order_items', { ...item, orderId: _id, productId: product, position });
      }
      if (req.user) await tx.query('delete from cart_items where user_id = $1', [req.user._id]);
      return findOrder(_id, tx);
    });

    res.status(201).json({ success: true, order: forCustomer(order) });
  } catch (error) {
    next(error);
  }
};

// ── GET /api/orders  (current user's orders) ─────────────────
const getMyOrders = async (req, res, next) => {
  try {
    const orders = await db.query(`${SELECT_ORDER} where o.user_id = $1 order by o.created_at desc`, [
      req.user._id,
    ]);
    res.json({ success: true, count: orders.length, orders: orders.map(forCustomer) });
  } catch (error) {
    next(error);
  }
};

// ── GET /api/orders/:id ──────────────────────────────────────
const getOrderById = async (req, res, next) => {
  try {
    const isAdmin = req.user.role === 'admin';
    const order = await findOrder(req.params.id);
    // Users can only view their own orders; admins can view all
    if (!order || (!isAdmin && order.userId !== req.user._id)) {
      throw httpError(404, 'Order not found');
    }
    res.json({
      success: true,
      order: isAdmin ? order : forCustomer(order),
      nextStatuses: isAdmin ? NEXT_STATUSES[order.status] : [],
    });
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
    const where = ['true'];
    const params = [];

    if (ORDER_STATUSES.includes(status)) where.push(`o.status = $${params.push(status)}`);
    if (PAYMENT_STATUSES.includes(payment)) where.push(`o.payment_status = $${params.push(payment)}`);
    if (from) where.push(`o.created_at >= $${params.push(String(from))}`);
    if (to) where.push(`o.created_at <= $${params.push(String(to))}`);
    if (search) {
      const fields = ['firstName', 'lastName', 'email', 'phone', 'city']
        .map((field) => `o.shipping_address->>'${field}'`);
      where.push(`concat_ws(' ', o.order_id, ${fields.join(', ')}) ilike $${params.push(contains(search))}`);
    }

    const matching = `where ${where.join(' and ')}`;
    const [orders, { total }, counts] = await Promise.all([
      db.query(
        `${SELECT_ORDER} ${matching} order by o.created_at desc, o.id
         limit $${params.length + 1} offset $${params.length + 2}`,
        [...params, limit, skip]
      ),
      db.one(`select count(*) as total from orders o ${matching}`, params),
      db.query('select status, count(*) from orders group by status'),
    ]);

    res.json({
      success: true,
      count: orders.length,
      orders,
      total,
      page,
      limit,
      statusCounts: Object.fromEntries(counts.map((c) => [c.status, c.count])),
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

    const order = await db.transaction(async (tx) => {
      // Locked until we finish, so a double click cannot restock twice
      const current = await tx.one('select * from orders where id = $1 for update', [req.params.id]);
      if (!current) throw httpError(404, 'Order not found');
      if (!NEXT_STATUSES[current.status].includes(status)) {
        throw httpError(400, `A ${current.status} order cannot be changed to ${status}`);
      }

      await tx.update('orders', current._id, {
        status,
        statusHistory: JSON.stringify([...current.statusHistory, { status, at: new Date() }]),
        // Cash on delivery is collected when the parcel is handed over
        ...(status === 'delivered' && current.paymentMethod === 'cod' && { paymentStatus: 'paid' }),
      });
      const changed = await findOrder(current._id, tx);
      if (status === 'cancelled' || status === 'returned') await returnStock(tx, changed.items);
      return changed;
    });

    res.json({ success: true, order, nextStatuses: NEXT_STATUSES[order.status] });
  } catch (error) {
    next(error);
  }
};

// ── PATCH /api/orders/:id  (admin only) ──────────────────────
const updateOrderDetails = async (req, res, next) => {
  try {
    const changes = pick(req.body, ['paymentStatus', 'courier', 'trackingNumber', 'adminNote']);
    for (const key of Object.keys(changes)) changes[key] = trimmed(changes[key]);
    if (!(await db.update('orders', req.params.id, changes))) throw httpError(404, 'Order not found');
    const order = await findOrder(req.params.id);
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
