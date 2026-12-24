const test = require('node:test');
const assert = require('node:assert/strict');
const loadEnv = require('../src/config/env');

test('loadEnv throws when required variables are missing', () => {
  const original = { ...process.env };
  delete process.env.DATABASE_URL;
  delete process.env.JWT_SECRET;
  delete process.env.JWT_REFRESH_SECRET;

  assert.throws(() => loadEnv(), /Missing required environment variables/);
  process.env = original;
});

test('loadEnv parses cors origins and defaults', () => {
  const original = { ...process.env };
  process.env.DATABASE_URL = 'postgresql://localhost/x';
  process.env.JWT_SECRET = 'a';
  process.env.JWT_REFRESH_SECRET = 'b';
  process.env.CORS_ORIGINS = 'http://localhost:5173, http://localhost:5174';

  const env = loadEnv();
  assert.deepEqual(env.corsOrigins, ['http://localhost:5173', 'http://localhost:5174']);
  process.env = original;
});

test('loadEnv reads CLOUDINARY_URL', () => {
  const original = { ...process.env };
  Object.assign(process.env, {
    DATABASE_URL: 'postgresql://localhost/x', JWT_SECRET: 'a', JWT_REFRESH_SECRET: 'b',
  });
  const read = (value) => {
    process.env.CLOUDINARY_URL = value;
    return loadEnv().cloudinary;
  };
  const account = { cloudName: 'shop', apiKey: '123', apiSecret: 's3-cret_' };

  assert.equal(read(''), null);
  assert.deepEqual(read('cloudinary://123:s3-cret_@shop'), account);
  assert.deepEqual(read('cloudinary://<123>:<s3-cret_>@shop'), account);
  assert.throws(() => read('cloudinary://123@shop'), (error) =>
    /must look like/.test(error.message) && !error.message.includes('123'));
  process.env = original;
});

test('loadEnv explains a wrong DATABASE_URL without showing it', () => {
  const original = { ...process.env };
  Object.assign(process.env, { JWT_SECRET: 'a', JWT_REFRESH_SECRET: 'b' });
  const host = 'aws-1-ap-south-1.pooler.supabase.com:5432/postgres';
  const read = (value) => {
    process.env.DATABASE_URL = value;
    return loadEnv().databaseUrl;
  };

  assert.equal(read(` postgresql://postgres.abc:s3cret@${host} `), `postgresql://postgres.abc:s3cret@${host}`);
  for (const [value, hint] of [
    [`postgresql://postgres.abc:[YOUR-PASSWORD]@${host}`, /without the \[ \]/],
    [`postgresql://postgres.abc:[s3cret]@${host}`, /without the \[ \]/],
    [`postgresql://postgres.abc:s3cret#1@${host}`, /letters and numbers/],
    [`postgresql://postgres.abc:s3cret/1@${host}`, /letters and numbers/],
    ['mongodb+srv://a:s3cret@cluster.mongodb.net/x', /postgresql:/],
  ]) {
    assert.throws(() => read(value), (error) => hint.test(error.message) && !error.message.includes('s3cret'));
  }
  process.env = original;
});
