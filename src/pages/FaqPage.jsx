// src/pages/FaqPage.jsx

import { Accordion } from '../components/Accordion';
import { formatPrice } from '../components/PriceDisplay';
import { useStore } from '../services/storeService';
import { BRAND } from '../config/brand';

const getFaqs = store => [
  {
    id: 'delivery',
    question: 'How much is delivery, and how long does it take?',
    answer: `Delivery is ${formatPrice(store.shippingFee)}. It is free from ${formatPrice(store.freeShippingThreshold)} when you pay in advance by bank transfer, EasyPaisa or JazzCash. Cash on delivery always costs ${formatPrice(store.shippingFee)}. We deliver within Pakistan in 3 to 5 working days.`,
  },
  {
    id: 'pay',
    question: 'How can I pay?',
    answer: 'Cash on delivery, bank transfer, EasyPaisa or JazzCash. You choose at checkout.',
  },
  {
    id: 'account',
    question: 'Do I need an account to order?',
    answer: 'No. With an account you can follow your orders here and use discount codes, but you can also order as a guest.',
  },
  {
    id: 'returns',
    question: 'Can I return or exchange something?',
    answer: `Yes, within 14 days, as long as it is unworn, unwashed and still has its tags. Message us on WhatsApp at ${BRAND.phone} to start.`,
  },
  {
    id: 'fabric',
    question: 'What are the clothes made of?',
    answer: `It depends on the product. Tell us which one on WhatsApp at ${BRAND.phone} and we will check the fabric for you.`,
  },
  {
    id: 'care',
    question: 'How do I wash my clothes?',
    answer: 'Follow the care label inside each piece. If you are not sure, message us before you wash it.',
  },
  {
    id: 'tailoring',
    question: 'Do you make clothes to measure?',
    answer: `Not at the moment. If you are between sizes, send your measurements to ${BRAND.phone} on WhatsApp and we will suggest one.`,
  },
  {
    id: 'track',
    question: 'Where is my order?',
    answer: `If you were logged in when you ordered, open My orders to see where it is. If not, message ${BRAND.phone} on WhatsApp with your order number.`,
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
