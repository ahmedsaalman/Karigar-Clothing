// src/components/BackToTop.jsx

import { useState, useEffect } from 'react';
import Icon from './Icon';

function BackToTop() {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const toggleVisibility = () => {
      if (window.scrollY > 900) {
        setIsVisible(true);
      } else {
        setIsVisible(false);
      }
    };

    window.addEventListener('scroll', toggleVisibility);
    return () => window.removeEventListener('scroll', toggleVisibility);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    });
  };

  if (!isVisible) return null;

  return (
    <>
      <style>{stylesCSS}</style>
      <button
        onClick={scrollToTop}
        className="back-to-top"
        aria-label="Back to top"
        title="Back to top"
      >
        <Icon name="up" />
      </button>
    </>
  );
}

const stylesCSS = `
  .back-to-top { position: fixed; bottom: 20px; left: 20px; z-index: 50; width: 48px; height: 48px; display: grid; place-items: center; background: var(--white); color: var(--ink); border: 2px solid var(--ink); border-radius: var(--cut-sm); animation: rise 220ms var(--ease) both; transition: background-color var(--fast), color var(--fast); }
  .back-to-top:hover { background: var(--ink); color: var(--white); }
`;

export default BackToTop;
