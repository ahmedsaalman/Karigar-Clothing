// src/pages/ProductDetailPage.jsx

import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import LogoLoader from '../components/LogoLoader';
import useCatalogueLoader from '../hooks/useCatalogueLoader';
import ErrorMessage from '../components/ErrorMessage';
import Badge from '../components/Badge';
import PriceDisplay, { formatPrice } from '../components/PriceDisplay';
import { useStore } from '../services/storeService';
import LazyImage from '../components/LazyImage';
import { getProductById, getSeenProduct } from '../services/productService';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { getAssetUrl } from '../services/apiClient';
import { track } from '../services/track';
import ImageZoomPortal from '../components/ImageZoomPortal';
import Icon from '../components/Icon';
import { useWishlistContext } from '../context/WishlistContext';
import { BRAND } from '../config/brand';

function ProductDetailPage() {
  const { productId } = useParams();
  const { addToCart } = useCart();
  const store = useStore();
  const { showSuccess, showError } = useToast();
  const { toggleWishlist, isWishlisted } = useWishlistContext();
  const navigate = useNavigate();

  const [product, setProduct] = useState(() => getSeenProduct(productId));
  const [isLoading, setIsLoading] = useState(!product);
  const loader = useCatalogueLoader(isLoading);
  const [error, setError] = useState(null);
  const [selectedSize, setSelectedSize] = useState(null);
  const [selectedColor, setSelectedColor] = useState(0);
  const [selectedImage, setSelectedImage] = useState(0);
  const [addedToCart, setAddedToCart] = useState(false);
  const [sizeError, setSizeError] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [isZoomOpen, setIsZoomOpen] = useState(false);

  useEffect(() => {
    async function loadProduct() {
      try {
        setIsLoading(!getSeenProduct(productId));
        setError(null);
        setSelectedSize(null);
        setSelectedImage(0);
        setSelectedColor(0);
        setQuantity(1);

        const data = await getProductById(productId);
        setProduct(data);
        track('product', data.id);
      } catch (err) {
        setError(err.message);
      } finally {
        setIsLoading(false);
      }
    }
    loadProduct();
  }, [productId]);

  function handleAddToCart() {
    if (!selectedSize) {
      setSizeError(true);
      return;
    }
    const added = addToCart(product, selectedSize, { quantity, color: product.colorNames?.[selectedColor] });
    if (!added) {
      showError(`Your cart already has all the ${product.name} we can send in one order`);
      return;
    }
    showSuccess(`${added > 1 ? `${added} × ` : ''}${product.name}, size ${selectedSize}, added to cart`);
    if (added < quantity) showError(`We could only add ${added} more`);
    setAddedToCart(true);
    setSizeError(false);
    setTimeout(() => setAddedToCart(false), 1500);
  }

  if (loader) return <LogoLoader {...loader} message="Loading product..." />;
  if (error || !product) return <ErrorMessage message={error || 'Product not found.'} onRetry={() => navigate(0)} />;

  const images = (product.images?.length ? product.images : [product.image]).map(getAssetUrl);
  const maxQuantity = Math.max(1, Math.min(10, product.stockCount ?? 10));
  const wishlisted = isWishlisted(product.id);

  function handleWishlistToggle() {
    const added = toggleWishlist(product);
    showSuccess(added ? `${product.name} saved to wishlist` : `${product.name} removed from wishlist`);
  }

  return (
    <>
      <style>{detailCSS}</style>
      <div className="wrap page pdp">
        <Link to="/products" className="link pdp__back"><Icon name="left" size={18} /> All products</Link>

        <div className="pdp__grid">
          <div className="pdp__gallery">
            <button className="photo pdp__main" onClick={() => setIsZoomOpen(true)} aria-label="Open photo full size">
              <LazyImage src={images[selectedImage]} alt={product.name} eager />
              <span className="item__tag"><Badge type={product.badge} /></span>
            </button>
            <div className="pdp__base" />

            {images.length > 1 && (
              <div className="pdp__thumbs">
                {images.map((img, i) => (
                  <button
                    key={img}
                    className={`pdp__thumb dotted ${selectedImage === i ? 'is-on' : ''}`}
                    onClick={() => setSelectedImage(i)}
                    aria-label={`Show photo ${i + 1}`}
                    aria-pressed={selectedImage === i}
                  >
                    <span><LazyImage src={img} alt="" /></span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="pdp__info">
            <div>
              <h1>{product.name}</h1>
              {product.reviewCount > 0 && (
                <p className="pdp__rating">Rated {product.rating} out of 5 by {product.reviewCount} people</p>
              )}
            </div>

            <PriceDisplay price={product.price} originalPrice={product.originalPrice} large />
            <p className="pdp__desc">{product.description}</p>

            {product.colors?.length > 0 && (
              <fieldset className="pdp__opt">
                <legend>Colour: <strong>{product.colorNames?.[selectedColor]}</strong></legend>
                <div className="pdp__swatches">
                  {product.colors.map((color, i) => (
                    <button
                      key={color + i}
                      className={`swatch-btn dotted ${selectedColor === i ? 'is-on' : ''}`}
                      onClick={() => setSelectedColor(i)}
                      aria-label={product.colorNames?.[i] || `Colour ${i + 1}`}
                      aria-pressed={selectedColor === i}
                    >
                      <span className="swatch" style={{ backgroundColor: color }} />
                    </button>
                  ))}
                </div>
              </fieldset>
            )}

            <fieldset className="pdp__opt">
              <legend>Size: <strong>{selectedSize || 'not chosen yet'}</strong></legend>
              <div className="choices">
                {product.sizes?.map(size => (
                  <button
                    key={size}
                    className={`choice dotted ${selectedSize === size ? 'is-on' : ''} ${sizeError ? 'is-wrong' : ''}`}
                    onClick={() => { setSelectedSize(size === selectedSize ? null : size); setSizeError(false); }}
                    aria-pressed={selectedSize === size}
                  >
                    {size}
                  </button>
                ))}
              </div>
              {sizeError && <p className="error" role="alert">Choose a size first, then add it to your cart.</p>}
            </fieldset>

            <div className="pdp__buy">
              <div className="qty">
                <button onClick={() => setQuantity(q => Math.max(1, q - 1))} aria-label="One less"><Icon name="minus" size={18} /></button>
                <output aria-label="Quantity">{quantity}</output>
                <button onClick={() => setQuantity(q => Math.min(maxQuantity, q + 1))} aria-label="One more"><Icon name="plus" size={18} /></button>
              </div>
              <button className={`btn ${addedToCart ? 'btn--done' : ''}`} disabled={!product.inStock} onClick={handleAddToCart}>
                {!product.inStock ? 'Sold out' : addedToCart ? 'Added to cart' : 'Add to cart'}
              </button>
              <button
                className={`icon-btn ${wishlisted ? 'is-on' : ''}`}
                onClick={handleWishlistToggle}
                aria-pressed={wishlisted}
                aria-label="Save to wishlist"
              >
                <Icon name="heart" size={24} />
              </button>
            </div>

            <ul className="pdp__facts">
              <li>{product.inStock ? `${product.stockCount} in stock` : 'Out of stock right now'}</li>
              <li>Delivery {formatPrice(store.shippingFee)}, or free from {formatPrice(store.freeShippingThreshold)} when you pay in advance</li>
              <li>Cash on delivery, bank transfer, EasyPaisa or JazzCash</li>
              <li><a className="link link--inline" href={BRAND.whatsapp} target="_blank" rel="noopener noreferrer">Ask about this product on WhatsApp</a></li>
            </ul>
          </div>
        </div>
      </div>

      {isZoomOpen && (
        <ImageZoomPortal images={images} initialIndex={selectedImage} onClose={() => setIsZoomOpen(false)} />
      )}
    </>
  );
}

const detailCSS = `
  .pdp { padding-top: 16px; }
  .pdp__back { margin-bottom: 12px; }
  .pdp__grid { display: grid; gap: 32px; }
  .pdp__main { width: 100%; aspect-ratio: 4 / 5; border-radius: var(--cut-xl); cursor: zoom-in; }
  .pdp__base { height: 8px; background: var(--ink); }
  .pdp__thumbs { display: flex; gap: 10px; margin-top: 14px; overflow-x: auto; }
  .pdp__thumb { flex: none; padding: 0 0 16px; }
  .pdp__thumb span { position: relative; display: block; width: 72px; height: 90px; overflow: hidden; border-radius: var(--cut-sm); }
  .pdp__thumb img { width: 100%; height: 100%; object-fit: cover; }

  .pdp__info { display: grid; gap: 24px; align-content: start; }
  .pdp__info h1 { font-size: var(--text-3xl); }
  .pdp__rating { margin-top: 10px; color: var(--grey-3); }
  .pdp__desc { max-width: 54ch; color: var(--grey-3); }
  .pdp__opt { border: none; display: grid; gap: 10px; min-width: 0; }
  .pdp__opt legend { margin-bottom: 10px; color: var(--grey-3); }
  .pdp__opt legend strong { color: var(--ink); font-weight: 650; }
  .pdp__swatches { display: flex; flex-wrap: wrap; gap: 4px; margin-left: -4px; }
  .pdp__buy { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: center; gap: 12px; }
  .pdp__buy .qty button { height: 50px; width: 40px; }
  @media (max-width: 520px) {
    .pdp__buy { grid-template-columns: auto 1fr; }
    .pdp__buy .btn { grid-column: 1 / -1; order: 3; }
    .pdp__buy .icon-btn { justify-self: end; }
  }
  .pdp__facts { border-top: var(--baseline) solid var(--ink); }
  .pdp__facts li { padding: 12px 0; border-bottom: 1px solid var(--grey-1); }

  @media (min-width: 900px) {
    .pdp__grid { grid-template-columns: minmax(0, 1.08fr) minmax(0, 1fr); gap: clamp(40px, 6vw, 88px); }
    .pdp__info { position: sticky; top: calc(var(--header-h) + 28px); }
  }
`;

export default ProductDetailPage;
