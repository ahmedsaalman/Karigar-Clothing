const db = require('../config/db');
const loadEnv = require('../config/env');
const { saveImage } = require('../services/images');
const { PUBLIC_COLUMNS, findUser } = require('../services/users');
const { SELECT_ORDER } = require('../services/orders');
const { getSettings: loadSettings } = require('../services/settings');
const { contains, isUuid, trimmed, slugify, pick, httpError, getPaging } = require('../utils');

const env = loadEnv();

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
    const url = await saveImage(req.body, extension, env.cloudinary);
    res.status(201).json({ success: true, url });
  } catch (error) {
    next(error);
  }
};

// ── Categories ───────────────────────────────────────────────
const getCategories = async (req, res, next) => {
  try {
    const categories = await db.query(
      `select c.*, count(p.id) as product_count
       from categories c left join products p on p.category = c.slug
       group by c.id order by c.name`
    );
    res.json({ success: true, categories });
  } catch (error) {
    next(error);
  }
};

const createCategory = async (req, res, next) => {
  try {
    const slug = slugify(req.body.name || '');
    if (!slug) throw httpError(400, 'Category name is required');
    if (await db.one('select id from categories where slug = $1', [slug])) throw httpError(400, 'This category already exists');
    const category = await db.insert('categories', { name: trimmed(req.body.name), slug });
    res.status(201).json({ success: true, category });
  } catch (error) {
    next(error);
  }
};

const deleteCategory = async (req, res, next) => {
  try {
    const category = await db.one('select * from categories where id = $1', [req.params.id]);
    if (!category) throw httpError(404, 'Category not found');
    const { used } = await db.one('select count(*) as used from products where category = $1', [category.slug]);
    if (used) throw httpError(400, `Move or delete the ${used} product(s) in this category first`);
    await db.query('delete from categories where id = $1', [category._id]);
    res.json({ success: true });
  } catch (error) {
    next(error);
  }
};

// ── Discounts ────────────────────────────────────────────────
const updateDiscount = async (req, res, next) => {
  try {
    const discount = await db.update(
      'discount_codes',
      req.params.id,
      pick(req.body, ['discountPercent', 'isActive', 'expiresAt', 'usageLimit'])
    );
    if (!discount) throw httpError(404, 'Discount not found');
    res.json({ success: true, discount });
  } catch (error) {
    next(error);
  }
};

const deleteDiscount = async (req, res, next) => {
  try {
    const discount = await db.one('delete from discount_codes where id = $1 returning id', [req.params.id]);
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
    const where = ['true'];
    const params = [];
    if (['customer', 'admin'].includes(req.query.role)) where.push(`u.role = $${params.push(req.query.role)}`);
    if (req.query.search) {
      where.push(`concat_ws(' ', u.name, u.email) ilike $${params.push(contains(req.query.search))}`);
    }
    const sort = { spent: 'total_spent desc', orders: 'order_count desc' }[req.query.sort];
    const matching = `where ${where.join(' and ')}`;

    const [customers, { total }] = await Promise.all([
      db.query(
        `select u.id, u.name, u.email, u.role, u.is_blocked, u.created_at, u.last_login_at,
           count(o.id) as order_count,
           coalesce(sum(o.grand_total) filter (where o.status not in ('cancelled', 'returned')), 0) as total_spent,
           max(o.created_at) as last_order_at
         from users u left join orders o on o.user_id = u.id
         ${matching} group by u.id
         order by ${sort || 'u.created_at desc'}, u.id
         limit $${params.length + 1} offset $${params.length + 2}`,
        [...params, limit, skip]
      ),
      db.one(`select count(*) as total from users u ${matching}`, params),
    ]);
    res.json({ success: true, customers, total, page, limit });
  } catch (error) {
    next(error);
  }
};

const getCustomer = async (req, res, next) => {
  try {
    const customer = await findUser(req.params.id);
    if (!customer) throw httpError(404, 'Customer not found');
    const orders = await db.query(`${SELECT_ORDER} where o.user_id = $1 order by o.created_at desc`, [
      customer._id,
    ]);
    res.json({ success: true, customer, orders });
  } catch (error) {
    next(error);
  }
};

const updateCustomer = async (req, res, next) => {
  try {
    if (req.user._id === req.params.id.toLowerCase()) {
      throw httpError(400, 'You cannot change your own access');
    }
    const user = await findUser(req.params.id);
    if (!user) throw httpError(404, 'Customer not found');

    const role = ['customer', 'admin'].includes(req.body.role) ? req.body.role : user.role;
    const isBlocked = typeof req.body.isBlocked === 'boolean' ? req.body.isBlocked : user.isBlocked;
    const changed = role !== user.role || isBlocked !== user.isBlocked;
    // A new token version ends every session the person has open
    const customer = await db.one(
      `update users set role = $2, is_blocked = $3, token_version = token_version + $4, updated_at = now()
       where id = $1 returning ${PUBLIC_COLUMNS}`,
      [user._id, role, isBlocked, changed ? 1 : 0]
    );
    res.json({ success: true, customer });
  } catch (error) {
    next(error);
  }
};

// ── Settings ─────────────────────────────────────────────────
const getSettings = async (req, res, next) => {
  try {
    res.json({ success: true, settings: await loadSettings() });
  } catch (error) {
    next(error);
  }
};

const updateSettings = async (req, res, next) => {
  try {
    const changes = pick(req.body, [
      'shippingFee', 'freeShippingThreshold', 'lowStockThreshold', 'supportPhone',
      'bankName', 'bankAccountTitle', 'bankAccountNumber', 'easypaisaNumber',
    ]);
    for (const key of Object.keys(changes)) changes[key] = trimmed(changes[key]);
    const settings = await db.update('settings', 1, changes);
    res.json({ success: true, settings });
  } catch (error) {
    next(error);
  }
};

const requireId = (req, res, next, id) =>
  isUuid(id) ? next() : next(httpError(404, 'Not found'));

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
