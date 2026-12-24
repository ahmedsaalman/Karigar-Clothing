import { useState } from 'react';
import { useToast } from '../context/ToastContext';
import { deleteRequest, getRequest, postRequest, putRequest } from '../services/apiClient';
import { Card, Confirm, Empty, Field, LoadState, PageHead, Status, date, number, useLoad } from './ui';

const BLANK = { code: '', discountPercent: '10', expires: '', usageLimit: '' };
const stateOf = (d) => {
  if (!d.isActive) return 'off';
  if (d.expiresAt && new Date(d.expiresAt) < new Date()) return 'expired';
  if (d.usageLimit !== null && d.usageCount >= d.usageLimit) return 'used up';
  return 'active';
};

export default function Discounts() {
  const { showSuccess, showError } = useToast();
  const list = useLoad(() => getRequest('/discounts'), []);
  const [form, setForm] = useState(BLANK);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);
  const text = (key) => ({ name: key, value: form[key], onChange: (e) => setForm({ ...form, [key]: e.target.value }) });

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
    const ok = await run(() => postRequest('/discounts', {
      code: form.code.trim(),
      discountPercent: Number(form.discountPercent),
      // The code works until the end of the chosen day
      expiresAt: form.expires ? new Date(`${form.expires}T23:59:59`).toISOString() : null,
      usageLimit: form.usageLimit ? Number(form.usageLimit) : null,
    }), `${form.code.toUpperCase()} is ready to use`);
    if (ok) setForm(BLANK);
  };

  return (
    <>
      <PageHead title="Discounts" />
      <Card title="New discount code">
        <form className="adm-form adm-form--four" onSubmit={add}>
          <Field label="Code"><input required maxLength={30} pattern="[A-Za-z0-9_\-]+" title="Letters and numbers only" style={{ textTransform: 'uppercase' }} placeholder="EID20" {...text('code')} /></Field>
          <Field label="Percent off"><input type="number" required min="1" max="100" {...text('discountPercent')} /></Field>
          <Field label="Last day" hint="Empty: never ends"><input type="date" min={new Date().toLocaleDateString('en-CA')} {...text('expires')} /></Field>
          <Field label="Total uses" hint="Empty: no limit"><input type="number" min="1" {...text('usageLimit')} /></Field>
          <button className="btn btn--sm" disabled={busy}>Create code</button>
        </form>
      </Card>
      <Card title="All codes">
        <LoadState {...list} hasData={!!list.data} onRetry={list.reload}>
          {list.data?.discounts.length ? (
            <div className="adm-table-wrap">
              <table className="adm-table adm-table--wide">
                <thead><tr><th>Code</th><th className="num">Off</th><th className="num">Used</th><th>Last day</th><th>Status</th><th><span className="adm-sr">Actions</span></th></tr></thead>
                <tbody>
                  {list.data.discounts.map((d) => (
                    <tr key={d._id}>
                      <td><b>{d.code}</b></td>
                      <td className="num">{d.discountPercent}%</td>
                      <td className="num">{number(d.usageCount)}{d.usageLimit !== null && ` of ${number(d.usageLimit)}`}</td>
                      <td>{d.expiresAt ? date(d.expiresAt) : 'Never ends'}</td>
                      <td><Status value={stateOf(d)} /></td>
                      <td className="adm-row-actions">
                        <button className="btn btn--sm btn--line" disabled={busy} onClick={() => run(() => putRequest(`/admin/discounts/${d._id}`, { isActive: !d.isActive }), `${d.code} turned ${d.isActive ? 'off' : 'on'}`)}>{d.isActive ? 'Turn off' : 'Turn on'}</button>
                        <button className="link" disabled={busy} onClick={() => setDeleting(d)}>Delete</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <Empty><p>No discount codes yet.</p></Empty>}
        </LoadState>
      </Card>
      {deleting && (
        <Confirm title={`Delete ${deleting.code}?`} action="Delete code" onClose={() => setDeleting(null)}
          onConfirm={async () => { await run(() => deleteRequest(`/admin/discounts/${deleting._id}`), `${deleting.code} deleted`); setDeleting(null); }}>
          Customers can no longer use it. Past orders keep their discount.
        </Confirm>
      )}
    </>
  );
}
