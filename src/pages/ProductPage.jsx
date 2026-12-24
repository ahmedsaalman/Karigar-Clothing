// src/pages/ProductPage.jsx — ProductsPage

import { useState, useEffect, useCallback, useMemo, useTransition } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import ProductGrid from '../components/ProductGrid';
import LogoLoader from '../components/LogoLoader';
import useCatalogueLoader from '../hooks/useCatalogueLoader';
import ErrorMessage from '../components/ErrorMessage';
import Logo from '../components/Logo';
import Icon from '../components/Icon';
import useFetch from '../hooks/useFetch';
import useDebounce from '../hooks/useDebounce';
import { getProducts, searchProducts, getSeenProducts } from '../services/productService';

function ProductsPage() {
  // Category and search live in the URL, so links like /products?category=jackets work
  const location = useLocation();
  const [params, setParams] = useSearchParams();
  const filterCategory = params.get('category') || 'all';
  const urlSearch = params.get('search') || '';

  const [searchQuery, setSearchQuery] = useState(urlSearch);
  const [filterQuery, setFilterQuery] = useState(urlSearch);
  const [sortBy, setSortBy] = useState('default');
  const [searchResults, setSearchResults] = useState(null);
  const [isSearching, setIsSearching] = useState(false);
  const [isPending, startTransition] = useTransition();

  const { data: allProducts, isLoading, error, refetch } = useFetch(getProducts, [], getSeenProducts());
  const loader = useCatalogueLoader(isLoading);

  // Any link to this page applies its own search, even when the URL is the same.
  // Picking a category is marked, so it keeps what was typed.
  useEffect(() => {
    if (location.state?.keepSearch) return;
    setSearchQuery(urlSearch);
    setFilterQuery(urlSearch);
  }, [location, urlSearch]);

  const debouncedFilterQuery = useDebounce(filterQuery, 400);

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


  const categories = useMemo(() => {
    if (!allProducts) return ['all'];
    return ['all', ...Array.from(new Set(allProducts.map(p => p.category)))];
  }, [allProducts]);

  const processedProducts = useMemo(() => {
    let result = [...(searchResults ?? allProducts ?? [])];
    if (filterCategory !== 'all') result = result.filter(p => p.category === filterCategory);
    switch (sortBy) {
      case 'price-low':  result.sort((a, b) => a.price - b.price); break;
      case 'price-high': result.sort((a, b) => b.price - a.price); break;
      case 'rating':     result.sort((a, b) => b.rating - a.rating); break;
      case 'name':       result.sort((a, b) => a.name.localeCompare(b.name)); break;
    }
    return result;
  }, [searchResults, allProducts, filterCategory, sortBy]);

  function handleCategory(cat) {
    const next = new URLSearchParams(params);
    if (cat === 'all') next.delete('category');
    else next.set('category', cat);
    setParams(next, { replace: true, state: { keepSearch: true } });
  }

  const handleClearAll = useCallback(() => {
    setSearchQuery('');
    setFilterQuery('');
    setSearchResults(null);
    setParams({}, { replace: true });
  }, [setParams]);

  const activeFilters = filterCategory !== 'all' || Boolean(searchQuery);

  return (
    <>
      <style>{productsPageCSS}</style>
      <div className="wrap page">
        <div className="page-head">
          <div>
            <h1>{filterCategory === 'all' ? 'All products' : <span className="shop__cat">{filterCategory.replace(/-/g, ' ')}</span>}</h1>
            <p role="status">
              {loader || isSearching
                ? 'Looking...'
                : `${processedProducts.length} ${processedProducts.length === 1 ? 'product' : 'products'}${searchQuery ? ` matching "${searchQuery}"` : ''}`}
            </p>
          </div>
        </div>

        <div className="shop__bar">
          <div className="shop__search">
            <Icon name="search" size={20} />
            <input
              type="search"
              className="input"
              placeholder="Search products"
              aria-label="Search products"
              value={searchQuery}
              onChange={e => {
                setSearchQuery(e.target.value);
                startTransition(() => setFilterQuery(e.target.value));
              }}
            />
          </div>

          <div className="choices" role="group" aria-label="Style">
            {categories.map(cat => (
              <button
                key={cat}
                onClick={() => handleCategory(cat)}
                className={`choice choice--cap dotted ${filterCategory === cat ? 'is-on' : ''}`}
                aria-pressed={filterCategory === cat}
              >
                {cat.replace(/-/g, ' ')}
              </button>
            ))}
          </div>

          <select value={sortBy} onChange={e => setSortBy(e.target.value)} className="input shop__sort" aria-label="Sort products">
            <option value="default">Default order</option>
            <option value="price-low">Lowest price</option>
            <option value="price-high">Highest price</option>
            <option value="rating">Best rated</option>
            <option value="name">Name, A to Z</option>
          </select>
        </div>

        {loader && <LogoLoader {...loader} message="Loading products..." />}
        {!loader && error && <ErrorMessage message={error} onRetry={refetch} />}

        {!loader && !error && (
          processedProducts.length === 0 && !isSearching ? (
            <div className="empty">
              <Logo variant="mark" />
              <h2>Nothing matches</h2>
              <p>Try a shorter search word, or clear the filters to see everything.</p>
              {activeFilters && <button onClick={handleClearAll} className="btn">Show everything</button>}
            </div>
          ) : (
            <div style={{ opacity: isPending || isSearching ? 0.5 : 1, transition: 'opacity 0.2s' }}>
              <ProductGrid products={processedProducts} />
            </div>
          )
        )}
      </div>
    </>
  );
}

const productsPageCSS = `
  .shop__cat { text-transform: capitalize; }
  .shop__bar { display: grid; gap: 14px; margin-bottom: clamp(28px, 4vw, 48px); }
  .shop__search { position: relative; }
  .shop__search svg { position: absolute; left: 14px; top: 15px; pointer-events: none; }
  .shop__search .input { padding-left: 46px; }
  @media (min-width: 900px) {
    .shop__bar { grid-template-columns: minmax(220px, 320px) 1fr 190px; align-items: center; gap: 24px; }
  }
`;

export default ProductsPage;
