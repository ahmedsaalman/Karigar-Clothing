// src/components/Welcome.jsx
// Hero: what we sell, and our own photos standing as the letters of the logo

import { Link } from 'react-router-dom';
import HeroStems from './HeroStems';
import { BRAND } from '../config/brand';

function Welcome() {
  return (
    <>
      <style>{heroCSS}</style>
      <section className="hero">
        <div className="wrap hero__grid">
          <div className="hero__text">
            <h1>Clothes to move in.</h1>
            <p>Trousers, sports shirts and jackets for men. Pay cash when your order arrives.</p>
            <div className="hero__actions">
              <Link to="/products" className="btn">Shop everything</Link>
              <a href={BRAND.whatsapp} target="_blank" rel="noopener noreferrer" className="btn btn--line">Ask on WhatsApp</a>
            </div>
          </div>

          <HeroStems />
        </div>
      </section>
    </>
  );
}

const heroCSS = `
  .hero { background: var(--white); overflow: hidden; }
  .hero__grid { display: grid; gap: 40px; padding-top: clamp(36px, 5vw, 64px); padding-bottom: clamp(84px, 9vw, 124px); }
  .hero h1 { font-size: var(--text-hero); font-weight: 800; line-height: 0.92; letter-spacing: -0.025em; }
  .hero__text p { max-width: 38ch; margin: 22px 0 28px; font-size: var(--text-lg); line-height: 1.45; color: var(--grey-3); }
  .hero__actions { display: flex; flex-wrap: wrap; gap: 12px; }

  @media (min-width: 900px) {
    .hero__grid { grid-template-columns: minmax(0, 0.86fr) minmax(0, 1fr); gap: clamp(32px, 5vw, 72px); align-items: end; }
    .hero__text { padding-bottom: 8px; }
  }
  @media (max-width: 480px) { .hero__actions .btn { width: 100%; } }
`;

export default Welcome;
