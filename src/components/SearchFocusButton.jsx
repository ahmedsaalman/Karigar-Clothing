// src/components/SearchFocusButton.jsx
// Search icon in the header plus the search dialog it opens

import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { searchProducts } from '../services/productService';
import { getAssetUrl } from '../services/apiClient';
import { formatPrice } from './PriceDisplay';
import LazyImage from './LazyImage';
import Icon from './Icon';

function SearchFocusButton() {

  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);

  const inputRef = useRef(null);        // focus input when modal opens
  const navigate = useNavigate();

  // ── Auto-focus input when modal opens ────────────
  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isOpen]);
  // Runs whenever isOpen changes


  // ── Close modal on Escape key ─────────────────────
  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key === 'Escape') {
        handleClose();
      }
    }

    if (isOpen) {
      // Add listener when modal is open
      document.addEventListener('keydown', handleKeyDown);
    }

    // Cleanup — remove listener when modal closes
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);


  // ── Search with debounce ──────────────────────────
  useEffect(() => {
    setHasSearched(false);
    if (!query.trim()) {
      setResults([]);
      return;
    }

    let isStale = false; // a newer query has replaced this one
    const timer = setTimeout(async () => {
      try {
        setIsSearching(true);
        const data = await searchProducts(query);
        if (isStale) return;
        // Only show first 5 results in the modal
        setResults(data.slice(0, 5));
      } catch {
        if (!isStale) setResults([]);
      } finally {
        if (!isStale) {
          setIsSearching(false);
          setHasSearched(true);
        }
      }
    }, 400);

    return () => {
      isStale = true;
      clearTimeout(timer);
    };
  }, [query]);


  // ── Handlers ─────────────────────────────────────
  function handleOpen() {
    setIsOpen(true);
  }

  function handleClose() {
    setIsOpen(false);
    setQuery('');
    setResults([]);
  }

  function handleProductClick(productId) {
    handleClose();
    navigate(`/products/${productId}`);
  }

  function handleViewAll() {
    const search = encodeURIComponent(query.trim());
    handleClose();
    navigate(`/products?search=${search}`);
  }

  return (
    <>
      <style>{searchCSS}</style>
      <button onClick={handleOpen} className="icon-btn" aria-label="Search">
        <Icon name="search" />
      </button>

      {isOpen && (
        <>
          <div className="srch__veil" onClick={handleClose} />

          <div className="srch" role="dialog" aria-modal="true" aria-label="Search products">
            <form className="srch__row" onSubmit={e => { e.preventDefault(); if (query.trim()) handleViewAll(); }}>
              <input
                ref={inputRef}
                type="search"
                className="srch__input"
                placeholder="Search products"
                aria-label="Search products"
                value={query}
                onChange={e => setQuery(e.target.value)}
              />
              <button type="button" className="icon-btn" onClick={handleClose} aria-label="Close search">
                <Icon name="close" />
              </button>
            </form>

            <div className="srch__body">
              {!query && (
                <div className="srch__pad">
                  <p className="hint">Try one of these</p>
                  <div className="choices">
                    {['Cargo', 'Training', 'Denim', 'Varsity', 'Polo'].map(hint => (
                      <button key={hint} className="choice" onClick={() => setQuery(hint)}>{hint}</button>
                    ))}
                  </div>
                </div>
              )}

              {query && results.length === 0 && (
                <p className="srch__pad" role="status">
                  {isSearching || !hasSearched ? 'Searching...' : `Nothing matches "${query}". Try a shorter word.`}
                </p>
              )}

              {query && results.length > 0 && (
                <>
                  {results.map(product => (
                    <button key={product.id} className="srch__hit" onClick={() => handleProductClick(product.id)}>
                      <span className="srch__thumb"><LazyImage src={getAssetUrl(product.image)} alt="" /></span>
                      <span className="srch__name">{product.name}</span>
                      <span className="srch__price">{formatPrice(product.price)}</span>
                    </button>
                  ))}
                  <div className="srch__pad">
                    <button className="btn btn--line btn--sm" onClick={handleViewAll}>See all results</button>
                  </div>
                </>
              )}
            </div>
          </div>
        </>
      )}
    </>
  );
}

const searchCSS = `
  .srch__veil { position: fixed; inset: 0; z-index: 200; background: rgba(27, 27, 29, 0.55); animation: fade 160ms both; }
  .srch { position: fixed; z-index: 201; top: clamp(0px, 8vh, 96px); left: 50%; width: min(640px, 100vw); max-height: 84dvh; margin-left: calc(min(640px, 100vw) / -2); display: flex; flex-direction: column; overflow: hidden; background: var(--white); border-radius: var(--cut-md); box-shadow: var(--shadow-float); animation: rise 220ms var(--ease) both; }
  .srch__row { display: flex; align-items: center; gap: 8px; padding: 14px 14px 14px 28px; border-bottom: var(--baseline) solid var(--ink); }
  .srch__input { flex: 1; min-width: 0; min-height: 48px; border: none; outline: none; background: none; font-family: var(--font-display); font-size: 1.7rem; font-weight: 650; }
  .srch__input::placeholder { color: #75757d; }
  .srch__input::-webkit-search-cancel-button { display: none; }
  .srch__body { overflow-y: auto; }
  .srch__pad { padding: 20px 28px 26px; }
  .srch__pad .choices { margin-top: 12px; }
  .srch__hit { width: 100%; display: flex; align-items: center; gap: 16px; padding: 10px 28px; text-align: left; border-bottom: 1px solid var(--grey-1); }
  .srch__hit:hover { background: var(--white-2); }
  .srch__hit:focus-visible { outline-offset: -3px; }
  .srch__thumb { position: relative; flex: none; width: 52px; height: 64px; overflow: hidden; border-radius: var(--cut-sm); }
  .srch__thumb img { width: 100%; height: 100%; object-fit: cover; }
  .srch__name { flex: 1; font-weight: 650; }
  .srch__price { font-variant-numeric: tabular-nums; }
`;

export default SearchFocusButton;
