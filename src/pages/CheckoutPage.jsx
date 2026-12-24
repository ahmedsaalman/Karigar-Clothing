// src/pages/CheckoutPage.jsx

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import useForm from '../hooks/useForm';
import FormField from '../components/FormField';
import LoginSuggestion from '../components/LoginSuggestion';
import LogoLoader from '../components/LogoLoader';
import PaymentDetails from '../components/PaymentDetails';
import { PAYMENT_METHODS, getPayTo } from '../config/payment';
import { useAuth } from '../context/AuthContext';
import { getAssetUrl } from '../services/apiClient';
import { placeOrder } from '../services/orderService';
import { useStore } from '../services/storeService';
import { track } from '../services/track';
import { formatPrice } from '../components/PriceDisplay';
import LazyImage from '../components/LazyImage';
import Logo from '../components/Logo';

const VALIDATION_RULES = {
  firstName: {
    required: true,
    requiredMessage: 'First name is required',
    minLength: 2,
    minLengthMessage: 'First name must be at least 2 characters',
    pattern: /^[a-zA-Z\s]+$/,
    patternMessage: 'First name can only contain letters',
  },
  lastName: {
    required: true,
    requiredMessage: 'Last name is required',
    minLength: 2,
    minLengthMessage: 'Last name must be at least 2 characters',
  },
  email: {
    required: true,
    requiredMessage: 'Email is required',
    pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    patternMessage: 'Please enter a valid email address',
  },
  phone: {
    required: true,
    requiredMessage: 'Phone number is required',
    pattern: /^(\+92|0)[0-9]{10}$/,
    patternMessage: 'Enter a valid Pakistani number (e.g. 03001234567)',
  },
  address: {
    required: true,
    requiredMessage: 'Street address is required',
    minLength: 10,
    minLengthMessage: 'Please enter a complete address',
  },
  city: {
    required: true,
    requiredMessage: 'City is required',
  },
  province: {
    required: true,
    requiredMessage: 'Please select a province',
  },
  postalCode: {
    required: true,
    requiredMessage: 'Postal code is required',
    pattern: /^[0-9]{5}$/,
    patternMessage: 'Enter a valid 5-digit postal code',
  },
  agreedToTerms: {
    required: true,
    requiredMessage: 'You must agree to the terms',
    custom: value =>
      !value ? 'You must agree to the terms and conditions' : null,
  },
};

const INITIAL_VALUES = {
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  address: '',
  city: '',
  province: '',
  postalCode: '',
  paymentMethod: 'cod',
  orderNotes: '',
  agreedToTerms: false,
};

const PROVINCES = [
  { value: 'sindh', label: 'Sindh' },
  { value: 'punjab', label: 'Punjab' },
  { value: 'kpk', label: 'Khyber Pakhtunkhwa' },
  { value: 'balochistan', label: 'Balochistan' },
  { value: 'islamabad', label: 'Islamabad Capital Territory' },
  { value: 'gilgit', label: 'Gilgit-Baltistan' },
  { value: 'ajk', label: 'Azad Jammu & Kashmir' },
];

function CheckoutPage() {
  const {
    cartItems,
    cartTotal,
    cartCount,
    clearCart,
    subtotal,
    getShipping,
    discountCode,
    discountAmount,
  } = useCart();
  const { showSuccess, showError } = useToast();
  const { user } = useAuth();
  const store = useStore();
  const [order, setOrder] = useState(null);

  useEffect(() => { track('checkout'); }, []);

  const {
    values,
    errors,
    touched,
    isSubmitting,
    handleChange,
    handleBlur,
    handleSubmit,
  } = useForm({ ...INITIAL_VALUES, email: user?.email || '' }, VALIDATION_RULES);

  const shipping = getShipping(values.paymentMethod);

  async function onSubmit(formValues) {
    try {
      const { paymentMethod, orderNotes, agreedToTerms: _agreed, ...shippingAddress } = formValues;
      const placed = await placeOrder({ cartItems, shippingAddress, paymentMethod, orderNotes, discountCode });
      setOrder(placed);
      clearCart();
      showSuccess('Order placed');
      window.scrollTo(0, 0);
    } catch (error) {
      showError(error.status === 401
        ? 'You were logged out. Log in again, or place the order as a guest.'
        : error.message || 'Could not place order');
    }
  }

  if (order) {
    return (
      <div className="wrap page">
        <div className="empty">
          <Logo variant="mark" />
          <h1>Order placed</h1>
          <p>Your order number is <strong>{order.orderId}</strong>. The total is {formatPrice(order.grandTotal)}.</p>
          <PaymentDetails method={order.paymentMethod} store={store} />
          {!order.userId && <p>Write down your order number. You need it to ask us about this order.</p>}
          <div className="empty__actions">
            {order.userId && <Link to="/orders" className="btn">See my orders</Link>}
            <Link to="/products" className={order.userId ? 'btn btn--line' : 'btn'}>Keep shopping</Link>
          </div>
        </div>
      </div>
    );
  }

  if (cartItems.length === 0) {
    return (
      <div className="wrap page">
        <div className="empty">
          <Logo variant="mark" />
          <h1>Nothing to check out</h1>
          <p>Your cart is empty. Add something first, then come back here.</p>
          <Link to="/products" className="btn">Shop everything</Link>
        </div>
      </div>
    );
  }

  const field = name => ({
    name,
    value: values[name],
    onChange: handleChange,
    onBlur: handleBlur,
    error: errors[name],
    touched: touched[name],
  });

  return (
    <>
      <style>{checkoutCSS}</style>
      {!user && <LoginSuggestion />}
      <div className="wrap page">
        <div className="page-head">
          <div>
            <h1>Checkout</h1>
            <p>{cartCount} {cartCount === 1 ? 'item' : 'items'}</p>
          </div>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="split" noValidate>
          <div className="co__steps">
            <section className="panel">
              <h2>Your details</h2>
              <div className="fields">
                <div className="field-row">
                  <FormField label="First name" {...field('firstName')} autoComplete="given-name" required />
                  <FormField label="Last name" {...field('lastName')} autoComplete="family-name" required />
                </div>
                <div className="field-row">
                  <FormField label="Phone" {...field('phone')} type="tel" placeholder="03001234567" hint="We call this number about your delivery" autoComplete="tel" required />
                  <FormField label="Email" {...field('email')} type="email" placeholder="you@example.com" autoComplete="email" required />
                </div>
              </div>
            </section>

            <section className="panel">
              <h2>Where to deliver</h2>
              <div className="fields">
                <FormField label="Street address" {...field('address')} placeholder="House, street and area" autoComplete="street-address" required />
                <div className="field-row">
                  <FormField label="City" {...field('city')} autoComplete="address-level2" required />
                  <FormField label="Postal code" {...field('postalCode')} placeholder="75400" autoComplete="postal-code" required />
                </div>
                <FormField label="Province" {...field('province')} type="select" options={PROVINCES} required />
                <FormField label="Note for the rider" {...field('orderNotes')} type="textarea" rows={3} />
              </div>
            </section>

            <section className="panel">
              <h2>How to pay</h2>
              <div className="co__pay" role="radiogroup" aria-label="How to pay">
                {Object.entries(PAYMENT_METHODS).map(([method, label]) => {
                  const payTo = getPayTo(method, store);
                  const fee = getShipping(method);
                  return (
                    <label key={method} className={`co__method ${values.paymentMethod === method ? 'is-on' : ''}`}>
                      <input type="radio" name="paymentMethod" value={method} checked={values.paymentMethod === method} onChange={handleChange} />
                      <span className="co__mark" />
                      <span className="co__label">{label} {payTo && <span className="co__payto">({payTo})</span>}</span>
                      <span className="hint">{fee === 0 ? 'Free delivery' : `Delivery ${formatPrice(fee)}`}</span>
                    </label>
                  );
                })}
              </div>
            </section>
          </div>

          <aside className="panel panel--sticky">
            <h2>Your order</h2>
            <ul className="co__items">
              {cartItems.map(item => (
                <li key={item.key}>
                  <span className="co__photo"><LazyImage src={getAssetUrl(item.image)} alt="" /></span>
                  <span className="co__name">
                    <strong>{item.name}</strong>
                    <span>Size {item.size}, {item.color && `${item.color}, `}quantity {item.quantity}</span>
                  </span>
                  <span>{formatPrice(item.price * item.quantity)}</span>
                </li>
              ))}
            </ul>

            <div className="rows">
              <div><span>Subtotal</span><span>{formatPrice(subtotal)}</span></div>
              {discountCode && <div><span>Code {discountCode}</span><span>−{formatPrice(discountAmount)}</span></div>}
              <div><span>Delivery</span><span>{shipping === 0 ? 'Free' : formatPrice(shipping)}</span></div>
              <div className="rows__total"><span>Total</span><span>{formatPrice(cartTotal + shipping)}</span></div>
            </div>

            <div className="co__agree">
              <FormField {...field('agreedToTerms')} type="checkbox" placeholder="I agree to the terms and conditions" required />
            </div>
            <button type="submit" disabled={isSubmitting} className="btn btn--block">
              {isSubmitting ? 'Placing order' : 'Place order'}
            </button>
          </aside>
        </form>
      </div>
    </>
  );
}

const checkoutCSS = `
  .co__steps { display: grid; gap: 20px; }
  .co__pay { display: grid; }
  .co__method { display: flex; align-items: center; gap: 14px; min-height: 56px; padding: 8px 0; border-bottom: 1px solid var(--grey-1); cursor: pointer; }
  .co__method:last-child { border-bottom: none; }
  .co__method input { position: absolute; opacity: 0; pointer-events: none; }
  .co__label { flex: 1; min-width: 0; line-height: 1.3; overflow-wrap: anywhere; }
  .co__payto { display: inline-block; max-width: 100%; }
  .co__method .hint { flex: none; }
  .co__method.is-on .co__label { font-weight: 700; }
  .co__mark { width: 22px; height: 22px; flex: none; border-radius: 50%; border: 2px solid var(--grey-2); transition: border-width var(--fast), border-color var(--fast); }
  .co__method.is-on .co__mark { border: 11px solid var(--red); }
  .co__method:has(:focus-visible) { outline: 2px solid var(--ink); outline-offset: 2px; }
  .co__items { display: grid; gap: 14px; max-height: 320px; overflow-y: auto; margin-bottom: 20px; padding-bottom: 20px; border-bottom: 1px solid var(--grey-1); }
  .co__items li { display: flex; align-items: center; gap: 12px; font-variant-numeric: tabular-nums; }
  .co__photo { position: relative; flex: none; width: 52px; height: 64px; overflow: hidden; border-radius: var(--cut-sm); }
  .co__photo img { width: 100%; height: 100%; object-fit: cover; }
  .co__name { flex: 1; min-width: 0; display: grid; line-height: 1.3; }
  .co__name strong { font-weight: 650; }
  .co__name span { font-size: var(--text-sm); color: var(--grey-3); }
  .co__agree { margin: 16px 0; }
`;

// Waits for the session check, so a logged-in customer never sees the guest popup
function CheckoutRoute() {
  const { isLoading } = useAuth();
  return isLoading ? <LogoLoader message="Checking your account..." /> : <CheckoutPage />;
}

export default CheckoutRoute;
