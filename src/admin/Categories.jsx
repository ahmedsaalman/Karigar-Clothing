import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useToast } from '../context/ToastContext';
import { deleteRequest, getRequest, postRequest } from '../services/apiClient';
import { Card, Field, LoadState, PageHead, plural, useLoad } from './ui';

export default function Categories() {
  const { showSuccess, showError } = useToast();
  const list = useLoad(() => getRequest('/admin/categories'), []);
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);

  const run = async (action, message) => {
    setBusy(true);
    try {
      await action();
      showSuccess(message);
      await list.reload();
      return true;
    } catch (err) {
      showError(err.message);
      return false;
    } finally {
      setBusy(false);
    }
  };
  const add = async (e) => {
    e.preventDefault();
    if (await run(() => postRequest('/admin/categories', { name }), `${name} added`)) setName('');
  };

  return (
    <>
      <PageHead title="Categories" />
      <Card title="Add a category" note="It shows up as a filter in the shop once it has a product.">
        <form className="adm-inline" onSubmit={add}>
          <Field label="Name"><input name="name" required maxLength={40} value={name} onChange={(e) => setName(e.target.value)} placeholder="Eid collection" /></Field>
          <button className="btn btn--sm" disabled={busy || !name.trim()}>Add category</button>
        </form>
      </Card>
      <Card title="All categories">
        <LoadState {...list} hasData={!!list.data} onRetry={list.reload}>
          <ul className="adm-list">
            {list.data?.categories.map((c) => (
              <li key={c._id}>
                <div>
                  <span><b>{c.name}</b><small><Link to={`/admin/products?category=${c.slug}`}>{plural(c.productCount, 'product')}</Link></small></span>
                  <span className="adm-list__end">
                    {c.productCount === 0 && <button className="link" disabled={busy} onClick={() => run(() => deleteRequest(`/admin/categories/${c._id}`), `${c.name} deleted`)}>Delete</button>}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </LoadState>
      </Card>
    </>
  );
}
