import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useToast } from '../context/ToastContext';
import { getRequest, patchRequest } from '../services/apiClient';
import { Card, Confirm, Field, LoadState, PAYMENT_METHODS, PROVINCES, PageHead, Status, Thumb, dateTime, money, titleCase, useLoad } from './ui';

const ACTIONS = {
  confirmed: 'Confirm order', shipped: 'Mark as shipped',
  delivered: 'Mark as delivered', cancelled: 'Cancel order', returned: 'Mark as returned',
};
const FLOW = ['pending', 'confirmed', 'shipped', 'delivered'];
const FINAL = ['cancelled', 'returned'];

export default function OrderDetail() {
  const { id } = useParams();
  const { showSuccess, showError } = useToast();
  const { data, setData, reload, ...state } = useLoad(() => getRequest(`/orders/${id}`), [id]);
  const [form, setForm] = useState(null);
  const [asking, setAsking] = useState(null);
  const [busy, setBusy] = useState(false);
  const order = data?.order;

  // Fill the form once per order, so changing the status keeps unsaved notes
  useEffect(() => {
    if (order) setForm((f) => (f?.id === order._id ? f : { id: order._id, courier: order.courier || '', trackingNumber: order.trackingNumber || '', adminNote: order.adminNote || '' }));
  }, [order]);

  const save = async (path, body, message) => {
    setBusy(true);
    try {
      setData(await patchRequest(`/orders/${id}${path}`, body));
      showSuccess(message);
    } catch (err) {
      showError(err.message);
    } finally {
      setBusy(false);
      setAsking(null);
    }
  };
  const move = (status) => save('/status', { status }, `Order is now ${status}`);

  if (!order) return <LoadState {...state} hasData={false} onRetry={reload} />;

  const a = order.shippingAddress;
  const next = data.nextStatuses;
  const main = next.find((s) => FLOW.indexOf(s) === FLOW.indexOf(order.status) + 1 && !FINAL.includes(s));
  const others = next.filter((s) => s !== main);
  const discount = order.subtotal + order.shipping - order.grandTotal;

  return (
    <>
      <PageHead title={`Order ${order.orderId}`} back={<Link to="/admin/orders">← Orders</Link>}>
        <button className="btn btn--sm btn--line" onClick={() => window.print()}>Print</button>
        {main && <button className="btn btn--sm" disabled={busy} onClick={() => move(main)}>{ACTIONS[main]}</button>}
      </PageHead>
      <p className="adm-sub"><Status value={order.status} /> <Status value={order.paymentStatus} /> Placed {dateTime(order.createdAt)}</p>

      <div className="adm-cols adm-cols--wide">
        <div>
          <Card title="Items">
            <ul className="adm-list">
              {order.items.map((i) => (
                <li key={i._id}>
                  <div>
                    <Thumb src={i.image} />
                    <span><b>{i.name}</b><small>Size {i.size}{i.color && ` · ${i.color}`} · {i.quantity} × {money(i.price)}</small></span>
                    <span className="adm-list__end"><b>{money(i.price * i.quantity)}</b></span>
                  </div>
                </li>
              ))}
            </ul>
            <dl className="adm-totals">
              <div><dt>Subtotal</dt><dd>{money(order.subtotal)}</dd></div>
              {discount > 0 && <div><dt>Discount ({order.discountCode}, {order.discountPercent}%)</dt><dd>−{money(discount)}</dd></div>}
              <div><dt>Shipping</dt><dd>{order.shipping ? money(order.shipping) : 'Free'}</dd></div>
              <div className="is-total"><dt>Total</dt><dd>{money(order.grandTotal)}</dd></div>
            </dl>
          </Card>

          {form && (
            <Card title="Delivery and notes" className="adm-noprint">
              <form className="adm-form" onSubmit={(e) => { e.preventDefault(); const { id: _id, ...details } = form; save('', details, 'Details saved'); }}>
                <Field label="Courier"><input name="courier" maxLength={100} value={form.courier} onChange={(e) => setForm({ ...form, courier: e.target.value })} placeholder="TCS, Leopards…" /></Field>
                <Field label="Tracking number" hint="The customer sees this on their orders page."><input name="trackingNumber" maxLength={100} value={form.trackingNumber} onChange={(e) => setForm({ ...form, trackingNumber: e.target.value })} /></Field>
                <Field label="Private note" hint="Only admins can see this." className="is-full"><textarea name="adminNote" rows={3} maxLength={2000} value={form.adminNote} onChange={(e) => setForm({ ...form, adminNote: e.target.value })} /></Field>
                <button className="btn btn--sm btn--line" disabled={busy}>Save details</button>
              </form>
            </Card>
          )}
        </div>

        <div>
          <Card title="Deliver to">
            <address>
              <b>{a.firstName} {a.lastName}</b><br />{a.address}<br />{a.city} {a.postalCode}<br />{PROVINCES[a.province] || a.province}
            </address>
            <p className="adm-contact"><a href={`tel:${a.phone}`}>{a.phone}</a><br /><a href={`mailto:${a.email}`}>{a.email}</a></p>
            {order.orderNotes && <p className="adm-note"><b>Customer’s note:</b> {order.orderNotes}</p>}
            {order.user
              ? <Link className="adm-noprint" to={`/admin/customers/${order.user._id}`}>View customer</Link>
              : <p className="adm-noprint">Ordered without an account</p>}
          </Card>
          <Card title="Payment">
            <p>{PAYMENT_METHODS[order.paymentMethod]}</p>
            <Field label="Payment status" className="adm-noprint">
              <select name="paymentStatus" value={order.paymentStatus} disabled={busy} onChange={(e) => save('', { paymentStatus: e.target.value }, 'Payment status saved')}>
                <option value="unpaid">Unpaid</option><option value="paid">Paid</option><option value="refunded">Refunded</option>
              </select>
            </Field>
          </Card>
          <Card title="Progress" className="adm-noprint">
            <ol className="adm-timeline">
              {(order.statusHistory || []).map((h, i) => <li key={i}><b>{titleCase(h.status)}</b><small>{dateTime(h.at)}</small></li>)}
            </ol>
            <div className="adm-stack">
              {others.map((s) => (
                <button key={s} className={FINAL.includes(s) ? 'link' : 'btn btn--sm btn--line'} disabled={busy}
                  onClick={() => (FINAL.includes(s) ? setAsking(s) : move(s))}>{FINAL.includes(s) ? ACTIONS[s] : `Move back to ${s}`}</button>
              ))}
              {!next.length && <p>This order is closed and its items are back in stock.</p>}
            </div>
          </Card>
        </div>
      </div>

      {asking && (
        <Confirm title={`${ACTIONS[asking]}?`} action={ACTIONS[asking]} onConfirm={() => move(asking)} onClose={() => setAsking(null)}>
          The items go back into stock. This can’t be undone.
        </Confirm>
      )}
    </>
  );
}
