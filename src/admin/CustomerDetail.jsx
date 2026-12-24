import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getRequest, patchRequest } from '../services/apiClient';
import { Stat } from './charts';
import { Card, Confirm, Empty, LoadState, PROVINCES, PageHead, Status, date, dateTime, money, number, useLoad } from './ui';

export default function CustomerDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const { showSuccess, showError } = useToast();
  const { data, reload, ...state } = useLoad(() => getRequest(`/admin/customers/${id}`), [id]);
  const [asking, setAsking] = useState(null);
  if (!data) return <LoadState {...state} hasData={false} onRetry={reload} />;

  const { customer, orders } = data;
  const kept = orders.filter((o) => !['cancelled', 'returned'].includes(o.status));
  const spent = kept.reduce((sum, o) => sum + o.grandTotal, 0);
  const addresses = [...new Map(orders.map(({ shippingAddress: a }) => [`${a.address}|${a.city}`.toLowerCase(), a])).values()];
  const isAdmin = customer.role === 'admin';

  const changes = {
    block: { title: `Block ${customer.name}?`, action: 'Block', body: { isBlocked: true }, done: 'Account blocked', text: 'They are signed out at once and can’t sign in or order until you unblock them.' },
    admin: { title: `Make ${customer.name} an admin?`, action: 'Make admin', body: { role: 'admin' }, done: 'They are now an admin', text: 'They get full access to this admin panel: orders, products, customers and settings.' },
    customer: { title: `Remove admin access from ${customer.name}?`, action: 'Remove access', body: { role: 'customer' }, done: 'Admin access removed', text: 'They keep their account but can no longer open this admin panel.' },
  };
  const apply = async (body, done) => {
    try {
      await patchRequest(`/admin/customers/${id}`, body);
      showSuccess(done);
      await reload();
    } catch (err) {
      showError(err.message);
    } finally {
      setAsking(null);
    }
  };

  return (
    <>
      <PageHead title={customer.name} back={<Link to="/admin/customers">← Customers</Link>}>
        {user.id !== customer._id && (
          <>
            <button className="btn btn--sm btn--line" onClick={() => setAsking(isAdmin ? 'customer' : 'admin')}>{isAdmin ? 'Remove admin access' : 'Make admin'}</button>
            {customer.isBlocked
              ? <button className="btn btn--sm btn--line" onClick={() => apply({ isBlocked: false }, 'Account unblocked')}>Unblock</button>
              : <button className="link" onClick={() => setAsking('block')}>Block</button>}
          </>
        )}
      </PageHead>
      <p className="adm-sub">
        {isAdmin && <Status value="admin" />} {customer.isBlocked && <Status value="blocked" />} <a href={`mailto:${customer.email}`}>{customer.email}</a> · Joined {date(customer.createdAt)} · Last sign-in {dateTime(customer.lastLoginAt)}
      </p>
      <div className="adm-stats">
        <Stat label="Orders" value={number(orders.length)} />
        <Stat label="Spent" value={money(spent)} />
        <Stat label="Average order" value={money(kept.length ? spent / kept.length : 0)} />
      </div>
      <div className="adm-cols adm-cols--wide">
        <Card title="Orders">
          {orders.length ? (
            <ul className="adm-list">
              {orders.map((o) => (
                <li key={o._id}>
                  <Link to={`/admin/orders/${o._id}`}>
                    <span><b>{o.orderId}</b><small>{dateTime(o.createdAt)}</small></span>
                    <span className="adm-list__end"><b>{money(o.grandTotal)}</b><Status value={o.status} /></span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : <Empty><p>No orders yet.</p></Empty>}
        </Card>
        <Card title="Delivery addresses">
          {addresses.length ? addresses.map((a) => (
            <address key={`${a.address}${a.city}`}>{a.address}<br />{a.city} {a.postalCode}, {PROVINCES[a.province] || a.province}<br /><a href={`tel:${a.phone}`}>{a.phone}</a></address>
          )) : <Empty><p>Saved from their first order.</p></Empty>}
        </Card>
      </div>
      {asking && (
        <Confirm title={changes[asking].title} action={changes[asking].action} onClose={() => setAsking(null)} onConfirm={() => apply(changes[asking].body, changes[asking].done)}>
          {changes[asking].text}
        </Confirm>
      )}
    </>
  );
}
