import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useToast } from '../context/ToastContext';
import { getRequest, putRequest } from '../services/apiClient';
import { Card, Empty, LoadState, PageHead, Pager, Status, Thumb, money, titleCase, useDelayed, useLoad } from './ui';

// Stock is the number admins change most, so it can be edited right in the list
function StockCell({ product, low, onSaved }) {
  const { showSuccess, showError } = useToast();
  const [value, setValue] = useState(String(product.stockCount));
  const [busy, setBusy] = useState(false);
  const changed = value !== String(product.stockCount);

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { product: saved } = await putRequest(`/products/${product._id}`, { stockCount: Number(value) });
      onSaved(saved);
      showSuccess(`${product.name}: ${saved.stockCount} in stock`);
    } catch (err) {
      showError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="adm-stock" onSubmit={save}>
      <input type="number" min="0" step="1" required aria-label={`Stock of ${product.name}`} value={value} onChange={(e) => setValue(e.target.value)} />
      {changed
        ? <button className="btn btn--sm btn--line" disabled={busy}>Save</button>
        : product.stockCount === 0 ? <span className="adm-bad">Out</span> : product.stockCount <= low && <span className="adm-warn">Low</span>}
    </form>
  );
}

export default function Products() {
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const query = useDelayed(search);
  const filters = ['category', 'stock', 'visibility', 'sort'].map((key) => [key, params.get(key) || '']);
  const values = Object.fromEntries(filters);
  const filterKey = filters.join();

  const list = useLoad(() => {
    const q = new URLSearchParams({ page, limit: 20 });
    if (query) q.set('search', query);
    filters.forEach(([key, value]) => value && q.set(key, value));
    return getRequest(`/admin/products?${q}`);
  }, [query, filterKey, page]);
  const categories = useLoad(() => getRequest('/admin/categories'), []);

  const setFilter = (key, value) => {
    setPage(1);
    setParams((p) => { if (value) p.set(key, value); else p.delete(key); return p; }, { replace: true });
  };
  const replace = (saved) =>
    list.setData({ ...list.data, products: list.data.products.map((p) => (p._id === saved._id ? saved : p)) });
  const filtered = query || values.category || values.stock || values.visibility;

  return (
    <>
      <PageHead title="Products">
        <Link className="btn btn--sm" to="/admin/products/new">Add product</Link>
      </PageHead>

      <div className="adm-filters">
        <input type="search" aria-label="Search products" placeholder="Search products" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
        <select aria-label="Category" value={values.category} onChange={(e) => setFilter('category', e.target.value)}>
          <option value="">All categories</option>
          {categories.data?.categories.map((c) => <option key={c._id} value={c.slug}>{c.name}</option>)}
        </select>
        <select aria-label="Stock" value={values.stock} onChange={(e) => setFilter('stock', e.target.value)}>
          <option value="">Any stock</option><option value="low">Low stock</option><option value="out">Out of stock</option>
        </select>
        <select aria-label="Visibility" value={values.visibility} onChange={(e) => setFilter('visibility', e.target.value)}>
          <option value="">Visible and hidden</option><option value="visible">Visible in shop</option><option value="hidden">Hidden</option>
        </select>
        <select aria-label="Sort" value={values.sort} onChange={(e) => setFilter('sort', e.target.value)}>
          <option value="">Newest first</option><option value="name">Name A–Z</option><option value="stock_asc">Lowest stock</option><option value="price_asc">Price: low to high</option><option value="price_desc">Price: high to low</option>
        </select>
      </div>

      <Card>
        <LoadState loader="catalogue" {...list} hasData={!!list.data} onRetry={list.reload}>
          {list.data?.products.length ? (
            <>
              <div className="adm-table-wrap">
                <table className="adm-table adm-table--wide">
                  <thead><tr><th>Product</th><th>Category</th><th className="num">Price</th><th>Stock</th><th>Shop</th></tr></thead>
                  <tbody>
                    {list.data.products.map((p) => (
                      <tr key={p._id}>
                        <td>
                          <Link className="adm-product" to={`/admin/products/${p._id}`}><Thumb src={p.thumbnail} size={40} /><span>{p.name}</span></Link>
                        </td>
                        <td>{titleCase(p.category)}</td>
                        <td className="num">{money(p.price)}{p.originalPrice > p.price && <small><s>{money(p.originalPrice)}</s></small>}</td>
                        <td><StockCell key={p.stockCount} product={p} low={list.data.lowStockThreshold} onSaved={replace} /></td>
                        <td><Status value={p.isActive === false ? 'hidden' : 'active'} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pager {...list.data} onPage={setPage} />
            </>
          ) : (
            <Empty>
              <p>{filtered ? 'No products match these filters.' : 'No products yet.'}</p>
              {!filtered && <Link className="btn btn--sm" to="/admin/products/new">Add your first product</Link>}
            </Empty>
          )}
        </LoadState>
      </Card>
    </>
  );
}
