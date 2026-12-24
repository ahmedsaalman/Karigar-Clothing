// src/components/HoverPhotos.jsx
// A product's photos. While the mouse is over them they play forwards, then
// back again: 1, 2, 3, 2, 1. Touch screens and reduced motion keep the first.

import { useEffect, useState } from 'react';
import LazyImage from './LazyImage';

const FIRST_WAIT = 350;
const NEXT_WAIT = 1100;

function HoverPhotos({ photos }) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [wasPlayed, setWasPlayed] = useState(false); // the other photos load on the first hover
  const [step, setStep] = useState(0);
  const [loaded, setLoaded] = useState({});

  const last = photos.length - 1;
  const position = last > 0 ? step % (last * 2) : 0;
  const current = position <= last ? position : last * 2 - position;

  useEffect(() => {
    if (!isPlaying) return;
    const timer = setTimeout(() => setStep(s => s + 1), step === 0 ? FIRST_WAIT : NEXT_WAIT);
    return () => clearTimeout(timer);
  }, [isPlaying, step]);

  function play(e) {
    if (e.pointerType !== 'mouse' || last < 1) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    setWasPlayed(true);
    setIsPlaying(true);
  }

  function stop() {
    setIsPlaying(false);
    setStep(0);
  }

  return (
    <>
      <style>{hoverCSS}</style>
      <span className="hover-photos" onPointerEnter={play} onPointerLeave={stop}>
        <LazyImage src={photos[0]} alt="" />
        {/* Stacked in order, so going back uncovers the photo underneath */}
        {wasPlayed && photos.slice(1).map((src, i) => (
          <img
            key={src}
            src={src}
            alt=""
            className={`hover-photos__next ${i + 1 <= current && loaded[src] ? 'is-on' : ''}`}
            onLoad={() => setLoaded(all => ({ ...all, [src]: true }))}
          />
        ))}
      </span>
    </>
  );
}

const hoverCSS = `
  .hover-photos { position: absolute; inset: 0; }
  .item__photo .hover-photos__next { position: absolute; inset: 0; opacity: 0; transition: opacity 320ms ease-out, scale 700ms var(--ease); }
  .item__photo .hover-photos__next.is-on { opacity: 1; }
`;

export default HoverPhotos;
