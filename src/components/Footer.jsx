// src/components/Footer.jsx

import { Link } from 'react-router-dom';
import Logo from './Logo';
import { BRAND } from '../config/brand';

const LINKS = [
  { label: 'Shop', to: '/products' },
  { label: 'About', to: '/about' },
  { label: 'Help', to: '/faq' },
  { label: 'Wishlist', to: '/wishlist' },
  { label: 'Cart', to: '/cart' },
];

const DEVELOPER_LINKS = [
  { label: 'Instagram', href: 'https://www.instagram.com/_1hmed_' },
  { label: 'GitHub', href: 'https://github.com/ahmedsaalman' },
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/ahmed-salman-891716295/' },
];

function Footer() {
  return (
    <>
      <style>{footerCSS}</style>
      <footer className="ftr">
        <div className="wrap ftr__main">
          <Link to="/" className="ftr__logo" aria-label="Libas Studio, home">
            <Logo variant="full" circles />
          </Link>

          <nav aria-label="Footer">
            <ul className="ftr__links">
              {LINKS.map(l => (
                <li key={l.to}><Link to={l.to}>{l.label}</Link></li>
              ))}
            </ul>
          </nav>

          <div className="ftr__contact">
            <p>Questions about a size or an order?</p>
            <a className="ftr__phone" href={BRAND.whatsapp} target="_blank" rel="noopener noreferrer">
              {BRAND.phone}
            </a>
            <p>WhatsApp or call. {BRAND.city}.</p>
          </div>
        </div>

        <div className="wrap ftr__end">
          <p>© {new Date().getFullYear()} {BRAND.name}</p>
          <p className="ftr__credit">
            Website by Ahmed Salman
            {DEVELOPER_LINKS.map(l => (
              <a key={l.label} href={l.href} target="_blank" rel="noopener noreferrer">{l.label}</a>
            ))}
          </p>
        </div>
      </footer>
    </>
  );
}

const footerCSS = `
  .ftr { background: var(--ink); color: var(--white); }
  .ftr :focus-visible { outline-color: var(--white); }
  .ftr__main { display: grid; gap: 40px; padding-top: clamp(48px, 7vw, 88px); padding-bottom: clamp(40px, 6vw, 72px); }
  .ftr__logo { width: clamp(150px, 18vw, 210px); color: var(--white); }
  .ftr__links { display: grid; grid-template-columns: repeat(2, max-content); gap: 0 40px; }
  .ftr__links a { display: flex; align-items: center; min-height: 44px; font-size: var(--text-lg); font-weight: 600; text-decoration: none; }
  .ftr__links a:hover { text-decoration: underline; text-decoration-color: var(--red); text-decoration-thickness: 3px; text-underline-offset: 6px; }
  .ftr__contact p { color: #b9b9bf; }
  .ftr__phone { display: inline-block; padding: 6px 0; font-family: var(--font-display); font-size: var(--text-3xl); font-weight: 750; line-height: 1.1; text-decoration: none; white-space: nowrap; }
  .ftr__phone:hover { text-decoration: underline; text-decoration-color: var(--red); text-decoration-thickness: 4px; text-underline-offset: 8px; }
  .ftr__end { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 8px 32px; padding-top: 20px; padding-bottom: 28px; font-size: var(--text-sm); color: #b9b9bf; position: relative; }
  .ftr__end::before { content: ''; position: absolute; top: 0; left: var(--gutter); right: var(--gutter); height: 1px; background: var(--grey-4); }
  .ftr__credit { display: flex; flex-wrap: wrap; gap: 4px 16px; }
  .ftr__credit a:hover { color: var(--white); }

  @media (min-width: 860px) {
    .ftr__main { grid-template-columns: 1fr auto auto; gap: clamp(48px, 8vw, 120px); align-items: end; }
  }
`;

export default Footer;
