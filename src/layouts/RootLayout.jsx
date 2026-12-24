// src/layouts/RootLayout.jsx

import { Outlet, useLocation } from 'react-router-dom';
import Header from '../components/Header';
import Footer from '../components/Footer';
import BackToTop from '../components/BackToTop';
import { Suspense, useEffect } from 'react';
import ErrorBoundary from '../components/ErrorBoundary';
import LoadingSpinner from '../components/LoadingSpinner';

function RootLayout() {
  const { pathname } = useLocation();

  // Start each page at the top
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname]);

  return (
    <div className="shell">
      <a className="skip" href="#main">Skip to content</a>
      <style>{shellCSS}</style>
      <Header />
      <main id="main" className="shell__main">
        <ErrorBoundary>
          <Suspense fallback={<LoadingSpinner message="Loading..." />}>
            <div key={pathname} className="shell__page">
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

const shellCSS = `
  .shell { min-height: 100vh; display: flex; flex-direction: column; }
  .shell__main { flex: 1; }
  .shell__page { animation: fade 240ms ease both; }
  .skip { position: absolute; left: 12px; top: -80px; z-index: 300; padding: 12px 18px; background: var(--ink); color: var(--white); }
  .skip:focus { top: 12px; }
`;

export default RootLayout;
