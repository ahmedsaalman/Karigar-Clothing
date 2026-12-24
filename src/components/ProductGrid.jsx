// src/components/ProductGrid.jsx

import { useEffect } from 'react';
import ProductCard from './ProductCard';

function ProductGrid({ products }) {
  // Most clicks here open a product, so its page is downloaded ahead of the click
  useEffect(() => { import('../pages/ProductDetailPage').catch(() => {}); }, []);

  return (
    <div className="items">
      {products.map(product => (
        <ProductCard key={product.id} product={product} />
      ))}
    </div>
  );
}

export default ProductGrid;
