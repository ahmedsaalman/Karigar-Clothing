const db = require('../config/db');
const { getSettings } = require('../services/settings');
const { contains, isUuid, trimmed, slugify, pick, httpError, getPaging } = require('../utils');

const EDITABLE = [
  'name', 'price', 'originalPrice', 'category', 'sizes', 'colors', 'colorNames',
  'images', 'description', 'stockCount', 'badge', 'featured', 'isActive',
];

const SORTS = {
  price_asc: 'price',
  price_desc: 'price desc',
  rating: 'rating desc',
  name: 'lower(name)',
  stock_asc: 'stock_count',
};
const orderBy = (sort) => `${Object.hasOwn(SORTS, sort) ? SORTS[sort] : 'created_at desc'}, id`;

// Conditions for a "where", with the values they refer to
const buildFilter = ({ category, search, featured }) => {
  const where = ['true'];
  const params = [];
  if (category) where.push(`category = $${params.push(String(category))}`);
  if (featured === 'true') where.push('featured');
  if (search) {
    where.push(`concat_ws(' ', name, description, category) ilike $${params.push(contains(search))}`);
  }
  return { where, params };
};

const uniqueSlug = async (name) => {
  const base = slugify(name) || 'product';
  let slug = base;
  for (let n = 2; await db.one('select id from products where slug = $1', [slug]); n += 1) {
    slug = `${base}-${n}`;
  }
  return slug;
};

const isTextList = (value) => Array.isArray(value) && value.every((v) => typeof v === 'string');

// Checks the request and returns the columns to save
const readChanges = async (body, current = {}) => {
  const changes = pick(body, EDITABLE);
  for (const key of ['name', 'description']) {
    if (key in changes) changes[key] = trimmed(changes[key]);
  }

  if (changes.images !== undefined) {
    const valid =
      isTextList(changes.images) &&
      changes.images.length > 0 &&
      changes.images.every((url) => /^(https?:\/\/|\/(?!\/))/.test(url));
    if (!valid) throw httpError(400, 'Add at least one product image');
    // The first image is the one shown on product cards
    changes.thumbnail = changes.images[0];
  }
  if (changes.category !== undefined) {
    changes.category = String(changes.category).trim().toLowerCase();
    if (!(await db.one('select id from categories where slug = $1', [changes.category]))) {
      throw httpError(400, 'Choose an existing category');
    }
  }
  if (changes.sizes !== undefined && (!isTextList(changes.sizes) || !changes.sizes.length)) {
    throw httpError(400, 'Choose at least one size');
  }
  for (const key of ['colors', 'colorNames']) {
    if (changes[key] !== undefined && !isTextList(changes[key])) throw httpError(400, 'Invalid colours');
  }
  if (changes.stockCount !== undefined && !Number.isInteger(changes.stockCount)) {
    throw httpError(400, 'Stock must be a whole number');
  }

  // "Original price" is the crossed-out price, so it can never be below the selling price
  const { price, originalPrice } = { ...current, ...changes };
  if (!(Number(originalPrice) >= Number(price))) changes.originalPrice = price;
  return changes;
};

// ── GET /api/products ────────────────────────────────────────
// Supports: ?category=formal&search=oxford&featured=true&sort=price_asc
const getProducts = async (req, res, next) => {
  try {
    const { where, params } = buildFilter(req.query);
    const products = await db.query(
      `select * from products where is_active and ${where.join(' and ')} order by ${orderBy(req.query.sort)}`,
      params
    );
    res.json({ success: true, count: products.length, products });
  } catch (error) {
    next(error);
  }
};

// ── GET /api/products/:id ────────────────────────────────────
const getProductById = async (req, res, next) => {
  try {
    // Works with the product's id or its slug
    const { id } = req.params;
    const product = await db.one(
      `select * from products where is_active and ${isUuid(id) ? 'id' : 'slug'} = $1`,
      [id]
    );
    if (!product) throw httpError(404, 'Product not found');
    res.json({ success: true, product });
  } catch (error) {
    next(error);
  }
};

// ── GET /api/admin/products — includes hidden products ───────
const getAdminProducts = async (req, res, next) => {
  try {
    const { page, limit, skip } = getPaging(req.query);
    const { where, params } = buildFilter(req.query);
    const { lowStockThreshold } = await getSettings();

    if (req.query.stock === 'out') where.push('stock_count = 0');
    if (req.query.stock === 'low') {
      where.push(`stock_count between 1 and $${params.push(lowStockThreshold)}`);
    }
    if (req.query.visibility === 'hidden') where.push('not is_active');
    if (req.query.visibility === 'visible') where.push('is_active');

    const matching = `from products where ${where.join(' and ')}`;
    const [products, { total }] = await Promise.all([
      db.query(
        `select * ${matching} order by ${orderBy(req.query.sort)}
         limit $${params.length + 1} offset $${params.length + 2}`,
        [...params, limit, skip]
      ),
      db.one(`select count(*) as total ${matching}`, params),
    ]);
    res.json({ success: true, products, total, page, limit, lowStockThreshold });
  } catch (error) {
    next(error);
  }
};

// ── GET /api/admin/products/:id ──────────────────────────────
const getAdminProduct = async (req, res, next) => {
  try {
    const product = await db.one('select * from products where id = $1', [req.params.id]);
    if (!product) throw httpError(404, 'Product not found');
    res.json({ success: true, product });
  } catch (error) {
    next(error);
  }
};

// ── POST /api/products (Admin) ───────────────────────────────
const createProduct = async (req, res, next) => {
  try {
    const changes = await readChanges({ images: [], ...req.body });
    const product = await db.insert('products', {
      ...changes,
      slug: await uniqueSlug(req.body.name || ''),
    });
    res.status(201).json({ success: true, product });
  } catch (error) {
    next(error);
  }
};

// ── PUT /api/products/:id (Admin) ────────────────────────────
const updateProduct = async (req, res, next) => {
  try {
    const product = await db.one('select * from products where id = $1', [req.params.id]);
    if (!product) throw httpError(404, 'Product not found');
    const saved = await db.update('products', product._id, await readChanges(req.body, product));
    res.json({ success: true, product: saved });
  } catch (error) {
    next(error);
  }
};

// ── DELETE /api/products/:id (Admin) ─────────────────────────
// Past orders keep their own copy of the name, price and image.
const deleteProduct = async (req, res, next) => {
  try {
    const product = await db.one('delete from products where id = $1 returning id', [req.params.id]);
    if (!product) throw httpError(404, 'Product not found');
    res.json({ success: true, message: 'Product deleted' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getProducts,
  getProductById,
  getAdminProducts,
  getAdminProduct,
  createProduct,
  updateProduct,
  deleteProduct,
};
