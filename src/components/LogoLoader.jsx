// src/components/LogoLoader.jsx
// The two loaders, both made from the logo:
//  - "page": the mark stands, its dot lands and then beats softly. For pages and account data.
//  - "catalogue": the red dot glides out of the mark, circles it, and glides back in.
//    For products. Use it through useCatalogueLoader, which lets the dot finish its turn.

import { useLayoutEffect, useRef } from 'react';
import Logo from './Logo';
import { joinLoader, leaveLoader, GLIDE, TURN } from '../hooks/useCatalogueLoader';

function LogoLoader({ type = 'page', message = 'Loading...', end = null }) {
  const root = useRef(null);

  // The animations run on the shared clock, not from whenever the browser gets round to
  // starting them, so a busy moment cannot make the dot jump
  useLayoutEffect(() => {
    const startsAt = joinLoader();
    root.current.getAnimations({ subtree: true }).forEach((a) => { a.startTime = startsAt; });
    return leaveLoader;
  }, []);

  useLayoutEffect(() => {
    if (!end) return;
    const home = root.current.getAnimations({ subtree: true }).find((a) => a.animationName === 'loader-home');
    if (home) home.startTime = end.at - end.glide;
  }, [end]);

  const glideHome = end ? `, loader-home ${end.glide}ms ease-in-out forwards` : '';

  return (
    <>
      <style>{loaderCSS}</style>
      <div className={`loader loader--${type}`} role="status" ref={root}>
        <div className="loader__mark">
          <Logo variant="mark" />
          {type === 'catalogue' && (
            <span className="loader__ring">
              <span className="loader__dot" style={{ animation: `loader-out ${GLIDE}ms ease-in-out both${glideHome}` }} />
            </span>
          )}
        </div>
        <p>{message}</p>
      </div>
    </>
  );
}

// --u is one unit of the logo's own drawing (794 wide), so the moving dot matches the
// logo's dot exactly. The ring's centre is the centre of the mark. The dot is a plain
// element, not part of the SVG, so the browser can keep it smooth while the page is busy.
const loaderCSS = `
  .loader { display: grid; justify-items: center; align-content: center; gap: 16px; min-height: 340px; padding: 40px 20px; color: var(--grey-3); animation: fade 200ms ease both; }
  .loader__mark { --u: calc(110px / 794); position: relative; width: 110px; color: var(--ink); }
  .loader__mark .logo { display: block; width: 100%; overflow: visible; }

  .loader--page .logo path { animation: stand 480ms var(--ease) both; }
  .loader--page .logo__dot {
    transform-box: fill-box; transform-origin: center;
    animation: drop 380ms 400ms var(--ease) both, loader-beat 700ms 900ms ease-in-out infinite alternate;
  }

  .loader--catalogue .loader__mark { margin-block: 44px 40px; }
  .loader--catalogue .logo__dot { display: none; }
  .loader__ring { position: absolute; left: calc(413 * var(--u)); top: calc(327 * var(--u)); width: 0; height: 0; will-change: transform; animation: loader-turn ${TURN}ms linear infinite; }
  .loader__dot { position: absolute; left: calc(157 * var(--u)); top: calc(231 * var(--u)); width: calc(124 * var(--u)); height: calc(124 * var(--u)); border-radius: 50%; background: var(--red); will-change: transform; }

  @keyframes loader-turn { to { transform: rotate(360deg); } }
  @keyframes loader-out { to { transform: translate(calc(131 * var(--u)), calc(175 * var(--u))); } }
  @keyframes loader-home { from { transform: translate(calc(131 * var(--u)), calc(175 * var(--u))); } to { transform: none; } }
  @keyframes loader-beat { to { transform: scale(0.7); } }

  @media (prefers-reduced-motion: reduce) {
    .loader--catalogue .logo__dot { display: inline; }
    .loader__ring { display: none; }
  }
`;

export default LogoLoader;
