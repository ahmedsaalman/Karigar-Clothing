// src/components/Header.jsx

import { useState, useEffect, useRef } from 'react';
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
  const [isCircling, setIsCircling] = useState(false);
  const isOverMark = useRef(false);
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

  // Mouse only: a tap has no "leave", so on a phone the dot would never stop.
  function handleMarkEnter(e) {
    if (e.pointerType !== 'mouse') return;
    isOverMark.current = true;
    setIsCircling(true);
  }

  // After the pointer leaves, the dot finishes its lap instead of jumping home.
  function handleLapEnd() {
    if (!isOverMark.current) setIsCircling(false);
  }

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
            {/* Only لباس sets the dot off, not the wordmark beside it */}
            <span
              className={`hdr__orbit${isCircling ? ' is-circling' : ''}`}
              onPointerEnter={handleMarkEnter}
              onPointerLeave={() => { isOverMark.current = false; }}
              onAnimationIteration={handleLapEnd}
            >
              <Logo variant="mark" className="hdr__mark" />
            </span>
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

// "lap" takes the dot once around the mark and back to its place, in the logo's own units.
// It follows the outline of the letters, not a circle like the loader: a circle would hit
// the wordmark and the top of the header. The uneven steps slow it down as it lands.
const headerCSS = `
  @keyframes lap {
    0% { transform: rotate(0deg) translate(0px, 0px); }
    5.7% { transform: rotate(15deg) translate(6px, 7px); }
    10.2% { transform: rotate(30deg) translate(7px, 10px); }
    14.7% { transform: rotate(45deg) translate(34px, 46px); }
    19.7% { transform: rotate(60deg) translate(83px, 111px); }
    24.6% { transform: rotate(75deg) translate(125px, 168px); }
    29.1% { transform: rotate(90deg) translate(135px, 181px); }
    33.3% { transform: rotate(105deg) translate(120px, 161px); }
    37.3% { transform: rotate(120deg) translate(85px, 113px); }
    41.0% { transform: rotate(135deg) translate(43px, 58px); }
    43.8% { transform: rotate(150deg) translate(31px, 41px); }
    46.6% { transform: rotate(165deg) translate(30px, 40px); }
    49.3% { transform: rotate(180deg) translate(30px, 40px); }
    52.0% { transform: rotate(195deg) translate(30px, 40px); }
    54.7% { transform: rotate(210deg) translate(30px, 40px); }
    57.4% { transform: rotate(225deg) translate(32px, 43px); }
    60.6% { transform: rotate(240deg) translate(58px, 78px); }
    64.7% { transform: rotate(255deg) translate(113px, 151px); }
    68.8% { transform: rotate(270deg) translate(130px, 174px); }
    73.1% { transform: rotate(285deg) translate(81px, 108px); }
    77.3% { transform: rotate(300deg) translate(61px, 82px); }
    81.5% { transform: rotate(315deg) translate(62px, 83px); }
    86.2% { transform: rotate(330deg) translate(81px, 108px); }
    91.5% { transform: rotate(345deg) translate(67px, 89px); }
    100% { transform: rotate(360deg) translate(0px, 0px); }
  }

  .hdr { position: sticky; top: 0; z-index: 100; background: var(--white); border-bottom: 1px solid var(--grey-1); }
  .hdr__row { height: var(--header-h); display: flex; align-items: center; justify-content: space-between; gap: 24px; }

  .hdr__brand { display: flex; align-items: center; gap: 13px; color: var(--ink); flex: none; min-height: 48px; }
  .hdr__mark { height: 44px; width: auto; overflow: visible; }
  .hdr__word { height: 12px; width: auto; }
  .hdr__orbit { display: flex; }
  .hdr__orbit .logo__dot { transform-origin: 453px 449px; pointer-events: none; } /* the moving dot must not count as hovering */
  .hdr__orbit.is-circling .logo__dot { animation: lap 1600ms linear infinite; }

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
