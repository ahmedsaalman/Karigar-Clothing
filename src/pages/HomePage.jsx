// src/pages/HomePage.jsx

import { useCallback } from 'react';
import { Link } from 'react-router-dom';
import Welcome from '../components/Welcome';
import ProductGrid from '../components/ProductGrid';
import LogoLoader from '../components/LogoLoader';
import useCatalogueLoader from '../hooks/useCatalogueLoader';
import ErrorMessage from '../components/ErrorMessage';
import Logo from '../components/Logo';
import useFetch from '../hooks/useFetch';
import { getProducts, getSeenProducts } from '../services/productService';
import { formatPrice } from '../components/PriceDisplay';
import { useStore } from '../services/storeService';
import { BRAND } from '../config/brand';

const CATEGORIES = [
  { label: 'Bottoms', cat: 'bottoms', desc: 'Cargos, track pants and shorts', height: 80, img: '/catalogue/sand-cargo-trousers-3.jpg' },
  { label: 'Shirts', cat: 'shirts', desc: 'T-shirts, polos and training tops', height: 64, img: '/catalogue/contrast-stitch-t-shirt-3.jpg' },
  { label: 'Jackets', cat: 'jackets', desc: 'Varsity, denim and track jackets', height: 100, img: '/catalogue/red-track-jacket-3.jpg' },
];

const onlyFeatured = products => products.filter(p => p.featured);

function HomePage() {
  const store = useStore();
  const fetchFeatured = useCallback(
    () => getProducts().then(onlyFeatured),
    []
  );
  const seen = getSeenProducts();
  const { data: featured, isLoading, error, refetch } = useFetch(fetchFeatured, [], seen && onlyFeatured(seen));
  const loader = useCatalogueLoader(isLoading);

  return (
    <>
      <style>{homeCSS}</style>

      <Welcome />

      <section className="wrap terms">
        <p>
          Pay in advance and delivery is free from <strong>{formatPrice(store.freeShippingThreshold)}</strong>, or pay <strong>cash at your door</strong>.
          Wrong size? Exchange it within <strong>14 days</strong>.
        </p>
      </section>

      <section className="wrap home-featured">
        <div className="page-head">
          <h2>Featured</h2>
          <Link to="/products" className="link">See everything</Link>
        </div>
        {loader && <LogoLoader {...loader} message="Loading products..." />}
        {!loader && error && <ErrorMessage message={error} onRetry={refetch} />}
        {!loader && !error && featured && <ProductGrid products={featured.slice(0, 8)} />}
      </section>

      <section className="cats">
        <div className="wrap">
          <div className="page-head"><h2>Shop by type</h2></div>
          <div className="cats__row">
            {CATEGORIES.map(({ label, cat, desc, height, img }) => (
              <Link key={cat} to={`/products?category=${cat}`} className="cat">
                <span className="cat__stage">
                  <img src={img} alt="" loading="lazy" style={{ height: `${height}%` }} />
                </span>
                <span className="cat__label dotted">{label}</span>
                <span className="cat__desc">{desc}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="wrap ask">
        <div className="ask__panel">
          <Logo variant="mark" className="ask__mark" />
          <h2>Not sure about your size?</h2>
          <p>Send us your height, chest and waist measurements on WhatsApp and we'll tell you which size to order.</p>
          <a href={BRAND.whatsapp} target="_blank" rel="noopener noreferrer" className="btn btn--white">
            Message {BRAND.phone}
          </a>
        </div>
      </section>
    </>
  );
}

const homeCSS = `
  .terms { padding-top: clamp(44px, 6vw, 80px); }
  .terms p { max-width: 24em; font-family: var(--font-display); font-size: clamp(1.6rem, 3.3vw, 2.5rem); font-weight: 600; line-height: 1.18; color: var(--grey-3); }
  .terms strong { font-weight: 750; color: var(--ink); }

  .home-featured { padding-top: var(--section); padding-bottom: var(--section); }

  .cats { background: var(--white); padding: var(--section) 0; }
  .cats__row { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 0; }
  .cat { display: flex; flex-direction: column; text-decoration: none; }
  .cat__stage { display: flex; align-items: flex-end; height: clamp(230px, 48vw, 560px); padding-right: clamp(8px, 2vw, 24px); border-bottom: clamp(5px, 0.7vw, 9px) solid var(--ink); }
  .cat:last-child .cat__stage { padding-right: 0; }
  .cat__stage img { width: 100%; object-fit: cover; object-position: 50% 30%; border-radius: clamp(48px, 9vw, 116px) 0 0 0; transition: height var(--slow) var(--ease); }
  .cat__label { align-self: flex-start; margin-top: 12px; padding-bottom: 14px; font-family: var(--font-display); font-size: clamp(1.4rem, 3.4vw, 2.4rem); font-weight: 750; line-height: 1.1; }
  .cat__label::after { width: 10px; height: 10px; margin-left: -5px; bottom: 0; }
  .cat:hover .cat__label::after, .cat:focus-visible .cat__label::after { transform: scale(1); }
  .cat__desc { padding-right: 12px; font-size: var(--text-sm); line-height: 1.35; color: var(--grey-3); }

  .ask { padding-top: var(--section); padding-bottom: var(--section); }
  .ask__panel { position: relative; overflow: hidden; background: var(--red); color: var(--white); border-radius: var(--cut-xl); padding: clamp(64px, 9vw, 112px) clamp(24px, 7vw, 96px) clamp(40px, 6vw, 80px); }
  .ask__panel h2 { position: relative; max-width: 11em; font-size: var(--text-3xl); }
  .ask__panel p { position: relative; max-width: 40ch; margin: 16px 0 28px; font-size: var(--text-lg); line-height: 1.45; }
  .ask__mark { position: absolute; right: -3%; bottom: -34%; width: min(56%, 620px); color: var(--red-deep); }
  .ask__mark .logo__dot { fill: var(--white); }
  .ask .btn { font-variant-numeric: tabular-nums; }
  .ask__panel :focus-visible { outline-color: var(--white); }
  @media (max-width: 760px) { .ask__mark { display: none; } }
`;

export default HomePage;
