import { Link, useSearchParams } from 'react-router-dom';
import { getRequest } from '../services/apiClient';
import { Bars, RangePicker, Stat, TrendChart } from './charts';
import { Card, Empty, LoadState, PAYMENT_METHODS, PROVINCES, PageHead, Thumb, money, number, titleCase, useLoad } from './ui';

const TABS = [['sales', 'Sales and orders'], ['products', 'Products'], ['customers', 'Customers'], ['addresses', 'Addresses'], ['visitors', 'Visitors']];
const STATUSES = ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled', 'returned'];
const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const percent = (part, whole) => (whole ? `${Math.round((part / whole) * 1000) / 10}%` : '–');
const lookup = (rows) => Object.fromEntries(rows.map((r) => [r._id, r.count]));

function Sales({ d }) {
  const statuses = lookup(d.orders.statuses);
  const weekdays = lookup(d.orders.weekdays);
  const { current: c, previous: p, days } = d;
  return (
    <>
      <div className="adm-stats">
        <Stat label="Sales" value={money(c.revenue)} now={c.revenue} before={p.revenue} days={days} />
        <Stat label="Orders" value={number(c.orders)} now={c.orders} before={p.orders} days={days} />
        <Stat label="Average order" value={money(c.averageOrder)} now={c.averageOrder} before={p.averageOrder} days={days} />
        <Stat label="Pieces sold" value={number(c.units)} now={c.units} before={p.units} days={days} />
      </div>
      <Card title="Sales per day" note="Cancelled and returned orders are left out."><TrendChart rows={d.series} field="revenue" label="Sales" format={money} /></Card>
      <Card title="Orders per day" note="All orders, including cancelled ones."><TrendChart rows={d.series} field="orders" label="Orders" /></Card>
      <div className="adm-cols adm-cols--three">
        <Card title="Orders by status"><Bars rows={STATUSES.map((s) => ({ label: titleCase(s), value: statuses[s] || 0 }))} /></Card>
        <Card title="Orders by weekday"><Bars rows={WEEKDAYS.map((label, i) => ({ label, value: weekdays[i + 1] || 0 }))} /></Card>
        <Card title="Payment methods"><Bars rows={d.orders.payments.map((r) => ({ label: PAYMENT_METHODS[r._id], value: r.count }))} /></Card>
      </div>
    </>
  );
}

function ProductsTab({ d }) {
  const { top, categories, sizes, mostViewed } = d.products;
  return (
    <>
      <div className="adm-cols">
        <Card title="Best sellers">
          {top.length ? (
            <div className="adm-table-wrap">
              <table className="adm-table">
                <thead><tr><th>Product</th><th className="num">Sold</th><th className="num">Sales</th></tr></thead>
                <tbody>{top.map((r) => (
                  <tr key={r._id}><td><Link className="adm-product" to={`/admin/products/${r._id}`}><Thumb src={r.image} size={34} /><span>{r.name}</span></Link></td><td className="num">{number(r.units)}</td><td className="num">{money(r.revenue)}</td></tr>
                ))}</tbody>
              </table>
            </div>
          ) : <Empty><p>Nothing sold in this period yet.</p></Empty>}
        </Card>
        <Card title="Most viewed" note="People who opened the product, and how many of them added it to their cart.">
          {mostViewed.length ? (
            <div className="adm-table-wrap">
              <table className="adm-table">
                <thead><tr><th>Product</th><th className="num">Viewers</th><th className="num">Added to cart</th></tr></thead>
                <tbody>{mostViewed.map((r) => (
                  <tr key={r._id}><td><Link to={`/admin/products/${r._id}`}>{r.name}</Link></td><td className="num">{number(r.viewers)}</td><td className="num">{number(r.addedToCart)}</td></tr>
                ))}</tbody>
              </table>
            </div>
          ) : <Empty><p>No product views in this period yet.</p></Empty>}
        </Card>
      </div>
      <div className="adm-cols">
        <Card title="Sales by category" note="Before discounts and shipping."><Bars format={money} rows={categories.map((r) => ({ label: titleCase(r._id), value: r.revenue }))} /></Card>
        <Card title="Pieces sold by size"><Bars rows={sizes.map((r) => ({ label: r._id, value: r.units }))} /></Card>
      </div>
    </>
  );
}

function CustomersTab({ d }) {
  const { customers: c, current, previous, days } = d;
  return (
    <>
      <div className="adm-stats">
        <Stat label="All customers" value={number(c.total)} />
        <Stat label="New sign-ups" value={number(current.newCustomers)} now={current.newCustomers} before={previous.newCustomers} days={days} />
        <Stat label="Customers who bought" value={number(c.buyers)} />
        <Stat label="Came back to buy again" value={percent(c.returning, c.buyers)} />
      </div>
      <Card title="New sign-ups per day"><TrendChart rows={d.series} field="signups" label="Sign-ups" /></Card>
      <div className="adm-cols">
        <Card title="Top customers">
          {c.top.length ? (
            <div className="adm-table-wrap">
              <table className="adm-table">
                <thead><tr><th>Customer</th><th className="num">Orders</th><th className="num">Spent</th></tr></thead>
                <tbody>{c.top.map((r) => (
                  <tr key={r.buyer}><td>{r._id ? <Link to={`/admin/customers/${r._id}`}>{r.name}</Link> : `${r.name} (no account)`}<small>{r.email}</small></td><td className="num">{number(r.orders)}</td><td className="num">{money(r.spent)}</td></tr>
                ))}</tbody>
              </table>
            </div>
          ) : <Empty><p>Nobody has bought in this period yet.</p></Empty>}
        </Card>
        <Card title="First-time and returning buyers"><Bars rows={[{ label: 'First-time', value: c.firstTime }, { label: 'Returning', value: c.returning }]} /></Card>
      </div>
    </>
  );
}

function AddressesTab({ d }) {
  const { cities, provinces, postalCodes } = d.addresses;
  return (
    <>
      <div className="adm-cols">
        <Card title="Orders by province"><Bars rows={provinces.map((r) => ({ label: PROVINCES[r._id] || titleCase(r._id), value: r.orders }))} /></Card>
        <Card title="Orders by postal code" note="The 10 busiest delivery areas."><Bars rows={postalCodes.map((r) => ({ label: r._id, value: r.orders }))} /></Card>
      </div>
      <Card title="Cities" note="Where your orders go. Cancelled and returned orders are left out.">
        {cities.length ? (
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead><tr><th>City</th><th className="num">Orders</th><th className="num">Customers</th><th className="num">Average order</th><th className="num">Sales</th></tr></thead>
              <tbody>{cities.map((r) => (
                <tr key={r._id}><td>{titleCase(r._id)}</td><td className="num">{number(r.orders)}</td><td className="num">{number(r.customers)}</td><td className="num">{money(r.averageOrder)}</td><td className="num">{money(r.revenue)}</td></tr>
              ))}</tbody>
            </table>
          </div>
        ) : <Empty><p>No deliveries in this period yet.</p></Empty>}
      </Card>
    </>
  );
}

function VisitorsTab({ d }) {
  const { traffic: t, current, previous, days, customers } = d;
  const steps = lookup(t.steps);
  return (
    <>
      <div className="adm-stats">
        <Stat label="Visitors" value={number(current.visitors)} now={current.visitors} before={previous.visitors} days={days} />
        <Stat label="Pages viewed" value={number(t.pageViews)} />
        <Stat label="Visitors who bought" value={percent(Math.min(customers.buyers, current.visitors), current.visitors)} />
      </div>
      <Card title="Visitors per day" note="Counted per browser, without names or IP addresses. Admins are not counted."><TrendChart rows={d.series} field="visitors" label="Visitors" /></Card>
      <div className="adm-cols">
        <Card title="From visit to order" note="How many people reach each step.">
          <Bars rows={[
            { label: 'Visited the shop', value: current.visitors },
            { label: 'Opened a product', value: steps.product || 0 },
            { label: 'Added to cart', value: steps.cart || 0 },
            { label: 'Started checkout', value: steps.checkout || 0 },
            { label: 'Ordered', value: customers.buyers },
          ]} />
        </Card>
        <Card title="Where visitors come from"><Bars rows={t.sources.map((r) => ({ label: r._id, value: r.count }))} /></Card>
        <Card title="Devices"><Bars rows={t.devices.map((r) => ({ label: titleCase(r._id), value: r.count }))} /></Card>
        <Card title="Most visited pages"><Bars rows={t.pages.map((r) => ({ label: r._id === '/' ? 'Home' : r._id, value: r.count }))} /></Card>
      </div>
    </>
  );
}

const VIEWS = { sales: Sales, products: ProductsTab, customers: CustomersTab, addresses: AddressesTab, visitors: VisitorsTab };

export default function Analytics() {
  const [params, setParams] = useSearchParams();
  const tab = VIEWS[params.get('tab')] ? params.get('tab') : 'sales';
  const days = Number(params.get('days')) || 30;
  const set = (key, value) => setParams((p) => { p.set(key, value); return p; }, { replace: true });
  const stats = useLoad(() => getRequest(`/admin/analytics?days=${days}`), [days]);
  const View = VIEWS[tab];

  return (
    <>
      <PageHead title="Analytics"><RangePicker value={days} onChange={(v) => set('days', v)} /></PageHead>
      <div className="adm-tabs" role="group" aria-label="Report">
        {TABS.map(([key, label]) => <button key={key} aria-pressed={tab === key} onClick={() => set('tab', key)}>{label}</button>)}
      </div>
      <LoadState {...stats} hasData={!!stats.data} onRetry={stats.reload}>{stats.data && <View d={stats.data} />}</LoadState>
    </>
  );
}
