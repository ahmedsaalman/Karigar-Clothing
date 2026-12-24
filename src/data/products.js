// The products shown when the API cannot be reached. They come from the same
// list that fills a new database, so the two never disagree.

import catalogue from '../../backend/src/data/catalogue.json';

const products = catalogue.products.map((product, i) => ({
  ...product,
  id: i + 1,
  inStock: product.stockCount > 0,
}));

export default products;
