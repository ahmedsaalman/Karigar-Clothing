import { useCallback, useEffect, useRef, useState } from 'react';
import LogoLoader from '../components/LogoLoader';
import { getAssetUrl } from '../services/apiClient';

export const money = (n) => `Rs ${Math.round(n || 0).toLocaleString('en-PK')}`;
export const number = (n) => (n || 0).toLocaleString('en-PK');
export const plural = (n, word) => `${number(n)} ${word}${n === 1 ? '' : 's'}`;
export const date = (d) =>
  d ? new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '–';
export const dateTime = (d) =>
  d ? `${date(d)}, ${new Date(d).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}` : '–';
export const titleCase = (s) => String(s || '').replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

export const PAYMENT_METHODS = { cod: 'Cash on delivery', bank: 'Bank transfer', easypaisa: 'EasyPaisa' };
export const PROVINCES = {
  sindh: 'Sindh', punjab: 'Punjab', kpk: 'Khyber Pakhtunkhwa', balochistan: 'Balochistan',
  islamabad: 'Islamabad', gilgit: 'Gilgit-Baltistan', ajk: 'Azad Kashmir',
};

// Loads data and keeps the previous result on screen while reloading
export function useLoad(load, deps) {
  const [state, setState] = useState({ data: null, error: null, loading: true });
  const latest = useRef(0);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const run = useCallback(load, deps);
  const reload = useCallback(async () => {
    const id = ++latest.current;
    setState((s) => ({ ...s, loading: true, error: null }));
    try {
      const data = await run();
      if (id === latest.current) setState({ data, error: null, loading: false });
    } catch (error) {
      if (id === latest.current) setState((s) => ({ ...s, error: error.message, loading: false }));
    }
  }, [run]);

  useEffect(() => {
    reload();
    return () => { latest.current += 1; };
  }, [reload]);

  const setData = useCallback((data) => setState((s) => ({ ...s, data })), []);
  return { ...state, reload, setData };
}

export function useDelayed(value, ms = 300) {
  const [delayed, setDelayed] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDelayed(value), ms);
    return () => clearTimeout(timer);
  }, [value, ms]);
  return delayed;
}

export function PageHead({ title, back, children }) {
  return (
    <header className="adm-head">
      <div>
        {back}
        <h1>{title}</h1>
      </div>
      <div className="adm-head__actions">{children}</div>
    </header>
  );
}

export function Card({ title, note, action, children, className = '' }) {
  return (
    <section className={`adm-card ${className}`}>
      {title && (
        <div className="adm-card__head">
          <div>
            <h2>{title}</h2>
            {note && <p>{note}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function LoadState({ loading, error, onRetry, hasData, loader, children }) {
  if (error) {
    return (
      <div className="adm-empty" role="alert">
        <p>{error}</p>
        <button className="btn btn--sm btn--line" onClick={onRetry}>Try again</button>
      </div>
    );
  }
  if (!hasData) return <LogoLoader type={loader} />;
  return <div className={loading ? 'adm-busy' : ''} aria-busy={loading}>{children}</div>;
}

export const Empty = ({ children }) => <div className="adm-empty">{children}</div>;

// The theme has no green or amber: red asks for attention, ink is on track, grey is closed
const TONES = {
  pending: 'red', unpaid: 'red', blocked: 'red',
  confirmed: 'line', shipped: 'line', admin: 'line',
  delivered: 'ink', paid: 'ink', active: 'ink',
};
export const Status = ({ value }) => (
  <span className={`adm-status adm-status--${TONES[value] || 'grey'}`}>{titleCase(value)}</span>
);

export function Thumb({ src, size = 44 }) {
  return (
    <span className="adm-thumb" style={{ width: size, height: size * 1.2 }}>
      {src && <img src={getAssetUrl(src)} alt="" loading="lazy" onError={(e) => { e.currentTarget.hidden = true; }} />}
    </span>
  );
}

export function Pager({ page, limit, total, onPage }) {
  const pages = Math.max(1, Math.ceil(total / limit));
  if (total === 0) return null;
  return (
    <div className="adm-pager">
      <span>{number((page - 1) * limit + 1)}–{number(Math.min(page * limit, total))} of {number(total)}</span>
      <div>
        <button className="btn btn--sm btn--line" disabled={page <= 1} onClick={() => onPage(page - 1)}>Previous</button>
        <button className="btn btn--sm btn--line" disabled={page >= pages} onClick={() => onPage(page + 1)}>Next</button>
      </div>
    </div>
  );
}

// A native dialog: Escape closes it and focus stays inside
export function Confirm({ title, children, action, onConfirm, onClose }) {
  const ref = useRef(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (!ref.current.open) ref.current.showModal(); }, []);
  const confirm = async () => {
    setBusy(true);
    try { await onConfirm(); } finally { setBusy(false); }
  };
  return (
    <dialog ref={ref} className="adm-dialog" onClose={onClose}>
      <h2>{title}</h2>
      <p>{children}</p>
      <div className="adm-dialog__actions">
        <button className="btn btn--sm btn--line" onClick={() => ref.current.close()}>Go back</button>
        <button className="btn btn--sm" disabled={busy} onClick={confirm}>{action}</button>
      </div>
    </dialog>
  );
}

export function Field({ label, hint, error, children, className = '' }) {
  return (
    <label className={`adm-field ${className}`}>
      <span className="adm-field__label">{label}</span>
      {children}
      {error ? <span className="adm-field__error">{error}</span> : hint && <span className="adm-field__hint">{hint}</span>}
    </label>
  );
}

// Customer text can start with = + - @, which a spreadsheet would run as a formula
const csvCell = (value) => {
  let text = String(value ?? '');
  if (typeof value !== 'number' && /^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
};
export function downloadCsv(filename, rows) {
  const csv = `\uFEFF${rows.map((row) => row.map(csvCell).join(',')).join('\r\n')}`;
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
