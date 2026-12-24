// src/layouts/RootLayout.jsx

import { Outlet, useLocation, useNavigationType } from 'react-router-dom';
import Header from '../components/Header';
import Footer from '../components/Footer';
import BackToTop from '../components/BackToTop';
import { Suspense, useLayoutEffect } from 'react';
import ErrorBoundary from '../components/ErrorBoundary';
import LogoLoader from '../components/LogoLoader';

function RootLayout() {
  const { pathname } = useLocation();
  const navigationType = useNavigationType();
  // These go on to load products, so the loader stays the same throughout
  const loadsProducts = pathname === '/' || pathname.startsWith('/products');

  // Start each page at the top, before it is drawn; Back and Forward keep the browser's own position
  useLayoutEffect(() => {
    if (navigationType !== 'POP') window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname, navigationType]);

  return (
    <div className="shell">
      <a className="skip" href="#main">Skip to content</a>
      <style>{shellCSS}</style>
      <Header />
      <main id="main" className="shell__main">
        <ErrorBoundary>
          <Suspense fallback={<LogoLoader type={loadsProducts ? 'catalogue' : 'page'} />}>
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
  /* Keeps the footer from jumping up while a page or its products load */
  .shell__page .loader--catalogue { min-height: 70dvh; }
  .shell__main > .loader, .shell__page > .loader { min-height: calc(100dvh - var(--header-h)); }
  .shell__page { animation: fade 240ms ease both; }
  .skip { position: absolute; left: 12px; top: -80px; z-index: 300; padding: 12px 18px; background: var(--ink); color: var(--white); }
  .skip:focus { top: 12px; }
`;

export default RootLayout;
