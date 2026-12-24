// src/components/PaymentDetails.jsx
// Where to send the money, for orders not paid in cash

import { BRAND } from '../config/brand';
import { PAYMENT_METHODS, getPayTo } from '../config/payment';

function PaymentDetails({ method, store }) {
  if (method === 'cod') return null;
  const phone = store.supportPhone || BRAND.phone;

  // No bank account in Settings yet, so there is nothing to transfer to
  if (method === 'bank' && !store.bankAccountNumber) {
    return (
      <>
        <style>{payCSS}</style>
        <div className="pay">
          <p>Message <strong>{phone}</strong> with your order number to get the bank account details.</p>
        </div>
      </>
    );
  }

  return (
    <>
      <style>{payCSS}</style>
      <div className="pay">
        {method === 'bank' ? (
          <p>Transfer the total to:<br /><strong>{store.bankName}</strong><br />{store.bankAccountTitle}<br /><strong>{store.bankAccountNumber}</strong></p>
        ) : (
          <p>Send the total to {PAYMENT_METHODS[method]} <strong>{getPayTo(method, store)}</strong>.</p>
        )}
        <p>Then send your receipt and order number to <strong>{phone}</strong>.</p>
      </div>
    </>
  );
}

const payCSS = `
  .pay { display: grid; gap: 10px; margin-bottom: 16px; padding: 14px 18px; background: var(--white); border: 1px solid var(--grey-1); border-bottom: var(--baseline) solid var(--ink); }
  .pay p, .empty .pay p { margin: 0; color: var(--ink); }
`;

export default PaymentDetails;
