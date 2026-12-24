import { useState } from 'react';
import { Link } from 'react-router-dom';
import { getRequest } from '../services/apiClient';
import { RangePicker, Stat, TrendChart } from './charts';
import { Card, Empty, LoadState, PageHead, Status, Thumb, dateTime, money, number, useLoad } from './ui';

export default function Overview() {
  const [days, setDays] = useState(30);
  const stats = useLoad(() => getRequest(`/admin/analytics?days=${days}`), [days]);
  const todo = useLoad(() => getRequest('/admin/attention'), []);
  const { current, previous, series } = stats.data || {};
  const t = todo.data;

  const tasks = t && [
    [t.pendingOrders, 'New orders to confirm', '/admin/orders?status=pending'],
    [t.toShip, 'Confirmed orders to ship', '/admin/orders?status=confirmed'],
    [t.unpaidTransfers, 'Bank, EasyPaisa or JazzCash payments to check', '/admin/orders?payment=unpaid'],
    [t.lowStockCount, 'Products low or out of stock', '/admin/products?sort=stock_asc'],
  ].filter(([n]) => n > 0);

  return (
    <>
      <PageHead title="Overview">
        <Link className="btn btn--sm" to="/admin/products/new">Add product</Link>
      </PageHead>

      <LoadState {...todo} hasData={!!t} onRetry={todo.reload}>
        {t && (tasks.length ? (
          <ul className="adm-tasks">
            {tasks.map(([n, label, to]) => (
              <li key={to}><Link to={to}><strong>{number(n)}</strong><span>{label}</span></Link></li>
            ))}
          </ul>
        ) : <p className="adm-done">You’re all caught up: no orders waiting and nothing low on stock.</p>)}
      </LoadState>

      <RangePicker value={days} onChange={setDays} />
      <LoadState {...stats} hasData={!!stats.data} onRetry={stats.reload}>
        {current && (
          <>
            <div className="adm-stats">
              <Stat label="Sales" value={money(current.revenue)} now={current.revenue} before={previous.revenue} days={stats.data.days} />
              <Stat label="Orders" value={number(current.orders)} now={current.orders} before={previous.orders} days={stats.data.days} />
              <Stat label="Average order" value={money(current.averageOrder)} now={current.averageOrder} before={previous.averageOrder} days={stats.data.days} />
              <Stat label="Visitors" value={number(current.visitors)} now={current.visitors} before={previous.visitors} days={stats.data.days} />
            </div>
            <Card title="Sales per day" note="Cancelled and returned orders are left out.">
              <TrendChart rows={series} field="revenue" label="Sales" format={money} />
            </Card>
          </>
        )}
      </LoadState>

      {t && (
        <div className="adm-cols">
          <Card title="Latest orders" action={<Link to="/admin/orders">All orders</Link>}>
            {t.recentOrders.length ? (
              <ul className="adm-list">
                {t.recentOrders.map((o) => (
                  <li key={o._id}>
                    <Link to={`/admin/orders/${o._id}`}>
                      <span><b>{o.shippingAddress.firstName} {o.shippingAddress.lastName}</b><small>{o.shippingAddress.city} · {dateTime(o.createdAt)}</small></span>
                      <span className="adm-list__end"><b>{money(o.grandTotal)}</b><Status value={o.status} /></span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : <Empty><p>No orders yet. They appear here as soon as a customer checks out.</p></Empty>}
          </Card>
          <Card title="Low stock" action={<Link to="/admin/products?sort=stock_asc">All products</Link>}>
            {t.lowStock.length ? (
              <ul className="adm-list">
                {t.lowStock.map((p) => (
                  <li key={p._id}>
                    <Link to={`/admin/products/${p._id}`}>
                      <Thumb src={p.thumbnail} size={34} />
                      <span><b>{p.name}</b></span>
                      <span className="adm-list__end"><b className={p.stockCount ? '' : 'adm-bad'}>{p.stockCount ? `${p.stockCount} left` : 'Out of stock'}</b></span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : <Empty><p>Every product has enough stock.</p></Empty>}
          </Card>
        </div>
      )}
    </>
  );
}
