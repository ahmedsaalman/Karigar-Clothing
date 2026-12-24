import { Suspense, useEffect, useState } from 'react';
import { Link, Navigate, NavLink, Outlet, useLocation } from 'react-router-dom';
import ErrorBoundary from '../components/ErrorBoundary';
import Logo from '../components/Logo';
import LogoLoader from '../components/LogoLoader';
import { useAuth } from '../context/AuthContext';
import './admin.css';

const LINKS = [
  ['/admin', 'Overview', 'M3 11l9-8 9 8M5 9.5V21h5v-6h4v6h5V9.5'],
  ['/admin/orders', 'Orders', 'M6 2h12l2 5v14H4V7zM4 7h16M9 11a3 3 0 0 0 6 0'],
  ['/admin/products', 'Products', 'M8 3L3 6l2 5 2-1v11h10V10l2 1 2-5-5-3a4 4 0 0 1-8 0z'],
  ['/admin/categories', 'Categories', 'M3 12V3h9l9 9-9 9zM7.5 7.5h.01'],
  ['/admin/customers', 'Customers', 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8'],
  ['/admin/analytics', 'Analytics', 'M4 20V10M10 20V4M16 20v-7M21 20H3'],
  ['/admin/discounts', 'Discounts', 'M19 5L5 19M7 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4M17 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4'],
  ['/admin/settings', 'Settings', 'M4 7h10M18 7h2M4 17h2M10 17h10M16 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4M8 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4'],
];

export default function AdminLayout() {
  const { user, isLoading, logout } = useAuth();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    setMenuOpen(false);
    window.scrollTo(0, 0);
  }, [location.pathname]);

  if (isLoading) return <div className="adm adm-login"><LogoLoader /></div>;
  if (user?.role !== 'admin') {
    return <Navigate to="/admin/login" state={{ from: location.pathname + location.search }} replace />;
  }

  return (
    <div className="adm adm-shell">
      <div className="adm-topbar">
        <button className="btn btn--sm btn--white" aria-expanded={menuOpen} aria-controls="adm-nav" onClick={() => setMenuOpen(!menuOpen)}>
          {menuOpen ? 'Close' : 'Menu'}
        </button>
        <Logo variant="wordmark" title="Libas Studio" />
      </div>
      <aside id="adm-nav" className={`adm-side ${menuOpen ? 'is-open' : ''}`}>
        <Link to="/admin" className="adm-brand" aria-label="Libas Studio admin"><Logo variant="mark" circles /><Logo variant="wordmark" /></Link>
        <nav aria-label="Admin">
          {LINKS.map(([to, label, icon]) => (
            <NavLink key={to} to={to} end={to === '/admin'}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={icon} /></svg>
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="adm-side__foot">
          <p title={user.email}>{user.name}</p>
          <Link to="/">View shop</Link>
          <button onClick={logout}>Sign out</button>
        </div>
      </aside>
      <main className="adm-main">
        <ErrorBoundary key={location.pathname}>
          <Suspense fallback={<LogoLoader />}>
            <Outlet />
          </Suspense>
        </ErrorBoundary>
      </main>
    </div>
  );
}
