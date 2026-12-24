// src/components/Welcome.jsx
// Hero. The five photos are the letter stems of the logo: two teeth of س,
// the ا, the ب with its dot, and the ل, all standing on one baseline.

import { Link } from 'react-router-dom';
import whiteStripe from '../assets/home/model-white-stripe.jpg';
import greenZip from '../assets/home/model-green-zip.jpg';
import blackStripe from '../assets/home/model-black-stripe.jpg';
import seaGreen from '../assets/home/model-sea-green.jpg';
import brownStripe from '../assets/home/model-brown-stripe.jpg';
import { BRAND } from '../config/brand';

// Our own models only, never stock photos
const STEMS = [
  { src: whiteStripe, height: 44, position: '32% 0%' },
  { src: greenZip, height: 44, position: '29% 0%' },
  { src: blackStripe, height: 82, position: '53% 50%' },
  { src: seaGreen, height: 44, position: '37% 0%', dot: true },
  { src: brownStripe, height: 100, position: '46% 50%' },
];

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

          <div className="stems" aria-hidden="true">
            {STEMS.map((stem, i) => (
              <div key={stem.src} className="stem" style={{ height: `${stem.height}%`, '--i': i }}>
                <img src={stem.src} alt="" style={{ objectPosition: stem.position }} fetchPriority={i === 4 ? 'high' : undefined} />
                {stem.dot && <span className="stem__dot" />}
              </div>
            ))}
          </div>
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

  .stems { --gap: clamp(6px, 0.8vw, 10px); display: flex; align-items: flex-end; gap: var(--gap); height: clamp(300px, 46vw, 580px); border-bottom: clamp(8px, 1vw, 13px) solid var(--ink); }
  .stem { position: relative; flex: 1 1 0; min-width: 0; transition: flex-grow 600ms var(--ease); }
  .stem img { width: 100%; height: 100%; object-fit: cover; border-radius: clamp(56px, 9vw, 116px) 0 0 0; animation: stand 720ms calc(var(--i) * 80ms) var(--ease) both; }
  .stem__dot { position: absolute; top: calc(100% + clamp(8px, 1vw, 13px) + 12px); left: 50%; width: clamp(38px, 5vw, 62px); aspect-ratio: 1; margin-left: calc(clamp(38px, 5vw, 62px) / -2); border-radius: 50%; background: var(--red); animation: drop 460ms 820ms var(--ease) both; }
  @media (hover: hover) { .stem:hover { flex-grow: 1.7; } }

  @media (min-width: 900px) {
    .hero__grid { grid-template-columns: minmax(0, 0.86fr) minmax(0, 1fr); gap: clamp(32px, 5vw, 72px); align-items: end; }
    .hero__text { padding-bottom: 8px; }
  }
  @media (max-width: 480px) { .hero__actions .btn { width: 100%; } }
`;

export default Welcome;
