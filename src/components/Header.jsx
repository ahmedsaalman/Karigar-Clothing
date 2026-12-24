// src/components/Header.jsx

import { useState, useEffect } from 'react';
import { NavLink, Link, useNavigate, useLocation } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useWishlistContext } from '../context/WishlistContext';
import { useAuth } from '../context/AuthContext';
import SearchFocusButton from './SearchFocusButton';
import Logo from './Logo';
import Icon from './Icon';

const NAV_LINKS = [
  { label: 'Home', to: '/' },
  { label: 'Shop', to: '/products' },
  { label: 'About', to: '/about' },
  { label: 'Help', to: '/faq' },
];

function Header() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const { cartCount } = useCart();
  const { wishlistCount } = useWishlistContext();
  const { isAuthenticated, logout, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    setIsMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!isMenuOpen) return;
    const onKey = e => e.key === 'Escape' && setIsMenuOpen(false);
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [isMenuOpen]);

  async function handleLogout() {
    await logout();
    setIsMenuOpen(false);
    navigate('/');
  }

  const isAdmin = isAuthenticated && user?.role === 'admin';
  const linkClass = base => ({ isActive }) => `${base} dotted${isActive ? ' is-on' : ''}`;

  return (
    <>
      <style>{headerCSS}</style>
      <header className="hdr">
        <div className="wrap hdr__row">
          <Link to="/" className="hdr__brand" aria-label="Libas Studio, home">
            <Logo variant="mark" className="hdr__mark" />
            <Logo variant="wordmark" className="hdr__word" />
          </Link>

          <nav className="hdr__nav" aria-label="Main">
            {NAV_LINKS.map(link => (
              <NavLink key={link.to} to={link.to} end={link.to === '/'} className={linkClass('hdr__link')}>
                {link.label}
              </NavLink>
            ))}
            {isAuthenticated && <NavLink to="/orders" className={linkClass('hdr__link')}>My orders</NavLink>}
            {isAdmin && <NavLink to="/admin" className={linkClass('hdr__link')}>Admin</NavLink>}
          </nav>

          <div className="hdr__tools">
            {isAuthenticated ? (
              <button className="hdr__link hdr__account" onClick={handleLogout}>Log out</button>
            ) : (
              <NavLink to="/login" className={linkClass('hdr__link hdr__account')}>Log in</NavLink>
            )}
            <SearchFocusButton />
            <Link to="/wishlist" className="icon-btn hdr__wish" aria-label={`Wishlist, ${wishlistCount} saved`}>
              <Icon name="heart" />
              {wishlistCount > 0 && <span className="count">{wishlistCount}</span>}
            </Link>
            <Link to="/cart" className="icon-btn" aria-label={`Cart, ${cartCount} items`}>
              <Icon name="cart" />
              {cartCount > 0 && <span className="count">{cartCount}</span>}
            </Link>
            <button
              className="icon-btn hdr__burger"
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              aria-label={isMenuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={isMenuOpen}
              aria-controls="mobile-menu"
            >
              <Icon name={isMenuOpen ? 'close' : 'menu'} />
            </button>
          </div>
        </div>

        {isMenuOpen && (
          <nav className="hdr__sheet" id="mobile-menu" aria-label="Main">
            <div className="wrap">
              {NAV_LINKS.map(link => (
                <NavLink key={link.to} to={link.to} end={link.to === '/'} className={({ isActive }) => `hdr__big${isActive ? ' is-on' : ''}`}>
                  {link.label}
                </NavLink>
              ))}
              {isAuthenticated && <NavLink to="/orders" className={({ isActive }) => `hdr__big${isActive ? ' is-on' : ''}`}>My orders</NavLink>}
              {isAdmin && <NavLink to="/admin" className={({ isActive }) => `hdr__big${isActive ? ' is-on' : ''}`}>Admin</NavLink>}
              <div className="hdr__minor">
                <Link to="/wishlist" className="link">Wishlist{wishlistCount > 0 && ` (${wishlistCount})`}</Link>
                {isAuthenticated
                  ? <button className="link" onClick={handleLogout}>Log out</button>
                  : <Link to="/login" className="link">Log in</Link>}
              </div>
            </div>
          </nav>
        )}
      </header>
    </>
  );
}

const headerCSS = `
  .hdr { position: sticky; top: 0; z-index: 100; background: var(--white); border-bottom: 1px solid var(--grey-1); }
  .hdr__row { height: var(--header-h); display: flex; align-items: center; justify-content: space-between; gap: 24px; }

  .hdr__brand { display: flex; align-items: center; gap: 13px; color: var(--ink); flex: none; min-height: 48px; }
  .hdr__mark { height: 44px; width: auto; overflow: visible; }
  .hdr__word { height: 12px; width: auto; }
  .hdr__brand .logo__dot { transform-box: fill-box; transform-origin: center; }
  .hdr__brand:hover .logo__dot { animation: hop 520ms var(--ease); }

  .hdr__nav { display: flex; gap: 6px; margin-right: auto; margin-left: 12px; }
  .hdr__link { display: inline-flex; align-items: center; min-height: 48px; padding: 0 13px; font-weight: 600; text-decoration: none; color: var(--ink); white-space: nowrap; transition: color var(--fast); }
  .hdr__link:hover { color: var(--red); }
  .hdr__tools { display: flex; align-items: center; gap: 2px; margin-right: -10px; }
  .hdr__burger { display: none; }

  .hdr__sheet { position: absolute; top: 100%; left: 0; right: 0; height: calc(100dvh - var(--header-h)); overflow-y: auto; background: var(--white); padding: 20px 0 40px; animation: fade 160ms both; }
  .hdr__big { display: flex; align-items: center; gap: 14px; padding: 10px 0; font-family: var(--font-display); font-size: 2.6rem; font-weight: 750; line-height: 1.15; text-decoration: none; }
  .hdr__big.is-on::after { content: ''; width: 14px; height: 14px; border-radius: 50%; background: var(--red); }
  .hdr__minor { display: flex; gap: 28px; margin-top: 24px; padding-top: 16px; border-top: var(--baseline) solid var(--ink); }

  @media (max-width: 820px) {
    .hdr__nav, .hdr__account, .hdr__wish { display: none; }
    .hdr__burger { display: grid; }
    .hdr__mark { height: 40px; }
    .hdr__word { height: 11px; }
  }
  @media (max-width: 400px) {
    .hdr__row { gap: 8px; }
    .hdr__brand { gap: 10px; }
    .hdr__mark { height: 36px; }
    .hdr__word { height: 8.5px; }
  }
`;

export default Header;
