// src/components/HeroStems.jsx
// The five photos in the hero are the letter stems of the logo: two teeth of س,
// the ا, the ب with its dot, and the ل, all standing on one baseline.
// They take turns to change, so every photo from our own shoots gets shown.

import { useEffect, useState } from 'react';

const files = import.meta.glob('../assets/home/hero/*.jpg', { eager: true, import: 'default' });
const photo = (name, position = '50% 50%') => ({ src: files[`../assets/home/hero/${name}.jpg`], position });

// Our own photos only, never stock. Narrow photos suit the two tall stems.
const STEMS = [
  { height: 44, photos: [photo('model-white-stripe', '32% 0%'), photo('shirts-1'), photo('article-2-buttons'), photo('shirts-5', '78% 50%')] },
  { height: 44, photos: [photo('model-green-zip', '29% 0%'), photo('shirts-2', '55% 50%'), photo('article-2-sleeve'), photo('shirts-4', '58% 50%')] },
  { height: 82, photos: [photo('article-1-front', '53% 50%'), photo('article-2-collar'), photo('shirts-6', '24% 50%'), photo('article-1-back')] },
  { height: 44, dot: true, photos: [photo('model-sea-green', '37% 0%'), photo('shirts-3'), photo('model-navy-stripe', '37% 0%'), photo('article-2-knit')] },
  { height: 100, photos: [photo('model-brown-stripe', '46% 50%'), photo('article-1-close'), photo('article-2-front', '30% 50%'), photo('article-2-detail', '70% 50%')] },
];

const ORDER = [2, 0, 4, 1, 3]; // neighbours never change one after the other
const WAIT = 1800;

function HeroStems() {
  const [turn, setTurn] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (isPaused || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let isStale = false;

    const timer = setTimeout(async () => {
      // Each photo is fetched just before its turn, and shown once it is ready
      const { photos } = STEMS[ORDER[turn % ORDER.length]];
      const next = new Image();
      next.src = photos[(Math.floor(turn / ORDER.length) + 1) % photos.length].src;
      await next.decode().catch(() => {});
      if (!isStale) setTurn(turn + 1);
    }, WAIT);

    return () => { isStale = true; clearTimeout(timer); };
  }, [turn, isPaused]);

  return (
    <>
      <style>{stemsCSS}</style>
      <div className="stems" aria-hidden="true" onPointerEnter={() => setIsPaused(true)} onPointerLeave={() => setIsPaused(false)}>
        {STEMS.map(({ height, photos, dot }, i) => {
          const changes = Math.floor((turn + ORDER.length - 1 - ORDER.indexOf(i)) / ORDER.length);
          // The photo before stays underneath while the new one fades in
          const visible = changes > 0 ? [changes - 1, changes] : [0];
          return (
            <div key={i} className="stem" style={{ height: `${height}%`, '--i': i }}>
              <div className="stem__photos">
                {visible.map(n => (
                  <img
                    key={n}
                    src={photos[n % photos.length].src}
                    alt=""
                    className={n > 0 ? 'is-next' : undefined}
                    style={{ objectPosition: photos[n % photos.length].position }}
                    fetchPriority={n === 0 && i === 4 ? 'high' : undefined}
                  />
                ))}
              </div>
              {dot && <span className="stem__dot" />}
            </div>
          );
        })}
      </div>
    </>
  );
}

const stemsCSS = `
  .stems { --gap: clamp(6px, 0.8vw, 10px); display: flex; align-items: flex-end; gap: var(--gap); height: clamp(300px, 46vw, 580px); border-bottom: clamp(8px, 1vw, 13px) solid var(--ink); }
  .stem { position: relative; flex: 1 1 0; min-width: 0; transition: flex-grow 600ms var(--ease); }
  .stem__photos { position: relative; height: 100%; overflow: hidden; border-radius: clamp(56px, 9vw, 116px) 0 0 0; animation: stand 720ms calc(var(--i) * 80ms) var(--ease) both; }
  .stem__photos img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
  .stem__photos .is-next { animation: fade 900ms ease-in-out both; }
  .stem__dot { position: absolute; top: calc(100% + clamp(8px, 1vw, 13px) + 12px); left: 50%; width: clamp(38px, 5vw, 62px); aspect-ratio: 1; margin-left: calc(clamp(38px, 5vw, 62px) / -2); border-radius: 50%; background: var(--red); animation: drop 460ms 820ms var(--ease) both; }
  @media (hover: hover) { .stem:hover { flex-grow: 1.7; } }
`;

export default HeroStems;
