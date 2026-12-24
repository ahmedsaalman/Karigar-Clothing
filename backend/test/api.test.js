// Runs the real API against its own temporary PostgreSQL, never the one in .env
process.env.JWT_SECRET = 'test-access';
process.env.JWT_REFRESH_SECRET = 'test-refresh';
process.env.NODE_ENV = 'test';
// Empty beats the real value in .env, so tests never upload to the live account
process.env.CLOUDINARY_URL = '';

const fs = require('node:fs');
const net = require('node:net');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const assert = require('node:assert/strict');

const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64'
);
const address = {
  firstName: 'Sara', lastName: 'Khan', email: 'sara@example.com', phone: '03001234567',
  address: '12 Mall Road, Gulberg', city: 'Lahore', province: 'punjab', postalCode: '54000',
};

let server;
let base;
let admin;
let customer;
let product;
const uploaded = [];

const freePort = () =>
  new Promise((resolve) => {
    const probe = net.createServer().listen(0, '127.0.0.1', () => {
      const { port } = probe.address();
      probe.close(() => resolve(port));
    });
  });

const startPostgres = async () => {
  const { default: EmbeddedPostgres } = await import('embedded-postgres');
  const port = await freePort();
  const postgres = new EmbeddedPostgres({
    databaseDir: fs.mkdtempSync(path.join(os.tmpdir(), 'libas-test-')),
    user: 'postgres', password: 'test', port, persistent: false,
    initdbFlags: ['--encoding=UTF8', '--locale=C'],
    onLog: () => {},
  });
  await postgres.initialise();
  await postgres.start();
  process.env.DATABASE_URL = `postgresql://postgres:test@127.0.0.1:${port}/postgres`;
  return postgres;
};

const call = async (method, url, { token, body, raw } = {}) => {
  const res = await fetch(base + url, {
    method,
    headers: {
      'Content-Type': raw ? 'image/png' : 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: raw || (body && JSON.stringify(body)),
  });
  const text = await res.text();
  let data = {};
  try { data = JSON.parse(text); } catch { /* 204 or plain text */ }
  return { status: res.status, data };
};
const order = (token, changes = {}, quantity = 1) =>
  call('POST', '/api/orders', {
    token,
    body: {
      items: [{ productId: product._id, size: 'M', color: 'Black', quantity }],
      shippingAddress: address, paymentMethod: 'cod', ...changes,
    },
  });
const stock = async () =>
  (await call('GET', `/api/admin/products/${product._id}`, { token: admin })).data.product;

test('store API', async (t) => {
  const postgres = await startPostgres();
  const db = require('../src/config/db');
  // Twice at once: starting again, or two servers starting together, is safe
  t.mock.method(console, 'log', () => {});
  await Promise.all([db.connectDB(), db.connectDB()]);

  server = require('../src/app').listen(0);
  base = `http://127.0.0.1:${server.address().port}`;
  t.after(async () => {
    for (const url of uploaded) fs.rmSync(path.join(__dirname, '..', url), { force: true });
    server.close();
    server.closeAllConnections();
    await db.closeDB();
    await postgres.stop();
  });

  await require('../src/services/users').createUser({ name: 'Admin', email: 'admin@shop', password: 'secret123', role: 'admin' });

  await t.test('signs in the admin and registers a customer', async () => {
    const login = await call('POST', '/api/auth/login', { body: { email: 'admin@shop', password: 'secret123' } });
    assert.equal(login.status, 200);
    admin = login.data.token;
    const reg = await call('POST', '/api/auth/register', { body: { name: 'Sara', email: 'sara@example.com', password: 'secret123' } });
    assert.equal(reg.data.user.role, 'customer');
    customer = reg.data.token;
  });

  await t.test('keeps everyone but admins out of the admin API', async () => {
    for (const url of ['analytics', 'attention', 'products', 'customers', 'settings', 'categories']) {
      assert.equal((await call('GET', `/api/admin/${url}`)).status, 401);
      assert.equal((await call('GET', `/api/admin/${url}`, { token: customer })).status, 403);
    }
  });

  await t.test('uploads real images only', async () => {
    const ok = await call('POST', '/api/admin/uploads', { token: admin, raw: PNG });
    assert.equal(ok.status, 201);
    uploaded.push(ok.data.url);
    assert.equal((await fetch(base + ok.data.url)).status, 200);
    const fake = await call('POST', '/api/admin/uploads', { token: admin, raw: Buffer.from('<script>alert(1)</script>') });
    assert.equal(fake.status, 400);
    const big = await call('POST', '/api/admin/uploads', { token: admin, raw: Buffer.alloc(6 * 1024 * 1024) });
    assert.equal(big.status, 413);
  });

  await t.test('creates, edits, hides and lists products', async () => {
    await call('GET', '/api/admin/categories', { token: admin });
    const body = {
      name: 'Test Kurta', price: 2000, category: 'shirts', sizes: ['M', 'L'], colors: ['#000000'],
      colorNames: ['Black'], images: uploaded, description: 'Soft cotton', stockCount: 5,
    };
    const made = await call('POST', '/api/products', { token: admin, body });
    assert.equal(made.status, 201);
    product = made.data.product;
    assert.equal(product.slug, 'test-kurta');
    assert.equal(product.originalPrice, 2000);
    assert.equal((await call('POST', '/api/products', { token: admin, body })).data.product.slug, 'test-kurta-2');
    assert.equal((await call('POST', '/api/products', { token: admin, body: { ...body, images: [] } })).status, 400);
    assert.equal((await call('POST', '/api/products', { token: admin, body: { ...body, price: -1 } })).status, 400);
    assert.equal((await call('POST', '/api/products', { token: customer, body })).status, 403);

    await call('PUT', `/api/products/${product._id}`, { token: admin, body: { stockCount: 0 } });
    assert.equal((await stock()).inStock, false);
    await call('PUT', `/api/products/${product._id}`, { token: admin, body: { stockCount: 5, isActive: false } });
    assert.equal((await call('GET', `/api/products/${product._id}`)).status, 404);
    assert.equal((await order(customer)).status, 400);
    await call('PUT', `/api/products/${product._id}`, { token: admin, body: { isActive: true } });
    assert.equal((await call('GET', '/api/products?search=(')).status, 200);
  });

  await t.test('places orders with server-side prices, discount and stock', async () => {
    await call('POST', '/api/discounts', { token: admin, body: { code: 'ONCE', discountPercent: 10, usageLimit: 1 } });
    const placed = await order(customer, { discountCode: 'once', grandTotal: 1 }, 2);
    assert.equal(placed.status, 201);
    assert.equal(placed.data.order.grandTotal, 3600 + 250);
    assert.equal(placed.data.order.items[0].color, 'Black');
    assert.equal((await stock()).stockCount, 3);

    // Used-up code: rejected, nothing taken from stock
    assert.equal((await order(customer, { discountCode: 'ONCE' })).status, 400);
    assert.equal((await stock()).stockCount, 3);
  });

  await t.test('undoes stock and discount when an order fails', async () => {
    await call('POST', '/api/discounts', { token: admin, body: { code: 'TWICE', discountPercent: 10, usageLimit: 1 } });
    const items = [
      { productId: product._id, size: 'M', quantity: 2 },
      { productId: product._id, size: 'L', quantity: 2 },
    ];
    assert.equal((await order(customer, { items, discountCode: 'TWICE' })).status, 400);
    assert.equal((await stock()).stockCount, 3);
    const { discounts } = (await call('GET', '/api/discounts', { token: admin })).data;
    assert.equal(discounts.find((d) => d.code === 'TWICE').usageCount, 0);
  });

  await t.test('never sells more than the stock', async () => {
    const results = await Promise.all(Array.from({ length: 8 }, () => order(customer)));
    assert.equal(results.filter((r) => r.status === 201).length, 3);
    const after = await stock();
    assert.equal(after.stockCount, 0);
    assert.equal(after.inStock, false);
  });

  await t.test('moves orders through statuses and restocks once on cancel', async () => {
    const list = (await call('GET', '/api/orders/admin/all?search=lahore', { token: admin })).data;
    assert.equal(list.total, 4);
    const [first, second] = list.orders;
    const cancel = () => call('PATCH', `/api/orders/${first._id}/status`, { token: admin, body: { status: 'cancelled' } });
    const both = await Promise.all([cancel(), cancel()]);
    assert.equal(both.filter((r) => r.status === 200).length, 1);
    assert.equal((await stock()).stockCount, 1);
    assert.equal((await stock()).inStock, true);

    const done = await call('PATCH', `/api/orders/${second._id}/status`, { token: admin, body: { status: 'delivered' } });
    assert.equal(done.data.order.paymentStatus, 'paid');
    const note = await call('PATCH', `/api/orders/${second._id}`, { token: admin, body: { adminNote: 'Call first', trackingNumber: 'TCS-1' } });
    assert.equal(note.data.order.trackingNumber, 'TCS-1');
    const own = await call('GET', `/api/orders/${second._id}`, { token: customer });
    assert.equal(own.data.order.adminNote, undefined);
    assert.equal((await call('GET', '/api/orders/admin/all', { token: customer })).status, 403);
  });

  await t.test('reports analytics that match the orders', async () => {
    const visitor = crypto.randomUUID();
    for (const type of ['page', 'product', 'cart', 'checkout']) {
      const sent = await call('POST', '/api/track', { body: { visitor, type, path: '/', ...(type !== 'page' && { product: product._id }), device: 'mobile', source: 'Direct' } });
      assert.equal(sent.status, 204);
    }
    assert.equal((await call('POST', '/api/track', { body: { visitor: 'x', type: 'page' } })).status, 400);

    const a = (await call('GET', '/api/admin/analytics?days=7', { token: admin })).data;
    // 4 orders, 1 cancelled: 3850 + 2 x 2250
    assert.equal(a.current.orders, 4);
    assert.equal(a.current.revenue, 8350);
    assert.equal(a.series.length, 7);
    assert.equal(a.series.at(-1).revenue, 8350);
    assert.equal(a.addresses.cities[0]._id, 'lahore');
    assert.equal(a.addresses.cities[0].orders, 3);
    assert.equal(a.customers.returning, 1);
    assert.equal(a.products.top[0].units, 4);
    assert.equal(a.traffic.steps.length, 4);
    assert.equal(a.products.mostViewed[0].viewers, 1);
    assert.equal((await call('GET', '/api/admin/attention', { token: admin })).data.pendingOrders, 2);
  });

  await t.test('applies store settings to new orders', async () => {
    const bad = await call('PUT', '/api/admin/settings', { token: admin, body: { shippingFee: -5 } });
    assert.equal(bad.status, 400);
    await call('PUT', '/api/admin/settings', { token: admin, body: { shippingFee: 100 } });
    assert.equal((await call('GET', '/api/store')).data.store.shippingFee, 100);
    assert.equal((await order(customer)).data.order.shipping, 100);
  });

  await t.test('takes orders from guests, and charges delivery by payment method', async () => {
    await call('PUT', `/api/products/${product._id}`, { token: admin, body: { stockCount: 20 } });
    const guest = { ...address, email: 'Guest@example.com' };
    const place = async (paymentMethod, quantity, extra) =>
      order(undefined, { paymentMethod, shippingAddress: guest, ...extra }, quantity);

    // 3 x 2000 is over the 5000 for free delivery; the fee was set to 100 above
    for (const [method, quantity, shipping] of [
      ['cod', 3, 100], ['cod', 1, 100], ['bank', 3, 0], ['bank', 1, 100], ['easypaisa', 3, 0], ['jazzcash', 3, 0],
    ]) {
      const placed = await place(method, quantity);
      assert.equal(placed.status, 201, method);
      assert.equal(placed.data.order.userId, null);
      assert.equal(placed.data.order.shipping, shipping, `${method} x ${quantity}`);
      assert.equal(placed.data.order.grandTotal, 2000 * quantity + shipping);
      assert.equal((await call('GET', `/api/orders/${placed.data.order._id}`)).status, 401);
      assert.equal((await call('GET', `/api/orders/${placed.data.order._id}`, { token: customer })).status, 404);
    }
    assert.equal((await stock()).stockCount, 6);
    assert.equal((await place('card', 1)).status, 400);
    assert.equal((await place('cod', 1, { discountCode: 'TWICE' })).status, 400);
    // An expired login is renewed by the website, never turned into a guest order
    assert.equal((await order('expired')).status, 401);
    assert.equal((await call('GET', '/api/orders')).status, 401);
    assert.equal((await stock()).stockCount, 6);

    const { customers } = (await call('GET', '/api/admin/analytics?days=7', { token: admin })).data;
    assert.equal(customers.buyers, 2);
    const top = customers.top.find((c) => c.email === 'Guest@example.com');
    assert.deepEqual([top._id, top.name, top.orders], [null, 'Sara Khan', 6]);
  });

  await t.test('adds JazzCash to a database made before it', async () => {
    await db.query('alter table orders drop constraint orders_payment_method_check');
    await db.query(`alter table orders add constraint orders_payment_method_check
      check (payment_method in ('cod', 'bank', 'easypaisa')) not valid`);
    await db.connectDB();
    await db.connectDB();
    const placed = await order(undefined, { paymentMethod: 'jazzcash' });
    assert.equal(placed.status, 201);
  });

  await t.test('protects categories in use', async () => {
    const { categories } = (await call('GET', '/api/admin/categories', { token: admin })).data;
    const id = (slug) => categories.find((c) => c.slug === slug)._id;
    assert.equal((await call('DELETE', `/api/admin/categories/${id('shirts')}`, { token: admin })).status, 400);
    assert.equal((await call('DELETE', `/api/admin/categories/${id('jackets')}`, { token: admin })).status, 200);
  });

  await t.test('blocks a customer at once, and never the admin themself', async () => {
    const { customers } = (await call('GET', '/api/admin/customers?sort=spent', { token: admin })).data;
    const sara = customers.find((c) => c.role === 'customer');
    const me = customers.find((c) => c.role === 'admin');
    assert.equal(sara.orderCount, 5);
    assert.equal(sara.password, undefined);
    const detail = (await call('GET', `/api/admin/customers/${sara._id}`, { token: admin })).data;
    assert.equal(detail.orders.length, 5);
    assert.equal(detail.orders[0].items[0].name, 'Test Kurta');
    assert.ok(!JSON.stringify(detail).toLowerCase().includes('hash'), 'password and session hashes stay private');
    assert.equal((await call('PATCH', `/api/admin/customers/${me._id}`, { token: admin, body: { isBlocked: true } })).status, 400);
    assert.equal((await call('PATCH', `/api/admin/customers/${sara._id}`, { token: admin, body: { isBlocked: true } })).status, 200);
    assert.equal((await call('GET', '/api/orders', { token: customer })).status, 401);
    assert.equal((await call('POST', '/api/auth/login', { body: { email: 'sara@example.com', password: 'secret123' } })).status, 403);
  });

  await t.test('changes the password and ends old sessions', async () => {
    const change = (currentPassword) =>
      call('PUT', '/api/auth/password', { token: admin, body: { currentPassword, newPassword: 'new-secret-9' } });
    assert.equal((await change('wrong')).status, 400);
    const ok = await change('secret123');
    assert.equal(ok.status, 200);
    assert.equal((await call('GET', '/api/auth/me', { token: admin })).status, 401);
    assert.equal((await call('GET', '/api/auth/me', { token: ok.data.token })).status, 200);
  });

  await t.test('keeps the tables out of Supabase\'s public web API', async () => {
    // Supabase gives this role access to every table in the public schema
    await db.query('create role anon');
    await db.query('grant all on all tables in schema public to anon');
    const tables = await db.query("select tablename from pg_tables where schemaname = 'public'");
    assert.equal(tables.length, 9);
    await db.transaction(async (tx) => {
      await tx.query('set local role anon');
      for (const { tablename } of tables) {
        assert.equal((await tx.one(`select count(*) from ${tablename}`)).count, 0, tablename);
      }
    });
    await assert.rejects(db.transaction(async (tx) => {
      await tx.query('set local role anon');
      await tx.query("insert into categories (name, slug) values ('x', 'x')");
    }), /row-level security/);
  });
});
