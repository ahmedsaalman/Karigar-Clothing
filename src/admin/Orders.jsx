import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useToast } from '../context/ToastContext';
import { getRequest } from '../services/apiClient';
import { Card, Empty, LoadState, PAYMENT_METHODS, PROVINCES, PageHead, Pager, Status, dateTime, downloadCsv, money, number, titleCase, useDelayed, useLoad } from './ui';

const STATUSES = ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled', 'returned'];

export default function Orders() {
  const [params, setParams] = useSearchParams();
  const { showError } = useToast();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [exporting, setExporting] = useState(false);
  const query = useDelayed(search);
  const status = params.get('status') || '';
  const payment = params.get('payment') || '';
  const from = params.get('from') || '';
  const to = params.get('to') || '';

  const buildQuery = (extra) => {
    const q = new URLSearchParams(extra);
    if (query) q.set('search', query);
    if (status) q.set('status', status);
    if (payment) q.set('payment', payment);
    if (from) q.set('from', new Date(`${from}T00:00:00`).toISOString());
    if (to) q.set('to', new Date(`${to}T23:59:59.999`).toISOString());
    return `/orders/admin/all?${q}`;
  };
  const list = useLoad(() => getRequest(buildQuery({ page, limit: 20 })), [query, status, payment, from, to, page]);

  const setFilter = (key, value) => {
    setPage(1);
    setParams((p) => { if (value) p.set(key, value); else p.delete(key); return p; }, { replace: true });
  };

  const exportCsv = async () => {
    setExporting(true);
    try {
      const { orders } = await getRequest(buildQuery({ limit: 5000 }));
      downloadCsv(`orders-${new Date().toLocaleDateString('en-CA')}.csv`, [
        ['Order', 'Date', 'Status', 'Payment method', 'Payment status', 'Customer', 'Phone', 'Email', 'Address', 'City', 'Province', 'Postal code', 'Items', 'Subtotal', 'Discount %', 'Shipping', 'Total', 'Courier', 'Tracking'],
        ...orders.map((o) => {
          const a = o.shippingAddress;
          return [
            o.orderId, dateTime(o.createdAt), o.status, PAYMENT_METHODS[o.paymentMethod], o.paymentStatus,
            `${a.firstName} ${a.lastName}`, a.phone, a.email, a.address, a.city, PROVINCES[a.province] || a.province, a.postalCode,
            o.items.map((i) => `${i.quantity} x ${i.name} (${[i.size, i.color].filter(Boolean).join(', ')})`).join('; '),
            o.subtotal, o.discountPercent, o.shipping, o.grandTotal, o.courier, o.trackingNumber,
          ];
        }),
      ]);
    } catch (err) {
      showError(err.message);
    } finally {
      setExporting(false);
    }
  };

  const counts = list.data?.statusCounts || {};
  const all = Object.values(counts).reduce((a, b) => a + b, 0);

  return (
    <>
      <PageHead title="Orders">
        <button className="btn btn--sm btn--line" onClick={exportCsv} disabled={exporting || !list.data?.total}>{exporting ? 'Exporting…' : 'Export to Excel (CSV)'}</button>
      </PageHead>

      <div className="adm-tabs" role="group" aria-label="Order status">
        <button aria-pressed={!status} onClick={() => setFilter('status', '')}>All <span>{number(all)}</span></button>
        {STATUSES.map((s) => (
          <button key={s} aria-pressed={status === s} onClick={() => setFilter('status', s)}>{titleCase(s)} <span>{number(counts[s])}</span></button>
        ))}
      </div>

      <div className="adm-filters">
        <input type="search" aria-label="Search orders" placeholder="Order number, name, phone or city" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
        <select aria-label="Payment" value={payment} onChange={(e) => setFilter('payment', e.target.value)}>
          <option value="">Any payment</option><option value="unpaid">Unpaid</option><option value="paid">Paid</option><option value="refunded">Refunded</option>
        </select>
        <label>From <input type="date" value={from} max={to || undefined} onChange={(e) => setFilter('from', e.target.value)} /></label>
        <label>To <input type="date" value={to} min={from || undefined} onChange={(e) => setFilter('to', e.target.value)} /></label>
      </div>

      <Card>
        <LoadState {...list} hasData={!!list.data} onRetry={list.reload}>
          {list.data?.orders.length ? (
            <>
              <div className="adm-table-wrap">
                <table className="adm-table adm-table--wide">
                  <thead><tr><th>Order</th><th>Customer</th><th>City</th><th>Placed</th><th>Payment</th><th>Status</th><th className="num">Total</th></tr></thead>
                  <tbody>
                    {list.data.orders.map((o) => (
                      <tr key={o._id}>
                        <td><Link to={`/admin/orders/${o._id}`}>{o.orderId}</Link></td>
                        <td>{o.shippingAddress.firstName} {o.shippingAddress.lastName}<small>{o.shippingAddress.phone}</small></td>
                        <td>{o.shippingAddress.city}</td>
                        <td>{dateTime(o.createdAt)}</td>
                        <td>{PAYMENT_METHODS[o.paymentMethod]}<small>{titleCase(o.paymentStatus)}</small></td>
                        <td><Status value={o.status} /></td>
                        <td className="num">{money(o.grandTotal)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pager {...list.data} onPage={setPage} />
            </>
          ) : <Empty><p>{all ? 'No orders match these filters.' : 'No orders yet. They appear here as soon as a customer checks out.'}</p></Empty>}
        </LoadState>
      </Card>
    </>
  );
}
