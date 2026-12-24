// src/pages/AboutPage.jsx

import { Link } from 'react-router-dom';
import Logo from '../components/Logo';
import { BRAND } from '../config/brand';
import greyKnit from '../assets/home/knit-collar.jpg';

function AboutPage() {
  return (
    <>
      <style>{aboutCSS}</style>

      <section className="wrap abt__top">
        <h1>Libas is the Urdu word for clothing.</h1>
        <Logo variant="mark" className="abt__mark" />
      </section>

      <section className="abt__dot">
        <div className="wrap abt__dot-grid">
          <div className="abt__photo"><img src={greyKnit} alt="Close-up of a grey knitted polo collar and button" loading="lazy" /></div>
          <div className="abt__copy">
            <h2>Why the dot is red</h2>
            <p>
              Written in Urdu, our name has a single dot under one letter, the ب. Take the dot away
              and the word can't be read. It is the smallest part, and the rest depends on it.
            </p>
            <p>
              Clothes are like that. A collar that sits flat, a button that stays on, a sleeve that ends
              where it should. You only notice them when they're wrong.
            </p>
          </div>
        </div>
      </section>

      <section className="wrap abt__buy">
        <h2>Buying from {BRAND.name}</h2>
        <dl>
          <div><dt>See the price first</dt><dd>Every product shows its price, its sizes and how many are left before you order.</dd></div>
          <div><dt>Pay at your door</dt><dd>Choose cash on delivery and pay when the parcel is in your hands.</dd></div>
          <div><dt>Swap the size</dt><dd>If it doesn't fit, exchange it within 14 days with the tags still on.</dd></div>
          <div><dt>Talk to us</dt><dd>Message <a className="link link--inline" href={BRAND.whatsapp} target="_blank" rel="noopener noreferrer">{BRAND.phone}</a> on WhatsApp before or after you buy.</dd></div>
        </dl>
        <Link to="/products" className="btn">Shop everything</Link>
      </section>
    </>
  );
}

const aboutCSS = `
  .abt__top { display: grid; gap: 40px; padding-top: clamp(40px, 7vw, 96px); padding-bottom: clamp(48px, 7vw, 96px); }
  .abt__top h1 { max-width: 9em; font-size: var(--text-hero); font-weight: 800; line-height: 0.95; letter-spacing: -0.02em; }
  .abt__mark { width: min(62vw, 420px); }

  .abt__dot { background: var(--white); }
  .abt__dot-grid { display: grid; gap: 36px; padding-top: var(--section); padding-bottom: var(--section); }
  .abt__photo { border-bottom: 9px solid var(--ink); }
  .abt__photo img { width: 100%; aspect-ratio: 4 / 5; object-fit: cover; border-radius: var(--cut-xl); }
  .abt__copy h2, .abt__buy h2 { font-size: var(--text-3xl); margin-bottom: 20px; }
  .abt__copy p { max-width: 46ch; font-size: var(--text-lg); line-height: 1.5; color: var(--grey-3); }
  .abt__copy p + p { margin-top: 18px; }

  .abt__buy { padding-top: var(--section); padding-bottom: var(--section); }
  .abt__buy dl { border-top: var(--baseline) solid var(--ink); margin-bottom: 32px; }
  .abt__buy dl > div { display: grid; gap: 4px; padding: 20px 0; border-bottom: 1px solid var(--grey-1); }
  .abt__buy dt { font-family: var(--font-display); font-size: var(--text-xl); font-weight: 700; line-height: 1.2; }
  .abt__buy dd { max-width: 56ch; color: var(--grey-3); }

  @media (min-width: 900px) {
    .abt__top { grid-template-columns: 1fr auto; align-items: end; }
    .abt__mark { width: min(34vw, 420px); }
    .abt__dot-grid { grid-template-columns: minmax(0, 0.8fr) minmax(0, 1fr); gap: clamp(48px, 8vw, 120px); align-items: end; }
    .abt__buy dl > div { grid-template-columns: 1fr 1.4fr; gap: 32px; }
  }
`;

export default AboutPage;
