// src/components/ProductCard.jsx
// Photo on a baseline with the red dot beneath it. The dot opens the sizes;
// picking a size adds it to the cart.

import { useState, memo } from 'react';
import { Link } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { useWishlistContext } from '../context/WishlistContext';
import Badge from './Badge';
import PriceDisplay from './PriceDisplay';
import HoverPhotos from './HoverPhotos';
import Icon from './Icon';
import { getAssetUrl } from '../services/apiClient';

function ProductCard({ product }) {
  const { addToCart } = useCart();
  const { showSuccess, showError } = useToast();
  const { toggleWishlist, isWishlisted } = useWishlistContext();
  const [isChoosing, setIsChoosing] = useState(false);
  const [addedSize, setAddedSize] = useState(null);

  const {
    id, name, price, originalPrice, image, images, badge, inStock,
    rating, reviewCount, sizes = [], colors = [], colorNames = [],
  } = product;

  const wishlisted = isWishlisted(id);
  const url = `/products/${id}`;
  // A sold-out product keeps its one faded photo
  const photos = (inStock && images?.length ? images : [image]).map(getAssetUrl);

  function handleWishlistToggle() {
    const added = toggleWishlist(product);
    showSuccess(added ? `${name} saved to wishlist` : `${name} removed from wishlist`);
  }

  function handleAdd(size) {
    if (addToCart(product, size) === 0) {
      showError(`Your cart already has every ${name} we have in stock`);
      return;
    }
    showSuccess(`${name}, size ${size}, added to cart`);
    setAddedSize(size);
    setTimeout(() => {
      setAddedSize(null);
      setIsChoosing(false);
    }, 900);
  }

  return (
    <article className={`item ${inStock ? '' : 'item--out'}`}>
      <Link to={url} className="photo item__photo" tabIndex={-1} aria-hidden="true">
        <HoverPhotos photos={photos} />
        <span className="item__tag">
          {inStock ? <Badge type={badge} /> : <span className="tag tag--ink">Sold out</span>}
        </span>
      </Link>
      <button
        className={`icon-btn item__wish ${wishlisted ? 'is-on' : ''}`}
        onClick={handleWishlistToggle}
        aria-pressed={wishlisted}
        aria-label={`Save ${name} to wishlist`}
      >
        <Icon name="heart" size={20} />
      </button>
      <div className="item__base" />

      <div className="item__body">
        <div>
          <h3 className="item__name"><Link to={url}>{name}</Link></h3>
          <PriceDisplay price={price} originalPrice={originalPrice} />
        </div>

        <button
          className="dot-btn"
          onClick={() => setIsChoosing(!isChoosing)}
          disabled={!inStock}
          aria-expanded={isChoosing}
          aria-label={inStock ? `Choose a size and add ${name} to cart` : `${name} is sold out`}
          title={inStock ? 'Add to cart' : 'Sold out'}
        >
          <Icon name="plus" size={20} strokeWidth={2.4} />
        </button>

        {isChoosing ? (
          <div className="item__sizes">
            <p>Pick a size to add it</p>
            <div className="choices">
              {sizes.map(size => (
                <button
                  key={size}
                  className={`choice dotted ${addedSize === size ? 'is-on' : ''}`}
                  onClick={() => handleAdd(size)}
                  disabled={addedSize !== null}
                >
                  {size}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="item__meta">
            <span className="swatches" role="img" aria-label={`Colours: ${colorNames.join(', ')}`}>
              {colors.map((color, i) => (
                <span key={color + i} className="swatch" style={{ backgroundColor: color }} title={colorNames[i]} />
              ))}
            </span>
            {reviewCount > 0 && <span>Rated {rating} ({reviewCount})</span>}
          </div>
        )}
      </div>
    </article>
  );
}

// The list is refreshed quietly, so a card redraws only when its product really changed
const isSame = ({ product: a }, { product: b }) =>
  a.id === b.id && a.updatedAt === b.updatedAt && a.stockCount === b.stockCount;

export default memo(ProductCard, isSame);
