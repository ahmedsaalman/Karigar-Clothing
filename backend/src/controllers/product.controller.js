const Product = require('../models/Product');
const Category = require('../models/Category');
const Settings = require('../models/Settings');
const { escapeRegex, slugify, pick, httpError, getPaging } = require('../utils');

const EDITABLE = [
  'name', 'price', 'originalPrice', 'category', 'sizes', 'colors', 'colorNames',
  'images', 'description', 'stockCount', 'badge', 'featured', 'isActive',
];

const SORTS = {
  price_asc: { price: 1 },
  price_desc: { price: -1 },
  rating: { rating: -1 },
  name: { name: 1 },
  stock_asc: { stockCount: 1 },
};

const buildFilter = ({ category, search, featured }) => {
  const filter = {};
  if (category) filter.category = String(category);
  if (featured === 'true') filter.featured = true;
  if (search) {
    const regex = { $regex: escapeRegex(search), $options: 'i' };
    filter.$or = [{ name: regex }, { description: regex }, { category: regex }];
  }
  return filter;
};

const uniqueSlug = async (name) => {
  const base = slugify(name) || 'product';
  let slug = base;
  for (let n = 2; await Product.exists({ slug }); n += 1) slug = `${base}-${n}`;
  return slug;
};

const applyChanges = async (product, body) => {
  const changes = pick(body, EDITABLE);

  if (changes.images) {
    const valid =
      Array.isArray(changes.images) &&
      changes.images.length > 0 &&
      changes.images.every((url) => typeof url === 'string' && /^(https?:\/\/|\/(?!\/))/.test(url));
    if (!valid) throw httpError(400, 'Add at least one product image');
    // The first image is the one shown on product cards
    changes.thumbnail = changes.images[0];
  }
  if (changes.category && !(await Category.exists({ slug: String(changes.category) }))) {
    throw httpError(400, 'Choose an existing category');
  }
  if (changes.sizes && (!Array.isArray(changes.sizes) || changes.sizes.length === 0)) {
    throw httpError(400, 'Choose at least one size');
  }
  if (changes.stockCount !== undefined && !Number.isInteger(changes.stockCount)) {
    throw httpError(400, 'Stock must be a whole number');
  }

  product.set(changes);
  // "Original price" is the crossed-out price, so it can never be below the selling price
  if (!(product.originalPrice >= product.price)) product.originalPrice = product.price;
};

// ── GET /api/products ────────────────────────────────────────
// Supports: ?category=formal&search=oxford&featured=true&sort=price_asc
const getProducts = async (req, res, next) => {
  try {
    const products = await Product.find({ ...buildFilter(req.query), isActive: { $ne: false } })
      .sort(SORTS[req.query.sort] || { createdAt: -1 });
    res.json({ success: true, count: products.length, products });
  } catch (error) {
    next(error);
  }
};

// ── GET /api/products/:id ────────────────────────────────────
const getProductById = async (req, res, next) => {
  try {
    // Support lookup by MongoDB _id OR by slug
    const { id } = req.params;
    const product = await Product.findOne({
      ...(/^[0-9a-fA-F]{24}$/.test(id) ? { _id: id } : { slug: id }),
      isActive: { $ne: false },
    });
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
    const filter = buildFilter(req.query);
    const { lowStockThreshold } = await Settings.get();

    if (req.query.stock === 'out') filter.stockCount = 0;
    if (req.query.stock === 'low') filter.stockCount = { $gt: 0, $lte: lowStockThreshold };
    if (req.query.visibility === 'hidden') filter.isActive = false;
    if (req.query.visibility === 'visible') filter.isActive = { $ne: false };

    const [products, total] = await Promise.all([
      Product.find(filter)
        .sort({ ...(SORTS[req.query.sort] || { createdAt: -1 }), _id: 1 })
        .skip(skip)
        .limit(limit),
      Product.countDocuments(filter),
    ]);
    res.json({ success: true, products, total, page, limit, lowStockThreshold });
  } catch (error) {
    next(error);
  }
};

// ── GET /api/admin/products/:id ──────────────────────────────
const getAdminProduct = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) throw httpError(404, 'Product not found');
    res.json({ success: true, product });
  } catch (error) {
    next(error);
  }
};

// ── POST /api/products (Admin) ───────────────────────────────
const createProduct = async (req, res, next) => {
  try {
    const product = new Product({ slug: await uniqueSlug(req.body?.name || '') });
    await applyChanges(product, { images: [], ...req.body });
    await product.save();
    res.status(201).json({ success: true, product });
  } catch (error) {
    next(error);
  }
};

// ── PUT /api/products/:id (Admin) ────────────────────────────
const updateProduct = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) throw httpError(404, 'Product not found');
    await applyChanges(product, req.body);
    await product.save();
    res.json({ success: true, product });
  } catch (error) {
    next(error);
  }
};

// ── DELETE /api/products/:id (Admin) ─────────────────────────
// Past orders keep their own copy of the name, price and image.
const deleteProduct = async (req, res, next) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);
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
