import { useState } from 'react';
import { Link } from 'react-router-dom';
import { getRequest } from '../services/apiClient';
import { Card, Empty, LoadState, PageHead, Pager, Status, date, money, number, useDelayed, useLoad } from './ui';

export default function Customers() {
  const [search, setSearch] = useState('');
  const [role, setRole] = useState('customer');
  const [sort, setSort] = useState('');
  const [page, setPage] = useState(1);
  const query = useDelayed(search);
  const list = useLoad(
    () => getRequest(`/admin/customers?${new URLSearchParams({ page, limit: 20, search: query, role, sort })}`),
    [query, role, sort, page]
  );
  const change = (setter) => (e) => { setter(e.target.value); setPage(1); };

  return (
    <>
      <PageHead title="Customers" />
      <div className="adm-filters">
        <input type="search" aria-label="Search customers" placeholder="Name or email" value={search} onChange={change(setSearch)} />
        <select aria-label="Account type" value={role} onChange={change(setRole)}><option value="customer">Customers</option><option value="admin">Admins</option></select>
        <select aria-label="Sort" value={sort} onChange={change(setSort)}><option value="">Newest first</option><option value="spent">Highest spending</option><option value="orders">Most orders</option></select>
      </div>
      <Card>
        <LoadState {...list} hasData={!!list.data} onRetry={list.reload}>
          {list.data?.customers.length ? (
            <>
              <div className="adm-table-wrap">
                <table className="adm-table adm-table--wide">
                  <thead><tr><th>Name</th><th>Joined</th><th>Last order</th><th className="num">Orders</th><th className="num">Spent</th></tr></thead>
                  <tbody>
                    {list.data.customers.map((c) => (
                      <tr key={c._id}>
                        <td><Link to={`/admin/customers/${c._id}`}>{c.name}</Link> {c.isBlocked && <Status value="blocked" />}<small>{c.email}</small></td>
                        <td>{date(c.createdAt)}</td>
                        <td>{date(c.lastOrderAt)}</td>
                        <td className="num">{number(c.orderCount)}</td>
                        <td className="num">{money(c.totalSpent)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pager {...list.data} onPage={setPage} />
            </>
          ) : <Empty><p>{query ? 'Nobody matches this search.' : 'No customers yet. They appear here when they sign up in the shop.'}</p></Empty>}
        </LoadState>
      </Card>
    </>
  );
}
