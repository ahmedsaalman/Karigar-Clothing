const db = require('../config/db');
const { getSettings } = require('../services/settings');

const TIMEZONE = 'Asia/Karachi';
const DAY = 24 * 60 * 60 * 1000;
const RANGES = [7, 30, 90, 365];

const dayKey = (date) => new Intl.DateTimeFormat('en-CA', { timeZone: TIMEZONE }).format(date);

// Shared pieces of SQL. Every period is [from, to), passed as $1 and $2.
// "id" reaches the admin panel as "_id".
const DAY_OF = `to_char(created_at at time zone '${TIMEZONE}', 'YYYY-MM-DD')`;
const KEPT = "status not in ('cancelled', 'returned')";
const IN_PERIOD = 'created_at >= $1 and created_at < $2';
const ITEMS_SOLD = `order_items i join orders o on o.id = i.order_id
  where o.created_at >= $1 and o.created_at < $2 and o.${KEPT}`;
const ITEM_TOTALS = 'sum(i.quantity) as units, sum(i.price * i.quantity) as revenue';

const totals = async (period) => {
  const [sales, { units }, { newCustomers }, { visitors }] = await Promise.all([
    db.one(
      `select count(*) as orders,
         coalesce(sum(grand_total) filter (where ${KEPT}), 0) as revenue,
         coalesce(round(avg(grand_total) filter (where ${KEPT})), 0) as average_order
       from orders where ${IN_PERIOD}`,
      period
    ),
    db.one(`select coalesce(sum(i.quantity), 0) as units from ${ITEMS_SOLD}`, period),
    db.one(`select count(*) as new_customers from users where role = 'customer' and ${IN_PERIOD}`, period),
    db.one(`select count(distinct visitor) as visitors from events where ${IN_PERIOD}`, period),
  ]);
  return { ...sales, units, newCustomers, visitors };
};

const daily = async (period, days, to) => {
  const [sales, signups, visits] = await Promise.all([
    db.query(
      `select ${DAY_OF} as id, count(*) as orders,
         coalesce(sum(grand_total) filter (where ${KEPT}), 0) as revenue
       from orders where ${IN_PERIOD} group by 1`,
      period
    ),
    db.query(
      `select ${DAY_OF} as id, count(*) from users where role = 'customer' and ${IN_PERIOD} group by 1`,
      period
    ),
    db.query(
      `select ${DAY_OF} as id, count(distinct visitor) from events where ${IN_PERIOD} group by 1`,
      period
    ),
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

const productStats = async (period) => {
  const [top, categories, sizes, mostViewed] = await Promise.all([
    db.query(
      `select i.product_id as id, ${ITEM_TOTALS},
         (array_agg(i.name order by o.created_at desc))[1] as name,
         (array_agg(i.image order by o.created_at desc))[1] as image
       from ${ITEMS_SOLD} group by 1 order by units desc, revenue desc limit 10`,
      period
    ),
    db.query(
      `select coalesce((select category from products p where p.id = i.product_id), 'deleted products') as id,
         ${ITEM_TOTALS}
       from ${ITEMS_SOLD} group by 1 order by revenue desc`,
      period
    ),
    db.query(`select i.size as id, sum(i.quantity) as units from ${ITEMS_SOLD} group by 1 order by 2 desc`, period),
    db.query(
      `select p.id, p.name,
         count(distinct e.visitor) filter (where e.type = 'product') as viewers,
         count(distinct e.visitor) filter (where e.type = 'cart') as added_to_cart
       from events e join products p on p.id = e.product_id
       where e.created_at >= $1 and e.created_at < $2 and e.type in ('product', 'cart')
       group by p.id order by viewers desc limit 10`,
      period
    ),
  ]);
  return { top, categories, sizes, mostViewed };
};

const orderStats = async (period) => {
  const countBy = (key) =>
    db.query(`select ${key} as id, count(*) from orders where ${IN_PERIOD} group by 1 order by 2 desc`, period);
  const [statuses, payments, weekdays] = await Promise.all([
    countBy('status'),
    countBy('payment_method'),
    // 1 is Monday
    countBy(`extract(isodow from created_at at time zone '${TIMEZONE}')::int`),
  ]);
  return { statuses, payments, weekdays };
};

// Guests have no account, so their email tells them apart
const BUYER = `coalesce(user_id::text, lower(trim(shipping_address->>'email')))`;

const customerStats = async (period) => {
  const [{ total }, buyers] = await Promise.all([
    db.one("select count(*) as total from users where role = 'customer'"),
    db.query(
      `select u.id, b.buyer, b.orders, b.spent,
         coalesce(u.name, b.name) as name, coalesce(u.email, b.email) as email,
         b.orders > 1 or exists (
           select 1 from orders where ${BUYER} = b.buyer and created_at < $1 and ${KEPT}
         ) as returning
       from (
         select ${BUYER} as buyer, count(*) as orders, sum(grand_total) as spent,
           max(concat_ws(' ', shipping_address->>'firstName', shipping_address->>'lastName')) as name,
           max(shipping_address->>'email') as email
         from orders where ${IN_PERIOD} and ${KEPT} group by 1
       ) b left join users u on u.id::text = b.buyer
       order by b.spent desc`,
      period
    ),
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

const addressStats = async (period) => {
  // "lahore", "Lahore " and "LAHORE" are the same place
  const groupBy = (field, limit) =>
    db.query(
      `select lower(trim(shipping_address->>'${field}')) as id, count(*) as orders,
         sum(grand_total) as revenue, count(distinct ${BUYER}) as customers,
         round(avg(grand_total)) as average_order
       from orders where ${IN_PERIOD} and ${KEPT}
       group by 1 order by orders desc, revenue desc limit ${limit}`,
      period
    );
  const [cities, provinces, postalCodes] = await Promise.all([
    groupBy('city', 15),
    groupBy('province', 10),
    groupBy('postalCode', 10),
  ]);
  return { cities, provinces, postalCodes };
};

const trafficStats = async (period) => {
  const visitorsBy = (key, condition = 'true') =>
    db.query(
      `select ${key} as id, count(distinct visitor) from events
       where ${IN_PERIOD} and ${condition} group by 1 order by 2 desc limit 10`,
      period
    );
  const [{ pageViews }, steps, devices, sources, pages] = await Promise.all([
    db.one(`select count(*) as page_views from events where type = 'page' and ${IN_PERIOD}`, period),
    visitorsBy('type'),
    visitorsBy('device'),
    visitorsBy('source', "type = 'page'"),
    // Single products have their own "most viewed" list
    visitorsBy('path', "type = 'page' and path !~ '^/products/.'"),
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
    const period = [from, to];

    const [current, previous, series, products, orders, customers, addresses, traffic] =
      await Promise.all([
        totals(period),
        totals([new Date(from.getTime() - days * DAY), from]),
        daily(period, days, to),
        productStats(period),
        orderStats(period),
        customerStats(period),
        addressStats(period),
        trafficStats(period),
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
    const { lowStockThreshold } = await getSettings();
    const [counts, lowStock, { lowStockCount }, recentOrders] = await Promise.all([
      db.one(
        `select count(*) filter (where status = 'pending') as pending_orders,
           count(*) filter (where status = 'confirmed') as to_ship,
           count(*) filter (
             where payment_method <> 'cod' and payment_status = 'unpaid' and ${KEPT}
           ) as unpaid_transfers
         from orders`
      ),
      db.query(
        `select id, name, stock_count, thumbnail from products
         where stock_count <= $1 order by stock_count, name limit 6`,
        [lowStockThreshold]
      ),
      db.one('select count(*) as low_stock_count from products where stock_count <= $1', [lowStockThreshold]),
      db.query(
        `select id, order_id, status, grand_total, created_at,
           json_build_object(
             'firstName', shipping_address->'firstName',
             'lastName', shipping_address->'lastName',
             'city', shipping_address->'city'
           ) as shipping_address
         from orders order by created_at desc limit 6`
      ),
    ]);
    res.json({ success: true, ...counts, lowStock, lowStockCount, recentOrders });
  } catch (error) {
    next(error);
  }
};

module.exports = { getAnalytics, getAttention };
