// src/pages/ProductPage.jsx — ProductsPage

import { useState, useEffect, useMemo } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import ProductCard from '../components/ProductCard';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorMessage from '../components/ErrorMessage';
import SectionTitle from '../components/SectionTitle';
import useFetch from '../hooks/useFetch';
import useDebounce from '../hooks/useDebounce';
import { getProducts, searchProducts } from '../services/productService';

function ProductsPage() {
  // Links such as /products?category=formal or ?search=polo set the filters
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const urlSearch = searchParams.get('search') || '';
  const filterCategory = searchParams.get('category') || 'all';

  const [searchQuery, setSearchQuery] = useState(urlSearch);
  const [sortBy, setSortBy] = useState('default');
  const [searchResults, setSearchResults] = useState(null);
  const [isSearching, setIsSearching] = useState(false);

  const [showControls, setShowControls] = useState(false);
  const { data: allProducts, isLoading, error, refetch } = useFetch(getProducts);

  const debouncedFilterQuery = useDebounce(searchQuery, 400);

  // Following a link to this page while already on it applies that link's
  // search. Our own URL updates below are marked, and keep what was typed.
  const [syncedKey, setSyncedKey] = useState(location.key);
  if (location.key !== syncedKey) {
    setSyncedKey(location.key);
    if (!location.state?.keepSearch) setSearchQuery(urlSearch);
  }

  function updateParam(name, value) {
    setSearchParams(prev => {
      const next = new URLSearchParams(prev);
      if (value) next.set(name, value);
      else next.delete(name);
      return next;
    }, { replace: true, state: { keepSearch: true } });
  }

  useEffect(() => {
    if (!debouncedFilterQuery.trim()) { setSearchResults(null); setIsSearching(false); return; }
    let isStale = false; // a newer query has replaced this one
    async function runSearch() {
      try {
        setIsSearching(true);
        const results = await searchProducts(debouncedFilterQuery);
        if (!isStale) setSearchResults(results);
      } catch { if (!isStale) setSearchResults([]); }
      finally { if (!isStale) setIsSearching(false); }
    }
    runSearch();
    return () => { isStale = true; };
  }, [debouncedFilterQuery]);

  const baseProducts = searchResults !== null ? searchResults : allProducts || [];

  const categories = useMemo(() => {
    if (!allProducts) return ['all'];
    return ['all', ...Array.from(new Set(allProducts.map(p => p.category)))];
  }, [allProducts]);

  const processedProducts = useMemo(() => {
    let result = [...baseProducts];
    if (filterCategory !== 'all') result = result.filter(p => p.category === filterCategory);
    switch (sortBy) {
      case 'price-low':  result.sort((a, b) => a.price - b.price); break;
      case 'price-high': result.sort((a, b) => b.price - a.price); break;
      case 'rating':     result.sort((a, b) => b.rating - a.rating); break;
      case 'name':       result.sort((a, b) => a.name.localeCompare(b.name)); break;
    }
    return result;
  }, [baseProducts, filterCategory, sortBy]);

  function handleClearSearch() {
    setSearchQuery('');
    setSearchResults(null);
    updateParam('search', '');
  }

  function handleShowAll() {
    setSearchQuery('');
    setSearchResults(null);
    setSearchParams({}, { replace: true });
  }

  return (
    <>
      <style>{productsPageCSS}</style>
      <div className="pp-page">

        {/* Page header */}
        <div className="pp-hero">
          <div className="pp-hero__inner">
            <SectionTitle
              title="Our Collection"
              subtitle="Premium shirts crafted for the discerning professional."
              eyebrow="All Products"
            />
          </div>
        </div>

        {/* Controls bar */}
        <div className="pp-controls-wrap">
          <div className="pp-controls-container">
            
            {/* Mobile Toggle Button */}
            <button 
              className="pp-mobile-toggle"
              onClick={() => setShowControls(!showControls)}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                {showControls ? (
                  <path d="M18 6L6 18M6 6l12 12" />
                ) : (
                  <><line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/></>
                )}
              </svg>
              <span>{showControls ? 'Close Filters' : 'Filter & Search'}</span>
            </button>

            <div className={`pp-controls ${showControls ? 'pp-controls--show' : ''}`}>

              {/* Search */}
              <div className="pp-search">
                <svg className="pp-search__icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
                </svg>
                <input
                  type="text"
                  placeholder="Search shirts..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  className="pp-search__input"
                  aria-label="Search products"
                />
                {searchQuery && (
                  <button onClick={handleClearSearch} className="pp-search__clear" aria-label="Clear search">✕</button>
                )}
              </div>

              {/* Category filter */}
              <div className="pp-filter-group">
                <span className="pp-filter-label">Category:</span>
                <div className="pp-filter-pills">
                  {categories.map(cat => (
                    <button
                      key={cat}
                      onClick={() => updateParam('category', cat === 'all' ? '' : cat)}
                      className={`pp-pill ${filterCategory === cat ? 'pp-pill--active' : ''}`}
                    >
                      {cat === 'all' ? 'All' : cat}
                    </button>
                  ))}
                </div>
              </div>

              {/* Sort */}
              <div className="pp-filter-group pp-filter-group--right">
                <span className="pp-filter-label">Sort:</span>
                <div className="pp-sort-wrap">
                  <select
                    value={sortBy}
                    onChange={e => setSortBy(e.target.value)}
                    className="pp-sort"
                    aria-label="Sort products"
                  >
                    <option value="default">Default</option>
                    <option value="price-low">Price: Low to High</option>
                    <option value="price-high">Price: High to Low</option>
                    <option value="rating">Top Rated</option>
                    <option value="name">Name: A–Z</option>
                  </select>
                  <svg className="pp-sort__chevron" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <polyline points="6 9 12 15 18 9"/>
                  </svg>
                </div>
              </div>
            </div>
          </div>

          <p className="pp-results-info">
            {isSearching
              ? 'Searching...'
              : `${processedProducts.length} product${processedProducts.length !== 1 ? 's' : ''} found`}
            {searchQuery && ` for "${searchQuery}"`}
          </p>
        </div>

        {/* Product grid */}
        <div className="pp-grid-area">
          {isLoading && <LoadingSpinner message="Loading collection..." />}

          {!isLoading && error && <ErrorMessage message={error} onRetry={refetch} />}

          {!isLoading && !error && (
            processedProducts.length === 0 ? (
              <div className="pp-no-results">
                <div className="pp-no-results__icon">
                  <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ opacity: 0.3 }}>
                    <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
                  </svg>
                </div>
                <p className="pp-no-results__text">
                  No products found{searchQuery ? ` for "${searchQuery}"` : ''}.
                </p>
                <button onClick={handleShowAll} className="pp-show-all-btn">
                  Show All Products
                </button>
              </div>
            ) : (
              <div
                className="pp-grid"
                style={{ opacity: isSearching ? 0.5 : 1, transition: 'opacity 0.2s' }}
              >
                {processedProducts.map((product, i) => (
                  <ProductCard key={product.id} product={product} animDelay={i * 50} />
                ))}
              </div>
            )
          )}
        </div>

      </div>
    </>
  );
}

const productsPageCSS = `
  .pp-page {
    min-height: 100vh;
    background: var(--color-bg);
  }

  /* Hero */
  .pp-hero {
    background: linear-gradient(to bottom, var(--color-bg-elevated), var(--color-bg));
    border-bottom: 1px solid var(--color-border);
    padding: 72px 20px 0;
  }
  .pp-hero__inner {
    max-width: var(--container-max);
    margin: 0 auto;
  }

  /* Controls */
  .pp-controls-wrap {
    position: sticky;
    top: 72px;
    z-index: 50;
    background: rgba(255, 255, 255, 0.92);
    backdrop-filter: blur(24px) saturate(160%);
    -webkit-backdrop-filter: blur(24px) saturate(160%);
    border-bottom: 1px solid rgba(0, 0, 0, 0.07);
    padding: 0;
  }
  .pp-controls-container {
    max-width: var(--container-max);
    margin: 0 auto;
  }
  .pp-controls {
    display: flex;
    align-items: center;
    gap: 20px;
    flex-wrap: wrap;
    padding: 16px 20px;
    transition: all 0.3s ease;
  }

  /* Mobile Toggle */
  .pp-mobile-toggle {
    display: none;
    width: 100%;
    padding: 14px 20px;
    background: transparent;
    border: none;
    align-items: center;
    justify-content: center;
    gap: 10px;
    color: var(--color-gold);
    font-size: 0.75rem;
    font-weight: 800;
    letter-spacing: 2px;
    text-transform: uppercase;
    font-family: var(--font-body);
    cursor: pointer;
  }

  @media (max-width: 900px) {
    .pp-mobile-toggle { display: flex; }
    .pp-controls {
      display: none;
      flex-direction: column;
      align-items: flex-start;
      gap: 24px;
      padding: 24px 20px;
      background: var(--color-bg-elevated);
      border-top: 1px solid var(--color-border);
    }
    .pp-controls--show {
      display: flex;
    }
    .pp-filter-group--right { margin-left: 0; }
  }

  /* Search */
  .pp-search {
    position: relative;
    flex: 1;
    min-width: 200px;
    max-width: 360px;
  }
  @media (max-width: 900px) {
    .pp-search { max-width: 100%; width: 100%; }
  }
  .pp-search__icon {
    position: absolute;
    left: 14px;
    top: 50%;
    transform: translateY(-50%);
    color: var(--color-text-muted);
    pointer-events: none;
  }
  .pp-search__input {
    width: 100%;
    padding: 10px 40px 10px 40px;
    background: var(--color-bg-muted);
    border: 1px solid rgba(0, 0, 0, 0.1);
    border-radius: 6px;
    font-size: 0.88rem;
    color: var(--color-text-primary);
    font-family: var(--font-body);
    transition: border-color 0.2s ease, background 0.2s ease;
  }
  .pp-search__input:focus {
    border-color: var(--color-gold);
    background: var(--color-bg-elevated);
  }
  .pp-search__input::placeholder { color: var(--color-text-muted); }
  .pp-search__clear {
    position: absolute;
    right: 12px;
    top: 50%;
    transform: translateY(-50%);
    background: none;
    border: none;
    color: var(--color-text-muted);
    font-size: 0.8rem;
    cursor: pointer;
    padding: 4px;
    line-height: 1;
    transition: color 0.15s ease;
  }
  .pp-search__clear:hover { color: var(--color-error); }

  /* Filter group */
  .pp-filter-group {
    display: flex;
    align-items: center;
    gap: 12px;
    flex-wrap: wrap;
  }
  .pp-filter-group--right { margin-left: auto; }
  .pp-filter-label {
    font-size: 0.65rem;
    font-weight: 800;
    letter-spacing: 1.5px;
    text-transform: uppercase;
    color: var(--color-text-muted);
    white-space: nowrap;
    font-family: var(--font-body);
  }
  .pp-filter-pills { display: flex; gap: 8px; flex-wrap: wrap; }
  .pp-pill {
    padding: 6px 16px;
    font-size: 0.72rem;
    font-weight: 700;
    font-family: var(--font-body);
    text-transform: capitalize;
    letter-spacing: 0.5px;
    color: var(--color-text-secondary);
    background: var(--color-bg-muted);
    border: 1px solid rgba(0, 0, 0, 0.1);
    border-radius: 999px;
    cursor: pointer;
    transition: all 0.2s ease;
    white-space: nowrap;
  }
  .pp-pill:hover {
    color: var(--color-gold);
    border-color: var(--color-gold);
    background: var(--color-gold-dim);
  }
  .pp-pill--active {
    background: var(--color-gold) !important;
    color: #ffffff !important;
    border-color: var(--color-gold) !important;
    font-weight: 800 !important;
  }

  /* Sort */
  .pp-sort-wrap {
    position: relative;
    display: flex;
    align-items: center;
  }
  .pp-sort {
    appearance: none;
    -webkit-appearance: none;
    padding: 8px 36px 8px 14px;
    background: var(--color-bg-muted);
    border: 1px solid rgba(0, 0, 0, 0.1);
    border-radius: 6px;
    font-size: 0.82rem;
    color: var(--color-text-primary);
    font-family: var(--font-body);
    cursor: pointer;
    transition: border-color 0.2s ease;
  }
  .pp-sort:focus { border-color: var(--color-gold); outline: none; }
  .pp-sort option { background: #ffffff; color: var(--color-text-primary); }
  .pp-sort__chevron {
    position: absolute;
    right: 12px;
    color: var(--color-text-muted);
    pointer-events: none;
  }

  /* Results info */
  .pp-results-info {
    max-width: var(--container-max);
    margin: 0 auto;
    padding: 8px 20px 12px;
    font-size: 0.7rem;
    letter-spacing: 1px;
    color: var(--color-text-muted);
    font-family: var(--font-body);
    font-weight: 600;
  }


  /* Grid area */
  .pp-grid-area {
    max-width: var(--container-max);
    margin: 0 auto;
    padding: 48px 20px 80px;
  }
  .pp-grid {
    display: grid;
    grid-template-columns: 1fr;
    gap: 24px;
  }
  @media (min-width: 480px) {
    .pp-grid { grid-template-columns: repeat(2, 1fr); }
  }
  @media (min-width: 900px) {
    .pp-grid { grid-template-columns: repeat(3, 1fr); }
  }

  /* No results */
  .pp-no-results {
    text-align: center;
    padding: 100px 20px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 16px;
  }
  .pp-no-results__icon { font-size: 2.5rem; opacity: 0.3; }
  .pp-no-results__text {
    font-size: 0.95rem;
    color: var(--color-text-secondary);
    margin: 0;
    font-family: var(--font-body);
  }
  .pp-show-all-btn {
    padding: 11px 28px;
    background: transparent;
    color: var(--color-gold);
    border: 1px solid var(--color-gold);
    font-size: 0.8rem;
    font-weight: 800;
    letter-spacing: 1.5px;
    text-transform: uppercase;
    font-family: var(--font-body);
    border-radius: 4px;
    cursor: pointer;
    transition: all 0.2s ease;
  }
  .pp-show-all-btn:hover {
    background: var(--color-gold-dim);
    transform: translateY(-2px);
  }

  @media (max-width: 640px) {
    .pp-controls { gap: 12px; }
    .pp-search { max-width: 100%; min-width: 0; width: 100%; }
    .pp-filter-group--right { margin-left: 0; }
  }
`;

export default ProductsPage;