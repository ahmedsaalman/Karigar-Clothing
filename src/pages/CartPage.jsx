// src/pages/CartPage.jsx

import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { postRequest, getAssetUrl } from '../services/apiClient';
import { formatPrice } from '../components/PriceDisplay';
import LazyImage from '../components/LazyImage';
import Logo from '../components/Logo';
import Icon from '../components/Icon';

function CartPage() {
  const {
    cartItems,
    cartCount,
    subtotal,
    discountCode,
    discountAmount,
    cartTotal,
    getShipping,
    freeShippingThreshold,
    canAddMore,
    removeFromCart,
    updateQuantity,
    clearCart,
    applyDiscount,
    removeDiscount,
  } = useCart();

  const { isAuthenticated, isLoading: authLoading } = useAuth();

  const { showSuccess, showError } = useToast();
  const navigate = useNavigate();

  // The payment method is chosen at checkout, so this shows the cash on delivery price
  const shipping = getShipping('cod');
  const leftForFree = freeShippingThreshold - cartTotal;

  // Local state for discount input
  const [discountInput, setDiscountInput] = useState('');
  const [discountLoading, setDiscountLoading] = useState(false);

  // Inline clear-cart confirmation
  const [showClearConfirm, setShowClearConfirm] = useState(false);

  function handleRemove(item) {
    removeFromCart(item.key);
    showSuccess(`${item.name} removed`);
  }

  function handleClearCart() {
    setShowClearConfirm(true);
  }

  function confirmClearCart() {
    clearCart();
    setShowClearConfirm(false);
    showSuccess('Cart emptied');
  }

  function cancelClearCart() {
    setShowClearConfirm(false);
  }

  async function handleApplyDiscount() {
    if (!discountInput.trim()) return;
    if (!isAuthenticated && !authLoading) {
      showError('Log in first to use a discount code');
      return;
    }

    setDiscountLoading(true);
    try {
      const response = await postRequest('/discounts/validate', { code: discountInput });
      applyDiscount(response.code, response.discountPercent);
      showSuccess(`${response.code} applied, ${response.discountPercent}% off`);
      setDiscountInput('');
    } catch (error) {
      showError(error.message || 'Invalid discount code');
    } finally {
      setDiscountLoading(false);
    }
  }

  if (cartItems.length === 0) {
    return (
      <div className="wrap page">
        <div className="empty">
          <Logo variant="mark" />
          <h1>Your cart is empty</h1>
          <p>Tap the red dot under any product to pick a size and add it here.</p>
          <Link to="/products" className="btn">Shop everything</Link>
        </div>
      </div>
    );
  }

  return (
    <>
      <style>{cartCSS}</style>
      <div className="wrap page">
        <div className="page-head">
          <div>
            <h1>Your cart</h1>
            <p>{cartCount} {cartCount === 1 ? 'item' : 'items'}</p>
          </div>
          {showClearConfirm ? (
            <div className="cart__confirm" role="alert">
              <span>Remove everything?</span>
              <button onClick={confirmClearCart} className="btn btn--sm">Empty cart</button>
              <button onClick={cancelClearCart} className="btn btn--line btn--sm">Keep items</button>
            </div>
          ) : (
            <button onClick={handleClearCart} className="link">Empty cart</button>
          )}
        </div>

        <div className="split">
          <ul className="cart__list">
            {cartItems.map(item => (
              <li key={item.key} className="cart__item">
                <Link to={`/products/${item.id}`} className="cart__photo" tabIndex={-1} aria-hidden="true">
                  <LazyImage src={getAssetUrl(item.image)} alt="" />
                </Link>
                <div className="cart__info">
                  <h2><Link to={`/products/${item.id}`}>{item.name}</Link></h2>
                  <p>Size {item.size}, {item.color && `${item.color}, `}{formatPrice(item.price)} each</p>
                  <div className="qty">
                    <button onClick={() => updateQuantity(item.key, item.quantity - 1)} aria-label={`One less ${item.name}`}><Icon name="minus" size={16} /></button>
                    <output aria-label="Quantity">{item.quantity}</output>
                    <button disabled={!canAddMore(item)} onClick={() => updateQuantity(item.key, item.quantity + 1)} aria-label={`One more ${item.name}`}><Icon name="plus" size={16} /></button>
                  </div>
                </div>
                <div className="cart__side">
                  <strong>{formatPrice(item.price * item.quantity)}</strong>
                  <button onClick={() => handleRemove(item)} className="link" aria-label={`Remove ${item.name}`}>Remove</button>
                </div>
              </li>
            ))}
          </ul>

          <aside className="panel panel--sticky">
            <h2>Summary</h2>
            <div className="rows">
              <div><span>Subtotal</span><span>{formatPrice(subtotal)}</span></div>
              {discountCode && (
                <div>
                  <span>Code {discountCode} <button onClick={removeDiscount} className="link link--inline">Remove</button></span>
                  <span>−{formatPrice(discountAmount)}</span>
                </div>
              )}
              <div><span>Delivery</span><span>{shipping === 0 ? 'Free' : formatPrice(shipping)}</span></div>
              {shipping > 0 && (
                <p className="hint">
                  {leftForFree > 0
                    ? `Spend ${formatPrice(leftForFree)} more and delivery is free when you pay in advance.`
                    : 'Delivery is free if you pay in advance. You choose how to pay at checkout.'}
                </p>
              )}
              <div className="rows__total"><span>Total</span><span>{formatPrice(cartTotal + shipping)}</span></div>
            </div>

            {!discountCode && (
              <form className="cart__code" onSubmit={e => { e.preventDefault(); handleApplyDiscount(); }}>
                <label className="field">
                  <span className="field__label">Discount code</span>
                  <input className="input" value={discountInput} onChange={e => setDiscountInput(e.target.value.toUpperCase())} autoComplete="off" />
                </label>
                <button className="btn btn--line" disabled={discountLoading || !discountInput.trim()}>
                  {discountLoading ? 'Checking' : 'Apply'}
                </button>
              </form>
            )}

            <button className="btn btn--block" onClick={() => navigate('/checkout')}>Go to checkout</button>
            <Link to="/products" className="link cart__more">Keep shopping</Link>
          </aside>
        </div>
      </div>
    </>
  );
}

const cartCSS = `
  .cart__confirm { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; }
  .cart__list { border-top: var(--baseline) solid var(--ink); }
  .cart__item { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 14px 18px; padding: 20px 0; border-bottom: 1px solid var(--grey-1); }
  .cart__photo { position: relative; width: 96px; height: 120px; overflow: hidden; border-radius: var(--cut-md); }
  .cart__photo img { width: 100%; height: 100%; object-fit: cover; }
  .cart__info h2 { font-family: var(--font-body); font-size: var(--text-base); font-weight: 650; line-height: 1.3; letter-spacing: 0; }
  .cart__info h2 a { text-decoration: none; }
  .cart__info h2 a:hover { color: var(--red); }
  .cart__info p { margin: 2px 0 12px; color: var(--grey-3); }
  .cart__side { grid-column: 1 / -1; display: flex; align-items: center; justify-content: space-between; font-variant-numeric: tabular-nums; }
  .cart__side strong { font-size: var(--text-lg); }
  .cart__code { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 8px; align-items: end; margin: 24px 0; }
  .cart__more { margin-top: 8px; }
  @media (min-width: 640px) {
    .cart__item { grid-template-columns: auto minmax(0, 1fr) auto; }
    .cart__side { grid-column: auto; flex-direction: column; align-items: flex-end; }
  }
`;

export default CartPage;
