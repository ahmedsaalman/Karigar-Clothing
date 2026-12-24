import { useEffect, useCallback, useState } from 'react';
import { createPortal } from 'react-dom';
import Icon from './Icon';

function ImageZoomPortal({ images, initialIndex = 0, onClose }) {
  // Using uncontrolled state for current index within portal
  // since we just pass initialIndex. Or we can lift it up. Let's keep it here.
  
  const [currentIndex, setCurrentIndex] = useState(initialIndex);

  const handlePrev = useCallback((e) => {
    e.stopPropagation();
    setCurrentIndex(prev => (prev === 0 ? images.length - 1 : prev - 1));
  }, [images.length]);

  const handleNext = useCallback((e) => {
    e.stopPropagation();
    setCurrentIndex(prev => (prev === images.length - 1 ? 0 : prev + 1));
  }, [images.length]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowLeft') {
        handlePrev(e);
      } else if (e.key === 'ArrowRight') {
        handleNext(e);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    // Prevent scrolling on background
    document.body.style.overflow = 'hidden';

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'unset';
    };
  }, [handlePrev, handleNext, onClose]);

  const modalContent = (
    <>
      <style>{zoomCSS}</style>
      <div className="zoom" onClick={onClose} role="dialog" aria-modal="true" aria-label="Photo viewer">
        <img src={images[currentIndex]} alt={`Photo ${currentIndex + 1} of ${images.length}`} onClick={e => e.stopPropagation()} />
        <button className="icon-btn zoom__close" onClick={onClose} aria-label="Close" autoFocus><Icon name="close" /></button>
        {images.length > 1 && (
          <div className="zoom__nav" onClick={e => e.stopPropagation()}>
            <button className="icon-btn" onClick={handlePrev} aria-label="Previous photo"><Icon name="left" /></button>
            <span>{currentIndex + 1} of {images.length}</span>
            <button className="icon-btn" onClick={handleNext} aria-label="Next photo"><Icon name="right" /></button>
          </div>
        )}
      </div>
    </>
  );

  return createPortal(modalContent, document.body);
}

const zoomCSS = `
  .zoom { position: fixed; inset: 0; z-index: 400; display: grid; place-items: center; padding: 64px 16px; background: var(--white); cursor: zoom-out; animation: fade 160ms both; }
  .zoom img { max-width: 100%; max-height: calc(100dvh - 128px); object-fit: contain; cursor: default; }
  .zoom__close { position: absolute; top: 14px; right: 14px; }
  .zoom__nav { position: absolute; bottom: 10px; display: flex; align-items: center; gap: 14px; font-variant-numeric: tabular-nums; cursor: default; }
`;

export default ImageZoomPortal;
