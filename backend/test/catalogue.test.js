const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { categories, products } = require('../src/data/catalogue.json');

test('every demo product has a known category and at least three photos that exist', () => {
  const photos = path.resolve(__dirname, '../../public');
  for (const { slug, category, images, thumbnail } of products) {
    assert.ok(categories.some((c) => c.slug === category), slug);
    assert.ok(images.length >= 3, slug);
    assert.equal(thumbnail, images[0]);
    for (const image of images) assert.ok(fs.existsSync(path.join(photos, image)), image);
  }
  assert.equal(new Set(products.map((p) => p.slug)).size, products.length);
});
