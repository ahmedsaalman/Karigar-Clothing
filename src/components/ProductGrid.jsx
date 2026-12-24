// src/components/ProductGrid.jsx

import ProductCard from './ProductCard';

function ProductGrid({ products }) {
  return (
    <div className="items">
      {products.map(product => (
        <ProductCard key={product.id} product={product} />
      ))}
    </div>
  );
}

export default ProductGrid;
