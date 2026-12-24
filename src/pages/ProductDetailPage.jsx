// src/pages/ProductDetailPage.jsx

import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorMessage from '../components/ErrorMessage';
import Badge from '../components/Badge';
import PriceDisplay from '../components/PriceDisplay';
import LazyImage from '../components/LazyImage';
import { getProductById } from '../services/productService';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { getAssetUrl } from '../services/apiClient';
import { showFallbackImage } from '../utils/imageFallback';
import ImageZoomPortal from '../components/ImageZoomPortal';

function ProductDetailPage() {
  const { productId } = useParams();
  const { addToCart } = useCart();
  const { showSuccess, showError } = useToast();
  const navigate = useNavigate();

  const [product, setProduct] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedSize, setSelectedSize] = useState(null);
  const [selectedColor, setSelectedColor] = useState(0);
  const [selectedImage, setSelectedImage] = useState(0);
  const [addedToCart, setAddedToCart] = useState(false);
  const [addedConfirm, setAddedConfirm] = useState(null); // { size, quantity } that was added
  const [sizeError, setSizeError] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [isZoomOpen, setIsZoomOpen] = useState(false);

  useEffect(() => {
    async function loadProduct() {
      try {
        setIsLoading(true);
        setError(null);
        setSelectedSize(null);
        setSelectedImage(0);
        setSelectedColor(0);
        setQuantity(1);
        setAddedConfirm(null);

        const data = await getProductById(productId);
        setProduct(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setIsLoading(false);
      }
    }
    loadProduct();
    window.scrollTo(0, 0);
  }, [productId]);

  function handleAddToCart() {
    if (!selectedSize) {
      setSizeError(true);
      return;
    }
    const added = addToCart(product, selectedSize, {
      quantity,
      color: product.colorNames?.[selectedColor],
    });
    if (added === 0) {
      showError(`No more ${product.name} available — your cart has all we have`);
      return;
    }
    showSuccess(`${added} × ${product.name} (${selectedSize}) added to cart!`);
    if (added < quantity) showError(`Only ${added} more could be added`);
    setAddedToCart(true);
    setAddedConfirm({ size: selectedSize, quantity: added });
    setSizeError(false);
    setTimeout(() => setAddedToCart(false), 1500);
    setTimeout(() => setAddedConfirm(null), 3000);
  }

  if (isLoading) return <LoadingSpinner message="Refining product details..." />;
  if (error) return <ErrorMessage message={error} onRetry={() => navigate(`/products/${productId}`)} />;
  if (!product) return <ErrorMessage message="Product not found" />;

  const images = product.images?.length ? product.images : [product.image];
  const maxQuantity = Math.max(1, Math.min(10, product.stockCount ?? 10));

  return (
    <>
      <style>{detailCSS}</style>
      <div className="pdp">
        <nav className="pdp-nav">
          <Link to="/" className="pdp-nav__link">Home</Link>
          <span className="pdp-nav__sep">/</span>
          <Link to="/products" className="pdp-nav__link">Collection</Link>
          <span className="pdp-nav__sep">/</span>
          <span className="pdp-nav__curr">{product.name}</span>
        </nav>

        <div className="pdp-main">
          {/* Gallery */}
          <div className="pdp-gallery">
            <div className="pdp-gallery__main" onClick={() => setIsZoomOpen(true)}>
              <LazyImage
                src={getAssetUrl(images[selectedImage])}
                alt={product.name}
                className="pdp-gallery__img"
              />
              {product.badge && (
                <div className="pdp-gallery__badge">
                  <Badge type={product.badge} />
                </div>
              )}
              <div className="pdp-gallery__zoom-hint">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/><line x1="11" y1="8" x2="11" y2="14"/><line x1="8" y1="11" x2="14" y2="11"/></svg>
                <span>Click to zoom</span>
              </div>
            </div>

            <div className="pdp-gallery__thumbs">
              {images.map((img, i) => (
                <button
                  key={i}
                  className={`pdp-gallery__thumb ${selectedImage === i ? 'pdp-gallery__thumb--active' : ''}`}
                  onClick={() => setSelectedImage(i)}
                >
                  <img src={getAssetUrl(img)} alt="" onError={showFallbackImage} />
                </button>
              ))}
            </div>
          </div>

          {/* Info */}
          <div className="pdp-info">
            <header className="pdp-header">
              <h1 className="pdp-title">{product.name}</h1>
              <div className="pdp-rating">
                <div className="pdp-stars">
                  {[...Array(5)].map((_, i) => (
                    <svg
                      key={i}
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill={i < Math.floor(product.rating) ? 'var(--color-gold)' : 'rgba(0,0,0,0.05)'}
                      stroke={i < Math.floor(product.rating) ? 'var(--color-gold)' : 'var(--color-border)'}
                    >
                      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
                    </svg>
                  ))}
                </div>
                <span className="pdp-rating-text">{product.rating} ({product.reviewCount} reviews)</span>
              </div>
            </header>

            <div className="pdp-price">
              <PriceDisplay price={product.price} originalPrice={product.originalPrice} />
            </div>

            <p className="pdp-desc">{product.description}</p>

            <div className="pdp-divider" />

            {/* Colors */}
            <div className="pdp-option">
              <label className="pdp-option__label">
                Color: <span>{product.colorNames?.[selectedColor]}</span>
              </label>
              <div className="pdp-swatches">
                {product.colors?.map((color, i) => (
                  <button
                    key={i}
                    className={`pdp-swatch ${selectedColor === i ? 'pdp-swatch--active' : ''}`}
                    style={{ backgroundColor: color }}
                    onClick={() => setSelectedColor(i)}
                    title={product.colorNames?.[i]}
                  />
                ))}
              </div>
            </div>

            {/* Sizes */}
            <div className="pdp-option">
              <label className="pdp-option__label">
                Size: <span className={!selectedSize ? 'pdp-option__req' : ''}>{selectedSize || 'Select Size'}</span>
              </label>
              <div className="pdp-sizes">
                {product.sizes?.map(size => (
                  <button
                    key={size}
                    className={`pdp-size-btn ${selectedSize === size ? 'pdp-size-btn--active' : ''} ${sizeError && !selectedSize ? 'pdp-size-btn--error-hint' : ''}`}
                    onClick={() => { setSelectedSize(size === selectedSize ? null : size); setSizeError(false); }}
                  >
                    {size}
                  </button>
                ))}
              </div>
              {sizeError && (
                <p className="pdp-size-error">← Please select a size before adding to cart</p>
              )}
            </div>

            {/* Quantity */}
            <div className="pdp-option">
              <label className="pdp-option__label">Quantity:</label>
              <div className="pdp-qty">
                <button className="pdp-qty__btn" onClick={() => setQuantity(q => Math.max(1, q - 1))}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="5" y1="12" x2="19" y2="12"/></svg>
                </button>
                <span className="pdp-qty__val">{quantity}</span>
                <button className="pdp-qty__btn" onClick={() => setQuantity(q => Math.min(maxQuantity, q + 1))}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                </button>
              </div>
            </div>

            {/* Stock */}
            <div className={`pdp-stock ${product.inStock ? 'pdp-stock--in' : 'pdp-stock--out'}`}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                {product.inStock 
                  ? <polyline points="20 6 9 17 4 12" />
                  : <><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></>
                }
              </svg>
              <span>{product.inStock ? `In Stock (${product.stockCount} available)` : 'Out of Stock'}</span>
            </div>

            {/* Actions */}
            <div className="pdp-actions">
              <button
                className={`pdp-cart-btn ${addedToCart ? 'pdp-cart-btn--success' : ''}`}
                disabled={!product.inStock}
                onClick={handleAddToCart}
              >
                {addedToCart ? (
                  <><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" style={{ marginRight: '8px' }}><polyline points="20 6 9 17 4 12" /></svg>Added!</>
                ) : (
                  product.inStock ? `Add to Cart` : 'Out of Stock'
                )}
              </button>
              <button className="pdp-wish-btn" onClick={() => navigate('/cart')}>
                View Shopping Cart
              </button>
            </div>
            {addedConfirm && (
              <div className="pdp-added-confirm">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
                {addedConfirm.quantity > 1 ? `${addedConfirm.quantity}× ` : ''}{product.name} ({addedConfirm.size}) added to your cart
              </div>
            )}

            <button className="pdp-back" onClick={() => navigate('/products')}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
              Back to Collection
            </button>
          </div>
        </div>
      </div>

      {isZoomOpen && (
        <ImageZoomPortal
          images={images.map(getAssetUrl)}
          initialIndex={selectedImage}
          onClose={() => setIsZoomOpen(false)}
        />
      )}
    </>
  );
}

const detailCSS = `
  .pdp {
    max-width: 1300px;
    margin: 0 auto;
    padding: 100px 24px;
    background: var(--color-bg);
  }
  .pdp-nav {
    display: flex;
    align-items: center;
    gap: 12px;
    margin-bottom: 48px;
    font-family: var(--font-body);
  }
  .pdp-nav__link {
    color: var(--color-text-muted);
    text-decoration: none;
    font-size: 0.75rem;
    letter-spacing: 1px;
    text-transform: uppercase;
    font-weight: 700;
    transition: color 0.2s;
  }
  .pdp-nav__link:hover { color: var(--color-gold); }
  .pdp-nav__sep { color: var(--color-border); font-size: 0.7rem; }
  .pdp-nav__curr { color: var(--color-text-primary); font-size: 0.75rem; letter-spacing: 1px; text-transform: uppercase; font-weight: 800; }

  .pdp-main {
    display: grid;
    grid-template-columns: 1fr;
    gap: 60px;
  }
  @media (min-width: 900px) {
    .pdp-main { grid-template-columns: 1.2fr 1fr; }
  }

  /* Gallery */
  .pdp-gallery {
    display: flex;
    flex-direction: column;
    gap: 20px;
  }
  .pdp-gallery__main {
    position: relative;
    aspect-ratio: 3/4;
    background: var(--color-bg-elevated);
    border-radius: 4px;
    overflow: hidden;
    cursor: zoom-in;
    border: 1px solid var(--color-border);
  }
  .pdp-gallery__badge {
    position: absolute;
    top: 20px;
    left: 20px;
    z-index: 5;
  }
  .pdp-gallery__zoom-hint {
    position: absolute;
    bottom: 20px;
    right: 20px;
    background: rgba(0,0,0,0.6);
    backdrop-filter: blur(8px);
    padding: 8px 16px;
    border-radius: 999px;
    display: flex;
    align-items: center;
    gap: 8px;
    color: #ffffff;
    font-size: 0.7rem;
    letter-spacing: 1px;
    text-transform: uppercase;
    font-weight: 700;
    opacity: 0;
    transform: translateY(10px);
    transition: all 0.3s ease;
  }
  .pdp-gallery__main:hover .pdp-gallery__zoom-hint {
    opacity: 1;
    transform: translateY(0);
  }

  .pdp-gallery__thumbs {
    display: flex;
    gap: 12px;
    overflow-x: auto;
    padding-bottom: 10px;
  }
  .pdp-gallery__thumb {
    width: 80px;
    height: 100px;
    flex-shrink: 0;
    background: var(--color-bg-elevated);
    border: 1px solid var(--color-border);
    border-radius: 4px;
    padding: 0;
    overflow: hidden;
    cursor: pointer;
    transition: all 0.2s;
  }
  .pdp-gallery__thumb img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    opacity: 0.5;
    transition: opacity 0.2s;
  }
  .pdp-gallery__thumb:hover img { opacity: 0.8; }
  .pdp-gallery__thumb--active {
    border-color: var(--color-gold);
    box-shadow: 0 0 0 2px var(--color-gold-dim);
  }
  .pdp-gallery__thumb--active img { opacity: 1; }

  /* Info */
  .pdp-info {
    display: flex;
    flex-direction: column;
    gap: 32px;
  }
  .pdp-title {
    font-family: var(--font-display);
    font-size: clamp(2rem, 4vw, 3rem);
    color: var(--color-text-primary);
    margin: 0;
    line-height: 1.1;
    font-weight: 900;
  }
  .pdp-rating {
    display: flex;
    align-items: center;
    gap: 12px;
    margin-top: 12px;
  }
  .pdp-stars { display: flex; gap: 4px; }
  .pdp-rating-text {
    font-size: 0.75rem;
    color: var(--color-text-muted);
    letter-spacing: 0.5px;
    font-family: var(--font-body);
  }

  .pdp-price {
    padding: 24px 0;
    border-top: 1px solid var(--color-border);
    border-bottom: 1px solid var(--color-border);
  }
  .pdp-desc {
    color: var(--color-text-secondary);
    font-size: 0.95rem;
    line-height: 1.8;
    margin: 0;
  }
  .pdp-divider { height: 1px; background: var(--color-border); }

  /* Options */
  .pdp-option {
    display: flex;
    flex-direction: column;
    gap: 16px;
  }
  .pdp-option__label {
    font-size: 0.72rem;
    letter-spacing: 2px;
    text-transform: uppercase;
    color: var(--color-text-muted);
    font-weight: 800;
  }
  .pdp-option__label span { color: var(--color-text-primary); margin-left: 8px; }
  .pdp-option__req { color: var(--color-error) !important; font-style: italic; opacity: 0.8; }

  .pdp-swatches { display: flex; gap: 12px; }
  .pdp-swatch {
    width: 32px;
    height: 32px;
    border-radius: 50%;
    border: 2px solid var(--color-bg);
    box-shadow: 0 0 0 1px var(--color-border);
    cursor: pointer;
    transition: all 0.2s;
  }
  .pdp-swatch--active {
    box-shadow: 0 0 0 2px var(--color-gold);
    transform: scale(1.15);
  }

  .pdp-sizes { display: flex; gap: 10px; flex-wrap: wrap; }
  .pdp-size-btn {
    min-width: 52px;
    height: 44px;
    background: transparent;
    border: 1px solid var(--color-border);
    color: var(--color-text-secondary);
    font-size: 0.8rem;
    font-weight: 700;
    cursor: pointer;
    transition: all 0.2s;
    border-radius: 4px;
  }
  .pdp-size-btn:hover { border-color: var(--color-gold); color: var(--color-text-primary); }
  .pdp-size-btn--active {
    background: var(--color-gold);
    color: #ffffff;
    border-color: var(--color-gold);
    font-weight: 800;
  }

  /* Qty */
  .pdp-qty {
    display: flex;
    align-items: center;
    width: fit-content;
    background: var(--color-bg-elevated);
    border: 1px solid var(--color-border);
    border-radius: 4px;
    overflow: hidden;
  }
  .pdp-qty__btn {
    width: 44px;
    height: 44px;
    border: none;
    background: transparent;
    color: var(--color-text-secondary);
    cursor: pointer;
    transition: all 0.2s;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .pdp-qty__btn:hover { background: rgba(0,0,0,0.05); color: var(--color-text-primary); }
  .pdp-qty__val {
    width: 50px;
    text-align: center;
    color: var(--color-text-primary);
    font-weight: 800;
    font-family: var(--font-body);
  }

  /* Stock */
  .pdp-stock {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 0.8rem;
    font-weight: 700;
  }
  .pdp-stock--in { color: var(--color-success); }
  .pdp-stock--out { color: var(--color-error); }

  /* Actions */
  .pdp-actions {
    display: flex;
    flex-direction: column;
    gap: 16px;
    margin-top: 10px;
  }
  .pdp-cart-btn {
    width: 100%;
    padding: 20px;
    background: var(--color-gold);
    color: #ffffff;
    border: none;
    border-radius: 4px;
    font-size: 0.9rem;
    font-weight: 900;
    letter-spacing: 2px;
    text-transform: uppercase;
    cursor: pointer;
    transition: all 0.3s cubic-bezier(0.4,0,0.2,1);
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .pdp-cart-btn:hover:not(:disabled) {
    background: var(--color-gold-light);
    transform: translateY(-2px);
    box-shadow: 0 4px 14px var(--color-gold-glow);
  }
  .pdp-cart-btn--success {
    background: var(--color-success) !important;
    color: #fff !important;
  }
  .pdp-cart-btn:disabled {
    background: rgba(0,0,0,0.05);
    color: var(--color-text-muted);
    cursor: not-allowed;
  }

  .pdp-wish-btn {
    width: 100%;
    padding: 18px;
    background: transparent;
    border: 1px solid var(--color-border);
    color: var(--color-text-secondary);
    border-radius: 4px;
    font-size: 0.85rem;
    font-weight: 800;
    letter-spacing: 1.5px;
    text-transform: uppercase;
    cursor: pointer;
    transition: all 0.2s;
  }
  .pdp-wish-btn:hover {
    border-color: var(--color-gold);
    color: var(--color-gold);
    background: var(--color-gold-dim);
  }

  /* Inline size error */
  .pdp-size-error {
    font-size: 0.8rem;
    color: #e05c5c;
    font-weight: 700;
    margin: 0;
    padding: 8px 12px;
    background: rgba(224,92,92,0.06);
    border: 1px solid rgba(224,92,92,0.2);
    border-radius: 4px;
    animation: pdpShake 0.35s ease;
  }
  @keyframes pdpShake {
    0%,100% { transform: translateX(0); }
    25% { transform: translateX(-5px); }
    75% { transform: translateX(5px); }
  }
  .pdp-size-btn--error-hint {
    border-color: rgba(224,92,92,0.45) !important;
    color: #e05c5c !important;
  }

  /* Inline add-to-cart confirmation */
  .pdp-added-confirm {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 14px 18px;
    background: rgba(76,175,125,0.1);
    border: 1px solid rgba(76,175,125,0.3);
    border-radius: 4px;
    font-size: 0.82rem;
    font-weight: 700;
    color: #4caf7d;
    letter-spacing: 0.5px;
    animation: pdpConfirmIn 0.3s ease;
  }
  @keyframes pdpConfirmIn {
    from { opacity: 0; transform: translateY(6px); }
    to   { opacity: 1; transform: translateY(0); }
  }

  .pdp-back {
    display: flex;
    align-items: center;
    gap: 10px;
    background: none;
    border: none;
    color: var(--color-text-muted);
    font-size: 0.8rem;
    font-weight: 700;
    cursor: pointer;
    padding: 10px 0;
    transition: color 0.2s;
    margin-top: 10px;
  }
  .pdp-back:hover { color: var(--color-gold); }

  /* ── Mobile ── */
  @media (max-width: 768px) {
    .pdp {
      padding: 88px 16px 48px;
    }
    .pdp-nav {
      margin-bottom: 24px;
      flex-wrap: wrap;
      gap: 8px;
    }
    .pdp-main {
      gap: 32px;
    }
    .pdp-gallery__main {
      aspect-ratio: 4/5;
    }
    .pdp-gallery__thumb {
      width: 64px;
      height: 80px;
    }
    .pdp-info {
      gap: 20px;
    }
    .pdp-title {
      font-size: clamp(1.6rem, 7vw, 2.4rem);
    }
    .pdp-size-btn {
      min-width: 48px;
      height: 44px;
      font-size: 0.82rem;
    }
    .pdp-cart-btn {
      padding: 18px;
      font-size: 0.85rem;
    }
    .pdp-wish-btn {
      padding: 14px;
    }
    .pdp-actions {
      gap: 12px;
    }
  }

  @media (max-width: 480px) {
    .pdp {
      padding: 80px 12px 40px;
    }
    .pdp-gallery__thumbs {
      gap: 8px;
    }
    .pdp-gallery__thumb {
      width: 56px;
      height: 70px;
    }
    .pdp-sizes {
      gap: 8px;
    }
    .pdp-size-btn {
      min-width: 44px;
    }
  }
`;

export default ProductDetailPage;