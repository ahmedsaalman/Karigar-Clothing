// src/pages/MyOrdersPage.jsx

import { Link } from 'react-router-dom';
import ErrorMessage from '../components/ErrorMessage';
import LazyImage from '../components/LazyImage';
import LoadingSpinner from '../components/LoadingSpinner';
import Logo from '../components/Logo';
import PaymentDetails from '../components/PaymentDetails';
import { formatPrice } from '../components/PriceDisplay';
import withAuthGuard from '../components/withAuthGuard';
import useFetch from '../hooks/useFetch';
import { getAssetUrl } from '../services/apiClient';
import { getMyOrders } from '../services/orderService';
import { useStore } from '../services/storeService';

const STATUS_TEXT = {
  pending: 'Received', confirmed: 'Confirmed', shipped: 'On its way',
  delivered: 'Delivered', cancelled: 'Cancelled', returned: 'Returned',
};
const CLOSED = ['cancelled', 'returned'];
const formatDate = d => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

function MyOrdersPage() {
  const { data: orders, isLoading, error, refetch } = useFetch(getMyOrders);
  const store = useStore();

  if (isLoading) return <LoadingSpinner message="Loading your orders..." />;
  if (error) return <ErrorMessage message={error} onRetry={refetch} />;

  if (orders.length === 0) {
    return (
      <div className="wrap page">
        <div className="empty">
          <Logo variant="mark" />
          <h1>No orders yet</h1>
          <p>When you place an order, you can follow it here.</p>
          <Link to="/products" className="btn">Shop all shirts</Link>
        </div>
      </div>
    );
  }

  return (
    <>
      <style>{ordersCSS}</style>
      <div className="wrap page">
        <div className="page-head"><h1>My orders</h1></div>
        <div className="mo">
          {orders.map(order => (
            <section key={order._id} className="panel">
              <div className="mo__head">
                <div>
                  <h2>{order.orderId}</h2>
                  <p className="hint">{formatDate(order.createdAt)}</p>
                </div>
                <span className={`tag ${CLOSED.includes(order.status) ? 'tag--grey' : 'tag--ink'}`}>{STATUS_TEXT[order.status]}</span>
              </div>
              <ul className="mo__items">
                {order.items.map(item => (
                  <li key={item._id}>
                    <span className="mo__photo"><LazyImage src={getAssetUrl(item.image)} alt="" /></span>
                    <span className="mo__name">
                      <strong>{item.name}</strong>
                      <span className="hint">Size {item.size}, {item.color && `${item.color}, `}quantity {item.quantity}</span>
                    </span>
                    <span>{formatPrice(item.price * item.quantity)}</span>
                  </li>
                ))}
              </ul>
              {order.trackingNumber && <p className="mo__track">Tracking number: {order.courier} <strong>{order.trackingNumber}</strong></p>}
              {order.paymentStatus === 'unpaid' && !CLOSED.includes(order.status) && <PaymentDetails method={order.paymentMethod} store={store} />}
              <div className="rows"><div className="rows__total"><span>Total</span><span>{formatPrice(order.grandTotal)}</span></div></div>
            </section>
          ))}
        </div>
      </div>
    </>
  );
}

const ordersCSS = `
  .mo { display: grid; gap: 20px; max-width: 820px; }
  .mo__head { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; }
  .mo__head h2 { font-size: var(--text-xl); }
  .mo__items { display: grid; gap: 14px; margin: 20px 0; }
  .mo__items li { display: flex; align-items: center; gap: 14px; font-variant-numeric: tabular-nums; }
  .mo__photo { position: relative; flex: none; width: 52px; height: 64px; overflow: hidden; border-radius: var(--cut-sm); }
  .mo__photo img { width: 100%; height: 100%; object-fit: cover; }
  .mo__name { flex: 1; min-width: 0; display: grid; line-height: 1.3; }
  .mo__track { margin-bottom: 16px; }
`;

export default withAuthGuard(MyOrdersPage);
