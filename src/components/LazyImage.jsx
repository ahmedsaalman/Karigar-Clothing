// src/components/LazyImage.jsx

import { useState, useEffect, useRef } from 'react';
import Logo from './Logo';

function LazyImage({ src, alt, className, style, containerStyle, ...props }) {
  const [isLoaded, setIsLoaded] = useState(false);
  const [isInView, setIsInView] = useState(false);
  const [hasError, setHasError] = useState(false);
  const wrapRef = useRef(null);

  useEffect(() => {
    setHasError(false);
  }, [src]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          setIsInView(true);
          observer.disconnect();
        }
      },
      { rootMargin: '150px' }
    );
    if (wrapRef.current) observer.observe(wrapRef.current);
    return () => observer.disconnect();
  }, []);

  return (
    <>
      <style>{lazyCSS}</style>
      <div
        ref={wrapRef}
        className="lazy-wrap"
        style={containerStyle}
      >
        {/* The logo mark holds the space while loading, and stays if the photo fails */}
        {(!isLoaded || hasError) && <Logo variant="mark" className="lazy-mark" />}

        {isInView && !hasError && (
          <img
            src={src}
            alt={alt}
            className={className}
            decoding="async"
            {...props}
            onLoad={() => setIsLoaded(true)}
            onError={() => setHasError(true)}
            style={{ ...style, opacity: isLoaded ? undefined : 0 }}
          />
        )}
      </div>
    </>
  );
}

const lazyCSS = `
  .lazy-wrap { position: absolute; inset: 0; overflow: hidden; background: var(--white-3); }
  .lazy-wrap img { position: relative; transition: opacity 300ms ease-out, scale 700ms var(--ease); }
  .lazy-mark { position: absolute; inset: 0; margin: auto; width: 34%; max-width: 96px; color: var(--grey-1); }
  .lazy-mark .logo__dot { fill: var(--grey-1); }
`;

export default LazyImage;
