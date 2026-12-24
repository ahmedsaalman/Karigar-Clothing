const test = require('node:test');
const assert = require('node:assert/strict');
const loadEnv = require('../src/config/env');

test('loadEnv throws when required variables are missing', () => {
  const original = { ...process.env };
  delete process.env.MONGO_URI;
  delete process.env.JWT_SECRET;
  delete process.env.JWT_REFRESH_SECRET;

  assert.throws(() => loadEnv(), /Missing required environment variables/);
  process.env = original;
});

test('loadEnv parses cors origins and defaults', () => {
  const original = { ...process.env };
  process.env.MONGO_URI = 'mongodb://localhost:27017/aamadmii';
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
    MONGO_URI: 'mongodb://localhost:27017/x', JWT_SECRET: 'a', JWT_REFRESH_SECRET: 'b',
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
