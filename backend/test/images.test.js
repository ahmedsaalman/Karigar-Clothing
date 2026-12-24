const test = require('node:test');
const assert = require('node:assert/strict');
const { saveImage, sign } = require('../src/services/images');

const account = { cloudName: 'shop', apiKey: '123', apiSecret: 's3cret' };
const photo = Buffer.from([0xff, 0xd8, 0xff, 0x00, 0x01]);

// Stands in for Cloudinary, so nothing leaves this computer
const answerWith = (t, reply) => {
  const calls = [];
  t.mock.method(console, 'error', () => {});
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    calls.push(new Request(url, options));
    return reply();
  });
  return calls;
};

test('signs requests like the example in the Cloudinary docs', () => {
  const params = {
    timestamp: 1315060510, public_id: 'sample_image', eager: 'w_400,h_300,c_pad|w_260,h_200,c_crop',
  };
  assert.equal(sign(params, 'abcd'), 'bfd09f95f331f558cbd1320e67aa8d488770583e');
});

test('uploads to Cloudinary and returns an optimised address', async (t) => {
  const calls = answerWith(t, () => Response.json({
    secure_url: 'https://res.cloudinary.com/shop/image/upload/v1/libas-products/a.jpg',
  }));
  assert.equal(
    await saveImage(photo, 'jpg', account),
    'https://res.cloudinary.com/shop/image/upload/f_auto,q_auto/v1/libas-products/a.jpg'
  );

  assert.equal(calls[0].url, 'https://api.cloudinary.com/v1_1/shop/image/upload');
  const { file, api_key: apiKey, signature, ...signed } = Object.fromEntries(await calls[0].formData());
  assert.deepEqual(Buffer.from(await file.arrayBuffer()), photo);
  assert.equal(apiKey, '123');
  assert.equal(signature, sign(signed, account.apiSecret));
  assert.ok(!JSON.stringify(signed).includes(account.apiSecret), 'the secret is never sent');
});

test('explains Cloudinary errors without looking like an expired sign-in', async (t) => {
  const refuse = (status, message) => () => Response.json({ error: { message } }, { status });
  const cases = [
    [refuse(400, 'Too many megapixels'), 400, /megapixels/],
    [refuse(401, 'Invalid api_key 123'), 502, /Check the Cloudinary settings/],
    [() => new Response('<html>', { status: 503 }), 502, /try again/],
    [() => { throw new TypeError('fetch failed'); }, 502, /try again/],
  ];
  for (const [reply, statusCode, message] of cases) {
    answerWith(t, reply);
    await assert.rejects(saveImage(photo, 'jpg', account), { statusCode, message });
    t.mock.restoreAll();
  }
});
