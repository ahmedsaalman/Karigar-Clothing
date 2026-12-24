// src/layouts/RootLayout.jsx

import { Outlet, useLocation, useNavigationType } from 'react-router-dom';
import Header from '../components/Header';
import Footer from '../components/Footer';
import BackToTop from '../components/BackToTop';
import { useCart } from '../context/CartContext';
import { Suspense, useEffect } from 'react';
import ErrorBoundary from '../components/ErrorBoundary';
import LoadingSpinner from '../components/LoadingSpinner';

function RootLayout() {
  const location = useLocation();
  const navigationType = useNavigationType();
  const { cartCount } = useCart();

  // New pages start at the top; Back/Forward keeps the browser's own position
  useEffect(() => {
    if (navigationType !== 'POP') window.scrollTo({ top: 0, behavior: 'instant' });
  }, [location.pathname, navigationType]);

  return (
    <div style={styles.wrapper}>
      <Header cartCount={cartCount} />
      <main style={styles.main}>
        <ErrorBoundary>
          <Suspense fallback={<LoadingSpinner message="Loading page..." />}>
            <div key={location.pathname} style={styles.routeTransition}>
              <Outlet />
            </div>
          </Suspense>
        </ErrorBoundary>
      </main>
      <Footer />
      <BackToTop />
    </div>
  );
}

const styles = {
  wrapper: {
    minHeight: '100vh',
    display: 'flex',
    flexDirection: 'column',
    backgroundColor: 'var(--color-bg)',
  },
  main: {
    flex: 1,
  },
  routeTransition: {
    animation: 'pageFadeIn 400ms ease both',
  },
};

export default RootLayout;