/**
 * Seed script: fills a new, empty database with
 *  - the 30 demo products in data/catalogue.json
 *  - 3 discount codes (LIBAS10, NEWUSER20, PREMIUM15)
 *  - the first admin account, from ADMIN_EMAIL and ADMIN_PASSWORD
 *
 * Usage:
 *   node src/seed.js          → stops if there are already products or accounts
 *   node src/seed.js --products → adds only the demo products; stops if there are any products
 *   node src/seed.js --clear  → deletes products and discount codes only
 */

require('dotenv').config();
const db = require('./config/db');
const { createUser } = require('./services/users');
const { categories, products } = require('./data/catalogue.json');

const discountCodes = [
  { code: 'LIBAS10', discountPercent: 10, isActive: true },
  { code: 'NEWUSER20', discountPercent: 20, isActive: true },
  { code: 'PREMIUM15', discountPercent: 15, isActive: true },
];

// inStock follows from stockCount. The shop shows the newest first, so each
// product is a second older than the one before it.
const addProducts = async (tx) => {
  for (const { name, slug } of categories) {
    await tx.query('insert into categories (name, slug) values ($1, $2) on conflict do nothing', [name, slug]);
  }
  for (const [i, product] of products.entries()) {
    await tx.insert('products', { ...product, createdAt: new Date(Date.now() - i * 1000) });
  }
};

const seed = async () => {
  await db.connectDB();

  if (process.argv.includes('--clear')) {
    await db.query('delete from products');
    await db.query('delete from discount_codes');
    console.log('✅ Deleted all products and discount codes');
    return;
  }

  // The live shop may use this same database, so never write over it
  const used = await db.one(
    'select (select count(*) from products) as products, (select count(*) from users) as users'
  );
  const onlyProducts = process.argv.includes('--products');
  if (used.products || (used.users && !onlyProducts)) {
    throw new Error(
      `This database already has ${used.products} products and ${used.users} accounts. Nothing was changed`
    );
  }

  if (onlyProducts) {
    await db.transaction(addProducts);
    console.log(`✅ Added ${products.length} products`);
    return;
  }

  const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD || ADMIN_PASSWORD.length < 8) {
    throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD (8 characters or more) for the first admin account');
  }

  await db.transaction(async (tx) => {
    await addProducts(tx);
    for (const code of discountCodes) await tx.insert('discount_codes', code);
  });
  await createUser({ name: 'Admin', email: ADMIN_EMAIL, password: ADMIN_PASSWORD, role: 'admin' });

  console.log(`✅ Added ${products.length} products and ${discountCodes.length} discount codes`);
  console.log(`✅ Added the admin account ${ADMIN_EMAIL}`);
};

seed()
  .catch((error) => {
    console.error(`❌ ${error.message}`);
    process.exitCode = 1;
  })
  .finally(db.closeDB);
