// src/pages/WishlistPage.jsx

import { Link } from 'react-router-dom';
import { useWishlistContext } from '../context/WishlistContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { getAssetUrl } from '../services/apiClient';
import { useState } from 'react';
import PriceDisplay from '../components/PriceDisplay';
import LazyImage from '../components/LazyImage';
import Logo from '../components/Logo';
import Icon from '../components/Icon';

function WishlistPage() {
  const {
    wishlistItems,
    removeFromWishlist,
    clearWishlist,
  } = useWishlistContext();

  const { addToCart } = useCart();
  const { showSuccess, showError } = useToast();

  const [selectedSizes, setSelectedSizes] = useState({});
  const [sizeErrors, setSizeErrors] = useState({});

  function handleSizeSelect(productId, size) {
    setSelectedSizes(prev => ({ ...prev, [productId]: size }));
    // Clear any size error for this product when user selects a size
    setSizeErrors(prev => ({ ...prev, [productId]: false }));
  }

  function handleMoveToCart(product) {
    const size = selectedSizes[product.id];
    if (!size) {
      setSizeErrors(prev => ({ ...prev, [product.id]: true }));
      return;
    }
    if (addToCart(product, size) === 0) {
      showError(`Your cart already has every ${product.name} we have in stock`);
      return;
    }
    removeFromWishlist(product.id);
    showSuccess(`${product.name} moved to cart`);
  }

  function handleRemove(product) {
    removeFromWishlist(product.id);
    showSuccess(`${product.name} removed from wishlist`);
  }

  if (wishlistItems.length === 0) {
    return (
      <div className="wrap page">
        <div className="empty">
          <Logo variant="mark" />
          <h1>Nothing saved yet</h1>
          <p>Tap the heart on any shirt to keep it here for later.</p>
          <Link to="/products" className="btn">Shop all shirts</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="wrap page">
      <div className="page-head">
        <div>
          <h1>Wishlist</h1>
          <p>{wishlistItems.length} saved {wishlistItems.length === 1 ? 'shirt' : 'shirts'}</p>
        </div>
        <button onClick={clearWishlist} className="link">Remove all</button>
      </div>

      <div className="items">
        {wishlistItems.map(product => (
          <article key={product.id} className="item">
            <Link to={`/products/${product.id}`} className="photo item__photo" tabIndex={-1} aria-hidden="true">
              <LazyImage src={getAssetUrl(product.image)} alt="" />
            </Link>
            <button className="icon-btn item__wish" onClick={() => handleRemove(product)} aria-label={`Remove ${product.name} from wishlist`}>
              <Icon name="close" size={18} />
            </button>
            <div className="item__base" />

            <div className="item__body">
              <div>
                <h2 className="item__name"><Link to={`/products/${product.id}`}>{product.name}</Link></h2>
                <PriceDisplay price={product.price} originalPrice={product.originalPrice} />
              </div>
              <div className="item__sizes">
                <div className="choices" role="group" aria-label="Size">
                  {product.sizes?.map(size => (
                    <button
                      key={size}
                      onClick={() => handleSizeSelect(product.id, size)}
                      className={`choice dotted ${selectedSizes[product.id] === size ? 'is-on' : ''} ${sizeErrors[product.id] ? 'is-wrong' : ''}`}
                      aria-pressed={selectedSizes[product.id] === size}
                    >
                      {size}
                    </button>
                  ))}
                </div>
                {sizeErrors[product.id] && <span className="error" role="alert">Choose a size first.</span>}
              </div>
              <button onClick={() => handleMoveToCart(product)} disabled={!product.inStock} className="btn btn--sm btn--block" style={{ gridColumn: '1 / -1', marginTop: 8 }}>
                {product.inStock ? 'Move to cart' : 'Sold out'}
              </button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

export default WishlistPage;
