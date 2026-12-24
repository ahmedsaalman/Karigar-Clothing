// src/services/productService.js

import { getRequest } from './apiClient';
import localProducts from '../data/products';

const mapProduct = (product) => ({
  ...product,
  id: product._id ?? product.id,
  image: product.thumbnail ?? product.image,
  // Some products only have a thumbnail
  images: product.images?.length ? product.images : [product.thumbnail ?? product.image],
});

// ── Already downloaded ───────────────────────────────────────
// Kept until the page is reloaded, so a product or list seen before opens straight
// away. Pages show these first and still ask the server for the latest.
const seenLists = new Map();
const seenProducts = new Map();

const remember = (product) => {
  seenProducts.set(String(product.id), product);
  if (product.slug) seenProducts.set(product.slug, product);
  return product;
};

const getSeenProducts = () => seenLists.get('') ?? null;
const getSeenProduct = (id) => seenProducts.get(String(id)) ?? null;

// ── Get all products ──────────────────────────────────────────
// Supports optional filters: { category, search, featured, sort }
async function getProducts(filters = {}) {
  const params = new URLSearchParams();
  try {
    if (filters.category) params.set('category', filters.category);
    if (filters.search)   params.set('search',   filters.search);
    if (filters.featured) params.set('featured',  'true');
    if (filters.sort)     params.set('sort',       filters.sort);

    const query = params.toString();
    const data  = await getRequest(`/products${query ? `?${query}` : ''}`);
    const products = data.products.map(p => remember(mapProduct(p)));
    seenLists.set(query, products);
    return products;
  } catch {
    const seen = seenLists.get(params.toString());
    if (seen) return seen;
    // Backend unavailable — fall back to local dummy data
    let result = localProducts.map(mapProduct);

    if (filters.category) result = result.filter(p => p.category === filters.category);
    if (filters.search) {
      const q = filters.search.toLowerCase();
      result = result.filter(p =>
        p.name.toLowerCase().includes(q) ||
        p.description?.toLowerCase().includes(q) ||
        p.category?.toLowerCase().includes(q)
      );
    }
    if (filters.featured) result = result.filter(p => p.featured);

    return result;
  }
}

// ── Get single product by ID or slug ─────────────────────────
async function getProductById(id) {
  try {
    const data = await getRequest(`/products/${id}`);
    return remember(mapProduct(data.product));
  } catch (error) {
    // The backend answered: this product really doesn't exist
    if (error.status === 404) throw error;
    const seen = getSeenProduct(id);
    if (seen) return seen;
    // Fall back to local data
    const product = localProducts.find(
      p => String(p.id) === String(id) || p.slug === id
    );
    if (!product) throw new Error('Product not found');
    return mapProduct(product);
  }
}

// ── Search products ───────────────────────────────────────────
async function searchProducts(query) {
  return getProducts({ search: query });
}

export { getProducts, getProductById, searchProducts, getSeenProducts, getSeenProduct };
