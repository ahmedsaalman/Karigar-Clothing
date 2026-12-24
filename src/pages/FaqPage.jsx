// src/pages/FaqPage.jsx

import { Accordion } from '../components/Accordion';
import { formatPrice } from '../components/PriceDisplay';
import { useStore } from '../services/storeService';
import { BRAND } from '../config/brand';

const getFaqs = store => [
  {
    id: 'delivery',
    question: 'How much is delivery, and how long does it take?',
    answer: `Delivery is ${formatPrice(store.shippingFee)}, and free when your order is over ${formatPrice(store.freeShippingThreshold)}. We deliver within Pakistan in 3 to 5 working days.`,
  },
  {
    id: 'pay',
    question: 'How can I pay?',
    answer: 'Cash on delivery, bank transfer or EasyPaisa. You choose at checkout.',
  },
  {
    id: 'returns',
    question: 'Can I return or exchange a shirt?',
    answer: `Yes, within 14 days, as long as it is unworn, unwashed and still has its tags. Message us on WhatsApp at ${BRAND.phone} to start.`,
  },
  {
    id: 'fabric',
    question: 'What are the shirts made of?',
    answer: 'It depends on the shirt. The description on each product page tells you the fabric.',
  },
  {
    id: 'care',
    question: 'How do I wash my shirt?',
    answer: 'Machine wash cold on a gentle cycle with similar colours, and skip the bleach. Hang it to dry or tumble dry on low. Iron on medium while it is slightly damp.',
  },
  {
    id: 'tailoring',
    question: 'Do you make shirts to measure?',
    answer: `Not at the moment. If you are between sizes, send your measurements to ${BRAND.phone} on WhatsApp and we will suggest one.`,
  },
  {
    id: 'track',
    question: 'Where is my order?',
    answer: `Sign in and open My orders to see where it is. You can also message ${BRAND.phone} on WhatsApp with your order number.`,
  },
];

function FaqPage() {
  const store = useStore();
  return (
    <>
      <style>{faqCSS}</style>
      <div className="wrap page faq">
        <div className="faq__side">
          <h1>Help</h1>
          <p>Can't find it here? Ask a person.</p>
          <a href={BRAND.whatsapp} target="_blank" rel="noopener noreferrer" className="btn">WhatsApp {BRAND.phone}</a>
        </div>
        <Accordion items={getFaqs(store)} />
      </div>
    </>
  );
}

const faqCSS = `
  .faq { display: grid; gap: 40px; align-content: start; }
  .faq h1 { font-size: var(--text-hero); line-height: 0.92; }
  .faq__side p { margin: 14px 0 22px; color: var(--grey-3); }
  @media (min-width: 900px) {
    .faq { grid-template-columns: 320px minmax(0, 1fr); gap: clamp(48px, 8vw, 120px); }
    .faq__side { position: sticky; top: calc(var(--header-h) + 48px); align-self: start; }
  }
`;

export default FaqPage;
