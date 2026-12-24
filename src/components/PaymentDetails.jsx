// src/components/PaymentDetails.jsx
// Where to send the money, for orders not paid in cash

import { BRAND } from '../config/brand';

function PaymentDetails({ method, store }) {
  if (method === 'cod') return null;
  return (
    <>
      <style>{payCSS}</style>
      <div className="pay">
        {method === 'bank' ? (
          <p>Transfer the total to:<br /><strong>{store.bankName}</strong><br />{store.bankAccountTitle}<br /><strong>{store.bankAccountNumber}</strong></p>
        ) : (
          <p>Send the total to EasyPaisa <strong>{store.easypaisaNumber}</strong>.</p>
        )}
        <p>Then send your receipt and order number to <strong>{store.supportPhone || BRAND.phone}</strong>.</p>
      </div>
    </>
  );
}

const payCSS = `
  .pay { display: grid; gap: 10px; margin-bottom: 16px; padding: 14px 18px; background: var(--white); border: 1px solid var(--grey-1); border-bottom: var(--baseline) solid var(--ink); }
  .pay p, .empty .pay p { margin: 0; color: var(--ink); }
`;

export default PaymentDetails;
