const fs = require('fs');
const path = require('path');
const { Pool, types } = require('pg');
const loadEnv = require('./env');

// pg returns these as text by default; prices and counts fit safely in a number
types.setTypeParser(types.builtins.NUMERIC, Number);
types.setTypeParser(types.builtins.INT8, Number);

const connection = (databaseUrl) => {
  const url = new URL(databaseUrl);
  if (!/\.supabase\.(com|co)$/.test(url.hostname)) return { connectionString: databaseUrl };
  // Supabase signs its own certificate, so Node has to be told to trust it.
  // An sslmode in the address would override this.
  url.searchParams.delete('sslmode');
  return {
    connectionString: url.href,
    ssl: { ca: fs.readFileSync(path.join(__dirname, 'supabase-ca.crt'), 'utf8') },
  };
};

const pool = new Pool({
  ...connection(loadEnv().databaseUrl),
  // Supabase's session pooler allows 15 in total on the free plan, and two
  // servers run side by side during a deploy
  max: 5,
  connectionTimeoutMillis: 15_000,
});
// Without this, a dropped idle connection would stop the whole server
pool.on('error', (error) => console.error('Database connection lost:', error.message));

// Columns are snake_case; the API answers in camelCase with the id as _id
const toKey = (column) =>
  column === 'id' ? '_id' : column.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase());
const toColumn = (key) => key.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);
const toRow = (row) => Object.fromEntries(Object.entries(row).map(([k, v]) => [toKey(k), v]));

const makeDb = (client) => {
  const query = async (text, params) => (await client.query(text, params)).rows?.map(toRow);
  const one = async (text, params) => (await query(text, params))[0] || null;

  return {
    query,
    one,
    // Table and key names go straight into the SQL: they must come from our code
    insert: (table, values) => {
      const keys = Object.keys(values);
      return one(
        `insert into ${table} (${keys.map(toColumn).join(', ')})
         values (${keys.map((_, i) => `$${i + 1}`).join(', ')}) returning *`,
        Object.values(values)
      );
    },
    update: (table, id, values) => {
      const changes = Object.keys(values).map((key, i) => `${toColumn(key)} = $${i + 2}`);
      return one(
        `update ${table} set ${[...changes, 'updated_at = now()'].join(', ')} where id = $1 returning *`,
        [id, ...Object.values(values)]
      );
    },
  };
};

// Everything inside happens completely or not at all
const transaction = async (work) => {
  const client = await pool.connect();
  try {
    await client.query('begin');
    const result = await work(makeDb(client));
    await client.query('commit');
    client.release();
    return result;
  } catch (error) {
    // A connection that cannot roll back is broken, so it is thrown away
    const broken = await client.query('rollback').then(() => false, () => true);
    client.release(broken);
    throw error;
  }
};

const connectDB = async () => {
  await pool.query(fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8'));
  console.log(`✅ PostgreSQL connected: ${new URL(loadEnv().databaseUrl).hostname}`);
};

module.exports = { ...makeDb(pool), transaction, connectDB, closeDB: () => pool.end() };
