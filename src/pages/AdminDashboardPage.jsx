import { useEffect, useState } from 'react';
import { getRequest, patchRequest, postRequest } from '../services/apiClient';
import withAuthGuard from '../components/withAuthGuard';

function AdminDashboardPage() {
  const [orders, setOrders] = useState([]);
  const [discounts, setDiscounts] = useState([]);
  const [products, setProducts] = useState([]);
  const [statusMessage, setStatusMessage] = useState('');

  const [newDiscount, setNewDiscount] = useState({ code: '', discountPercent: 10 });
  const [newProduct, setNewProduct] = useState({
    name: '',
    slug: '',
    price: 0,
    originalPrice: 0,
    category: 'casual',
    thumbnail: '',
    description: '',
    stockCount: 1,
  });

  const loadData = async () => {
    const [ordersRes, productsRes, discountsRes] = await Promise.all([
      getRequest('/orders/admin/all'),
      getRequest('/products'),
      getRequest('/discounts'),
    ]);
    setOrders(ordersRes.orders || []);
    setProducts(productsRes.products || []);
    setDiscounts(discountsRes.discounts || []);
  };

  useEffect(() => {
    loadData().catch((err) => setStatusMessage(err.message));
  }, []);

  const updateOrderStatus = async (id, status) => {
    try {
      await patchRequest(`/orders/${id}/status`, { status });
      await loadData();
      setStatusMessage('Order status updated');
    } catch (error) {
      setStatusMessage(error.message);
    }
  };

  const createDiscount = async () => {
    try {
      await postRequest('/discounts', newDiscount);
      setNewDiscount({ code: '', discountPercent: 10 });
      await loadData();
      setStatusMessage('Discount created');
    } catch (error) {
      setStatusMessage(error.message);
    }
  };

  const createProduct = async () => {
    try {
      await postRequest('/products', {
        ...newProduct,
        sizes: ['S', 'M', 'L', 'XL'],
        colors: ['#000000'],
        colorNames: ['Black'],
        images: [newProduct.thumbnail],
        rating: 4.5,
        reviewCount: 0,
      });
      setStatusMessage('Product created');
      await loadData();
    } catch (error) {
      setStatusMessage(error.message);
    }
  };

  const setProductField = (field, isNumber) => e =>
    setNewProduct(p => ({ ...p, [field]: isNumber ? Number(e.target.value) : e.target.value }));

  return (
    <>
      <style>{dashboardCSS}</style>
      <div className="wrap page">
        <div className="page-head">
          <div>
            <h1>Admin</h1>
            <p role="status">{statusMessage || 'Orders, products and discount codes'}</p>
          </div>
        </div>

        <dl className="adm__counts">
          <div><dt>Orders</dt><dd>{orders.length}</dd></div>
          <div><dt>Products</dt><dd>{products.length}</dd></div>
          <div><dt>Discount codes</dt><dd>{discounts.length}</dd></div>
        </dl>

        <div className="adm__stack">
          <section className="panel">
            <h2>Recent orders</h2>
            {orders.length === 0 ? <p className="hint">No orders yet.</p> : (
              <div className="adm__scroll">
                <table className="adm__table">
                  <thead><tr><th>Order</th><th>Status</th><th>Change to</th></tr></thead>
                  <tbody>
                    {orders.slice(0, 10).map(order => (
                      <tr key={order._id}>
                        <td>{order.orderId}</td>
                        <td><span className={`tag choice--cap ${STATUS_TAG[order.status] || 'tag--grey'}`}>{order.status}</span></td>
                        <td>
                          <select defaultValue={order.status} onChange={e => updateOrderStatus(order._id, e.target.value)} className="input" aria-label={`Status of order ${order.orderId}`}>
                            {['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'].map(s => (
                              <option key={s} value={s}>{s}</option>
                            ))}
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="panel">
            <h2>Add a discount code</h2>
            <div className="adm__discount">
              <label className="field"><span className="field__label">Code</span>
                <input className="input" value={newDiscount.code} onChange={e => setNewDiscount(p => ({ ...p, code: e.target.value.toUpperCase() }))} /></label>
              <label className="field"><span className="field__label">Percent off</span>
                <input className="input" type="number" min="1" max="100" value={newDiscount.discountPercent} onChange={e => setNewDiscount(p => ({ ...p, discountPercent: Number(e.target.value) }))} /></label>
              <button onClick={createDiscount} className="btn">Add code</button>
            </div>
          </section>

          <section className="panel">
            <h2>Add a product</h2>
            <div className="fields">
              <div className="field-row">
                <label className="field"><span className="field__label">Name</span><input className="input" onChange={setProductField('name')} /></label>
                <label className="field"><span className="field__label">Slug</span><input className="input" placeholder="linen-slim-fit" onChange={setProductField('slug')} /></label>
                <label className="field"><span className="field__label">Price (Rs)</span><input className="input" type="number" onChange={setProductField('price', true)} /></label>
                <label className="field"><span className="field__label">Price before discount (Rs)</span><input className="input" type="number" onChange={setProductField('originalPrice', true)} /></label>
              </div>
              <label className="field"><span className="field__label">Photo URL</span><input className="input" onChange={setProductField('thumbnail')} /></label>
              <label className="field"><span className="field__label">Description</span><textarea className="input" rows={3} onChange={setProductField('description')} /></label>
            </div>
            <button onClick={createProduct} className="btn adm__save">Add product</button>
          </section>
        </div>
      </div>
    </>
  );
}

const STATUS_TAG = { pending: 'tag--red', delivered: 'tag--ink' };

const dashboardCSS = `
  .adm__counts { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); margin-bottom: 32px; border-top: var(--baseline) solid var(--ink); }
  .adm__counts div { display: flex; flex-direction: column-reverse; padding: 16px 12px 0 0; }
  .adm__counts dt { color: var(--grey-3); }
  .adm__counts dd { font-family: var(--font-display); font-size: var(--text-3xl); font-weight: 750; line-height: 1; font-variant-numeric: tabular-nums; }
  .adm__stack { display: grid; gap: 20px; }
  .adm__scroll { overflow-x: auto; }
  .adm__table { width: 100%; min-width: 480px; border-collapse: collapse; text-align: left; }
  .adm__table th { padding: 0 12px 10px 0; font-weight: 650; border-bottom: var(--baseline) solid var(--ink); }
  .adm__table td { padding: 12px 12px 12px 0; border-bottom: 1px solid var(--grey-1); }
  .adm__discount { display: grid; gap: 16px; align-items: end; }
  .adm__save { margin-top: 22px; }
  @media (min-width: 700px) { .adm__discount { grid-template-columns: 1fr 160px auto; } }
`;

export default withAuthGuard(AdminDashboardPage, { requiredRole: 'admin' });
