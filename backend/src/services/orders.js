const db = require('../config/db');

// An order with its items and the customer who placed it
const SELECT_ORDER = `
  select o.*,
    (select json_agg(json_build_object(
        '_id', i.id, 'product', i.product_id, 'name', i.name, 'price', i.price,
        'size', i.size, 'color', i.color, 'quantity', i.quantity, 'image', i.image
      ) order by i.position) from order_items i where i.order_id = o.id) as items,
    (select json_build_object('_id', u.id, 'name', u.name, 'email', u.email)
      from users u where u.id = o.user_id) as "user"
  from orders o`;

const findOrder = (id, client = db) => client.one(`${SELECT_ORDER} where o.id = $1`, [id]);

module.exports = { SELECT_ORDER, findOrder };
