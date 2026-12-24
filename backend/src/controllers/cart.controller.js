const { validationResult } = require('express-validator');
const db = require('../config/db');
const { isUuid } = require('../utils');

const sendCart = async (req, res) => {
  const items = await db.query(
    `select json_build_object(
              '_id', p.id, 'name', p.name, 'slug', p.slug, 'thumbnail', p.thumbnail,
              'price', p.price, 'inStock', p.in_stock, 'stockCount', p.stock_count
            ) as product, c.size, c.quantity
     from cart_items c join products p on p.id = c.product_id
     where c.user_id = $1 order by c.created_at`,
    [req.user._id]
  );
  res.json({ success: true, cart: { user: req.user._id, items } });
};

const getMyCart = async (req, res, next) => {
  try {
    await sendCart(req, res);
  } catch (error) {
    next(error);
  }
};

const upsertCartItem = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { productId, size, quantity } = req.body;
    const product = await db.one('select stock_count, in_stock from products where id = $1', [productId]);
    if (!product || !product.inStock) {
      return res.status(400).json({ success: false, message: 'Product is unavailable' });
    }
    if (quantity > product.stockCount) {
      return res.status(400).json({ success: false, message: 'Requested quantity is unavailable' });
    }

    await db.query(
      `insert into cart_items (user_id, product_id, size, quantity) values ($1, $2, $3, $4)
       on conflict (user_id, product_id, size) do update set quantity = excluded.quantity`,
      [req.user._id, productId, size, quantity]
    );
    await sendCart(req, res);
  } catch (error) {
    next(error);
  }
};

const removeCartItem = async (req, res, next) => {
  try {
    const { productId, size } = req.params;
    if (isUuid(productId)) {
      await db.query('delete from cart_items where user_id = $1 and product_id = $2 and size = $3', [
        req.user._id, productId, size,
      ]);
    }
    await sendCart(req, res);
  } catch (error) {
    next(error);
  }
};

const clearCart = async (req, res, next) => {
  try {
    await db.query('delete from cart_items where user_id = $1', [req.user._id]);
    await sendCart(req, res);
  } catch (error) {
    next(error);
  }
};

module.exports = { getMyCart, upsertCartItem, removeCartItem, clearCart };
