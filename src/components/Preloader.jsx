// src/components/Preloader.jsx
// A short brand moment, once per browser session: the mark stands, the dot lands.

import { useState, useEffect } from 'react';
import Logo from './Logo';
import { introRunsFor } from '../hooks/useCatalogueLoader';

const SEEN_KEY = 'aamadmii_loaded';
const INTRO = 950;

function Preloader() {
  const [isVisible, setIsVisible] = useState(() => {
    const isFirstVisit = sessionStorage.getItem(SEEN_KEY) !== 'true';
    if (isFirstVisit) introRunsFor(INTRO); // loaders underneath wait for it
    return isFirstVisit;
  });

  useEffect(() => {
    if (!isVisible) return;
    const timer = setTimeout(() => {
      sessionStorage.setItem(SEEN_KEY, 'true');
      setIsVisible(false);
    }, INTRO);
    return () => clearTimeout(timer);
  }, [isVisible]);

  if (!isVisible) return null;

  return (
    <>
      <style>{preloaderCSS}</style>
      <div className="preloader" aria-hidden="true">
        <Logo variant="mark" />
      </div>
    </>
  );
}

const preloaderCSS = `
  .preloader { position: fixed; inset: 0; z-index: 999; display: grid; place-items: center; background: var(--white); color: var(--ink); }
  .preloader .logo { width: 150px; overflow: visible; }
  .preloader .logo path { animation: stand 480ms var(--ease) both; }
  .preloader .logo__dot { transform-box: fill-box; transform-origin: center; animation: drop 380ms 400ms var(--ease) both; }
`;

export default Preloader;
