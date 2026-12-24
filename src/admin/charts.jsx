import { useEffect, useRef, useState } from 'react';
import { Empty, number } from './ui';

const HEIGHT = 240;
const PAD = { top: 14, right: 12, bottom: 26, left: 48 };

const compact = (n) =>
  n >= 10000 ? new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(n) : number(n);
const dayLabel = (iso, long) =>
  new Date(`${iso}T12:00:00`).toLocaleDateString('en-GB', { ...(long && { weekday: 'short' }), day: 'numeric', month: 'short' });

function niceMax(max) {
  if (max <= 4) return 4;
  const power = 10 ** Math.floor(Math.log10(max));
  return [1, 2, 4, 6, 8, 10].map((m) => m * power).find((m) => m >= max);
}

// One series over time. Rows: [{ date: 'YYYY-MM-DD', [field]: number }]
export function TrendChart({ rows, field, label, format = number }) {
  const box = useRef(null);
  const [width, setWidth] = useState(600);
  const [active, setActive] = useState(null);

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setWidth(Math.max(240, entry.contentRect.width)));
    observer.observe(box.current);
    return () => observer.disconnect();
  }, []);

  const last = rows.length - 1;
  const max = niceMax(Math.max(...rows.map((r) => r[field])));
  const x = (i) => PAD.left + (i / last) * (width - PAD.left - PAD.right);
  const y = (v) => HEIGHT - PAD.bottom - (v / max) * (HEIGHT - PAD.top - PAD.bottom);
  const line = rows.map((r, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(r[field]).toFixed(1)}`).join('');
  const labels = Math.min(rows.length, Math.max(2, Math.floor(width / 100)));
  const ticks = Array.from({ length: labels }, (_, i) => Math.round((i / (labels - 1)) * last));
  const at = active === null ? null : Math.min(active, last);

  const move = (e) => {
    const { left } = box.current.getBoundingClientRect();
    const ratio = (e.clientX - left - PAD.left) / (width - PAD.left - PAD.right);
    setActive(Math.min(last, Math.max(0, Math.round(ratio * last))));
  };
  const key = (e) => {
    const by = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!by) return;
    e.preventDefault();
    setActive((a) => Math.min(last, Math.max(0, (a ?? last) + by)));
  };

  return (
    <div className="adm-chart">
      <div
        ref={box} className="adm-chart__plot" tabIndex={0} role="img"
        aria-label={`${label} per day. The same numbers are in the table below.`}
        onPointerMove={move} onPointerLeave={() => setActive(null)} onKeyDown={key} onBlur={() => setActive(null)}
      >
        <svg width={width} height={HEIGHT} aria-hidden="true">
          {[0, 0.25, 0.5, 0.75, 1].map((t) => (
            <g key={t}>
              <line x1={PAD.left} x2={width - PAD.right} y1={y(max * t)} y2={y(max * t)} className="adm-chart__grid" />
              <text x={PAD.left - 8} y={y(max * t) + 4} textAnchor="end">{compact(max * t)}</text>
            </g>
          ))}
          {ticks.map((i) => (
            <text key={i} x={x(i)} y={HEIGHT - 6} textAnchor={i === 0 ? 'start' : i === last ? 'end' : 'middle'}>{dayLabel(rows[i].date)}</text>
          ))}
          <path d={`${line}L${x(last)},${y(0)}L${x(0)},${y(0)}Z`} className="adm-chart__area" />
          <path d={line} className="adm-chart__line" />
          {at !== null && (
            <g>
              <line x1={x(at)} x2={x(at)} y1={PAD.top} y2={y(0)} className="adm-chart__cross" />
              <circle cx={x(at)} cy={y(rows[at][field])} r="5" className="adm-chart__dot" />
            </g>
          )}
        </svg>
        {at !== null && (
          <div className="adm-tip" style={{ left: Math.min(width - 75, Math.max(75, x(at))), top: Math.max(0, y(rows[at][field]) - 62) }}>
            <strong>{format(rows[at][field])}</strong>
            <span>{dayLabel(rows[at].date, true)}</span>
          </div>
        )}
      </div>
      <details className="adm-chart__table">
        <summary>Show as table</summary>
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead><tr><th>Day</th><th className="num">{label}</th></tr></thead>
            <tbody>
              {[...rows].reverse().map((r) => (
                <tr key={r.date}><td>{dayLabel(r.date, true)}</td><td className="num">{format(r[field])}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}

// Ranked or ordered categories. Rows: [{ label, value }]
export function Bars({ rows, format = number, empty = 'Nothing to show for this period yet.' }) {
  const max = Math.max(0, ...rows.map((r) => r.value));
  if (!max) return <Empty><p>{empty}</p></Empty>;
  return (
    <ul className="adm-bars">
      {rows.map((r) => (
        <li key={r.label} title={`${r.label}: ${format(r.value)}`}>
          <span className="adm-bars__label">{r.label}</span>
          <span className="adm-bars__track"><i style={{ width: `${(r.value / max) * 100}%` }} /></span>
          <span className="adm-bars__value">{format(r.value)}</span>
        </li>
      ))}
    </ul>
  );
}

export function Stat({ label, value, now, before, days }) {
  let change = null;
  if (before === 0) {
    change = now ? `None in the previous ${days} days` : 'No change';
  } else if (before !== undefined) {
    const pct = Math.round(((now - before) / before) * 100);
    change = (
      <><b className={pct > 0 ? 'up' : pct < 0 ? 'down' : ''}>{pct > 0 ? '▲ ' : pct < 0 ? '▼ ' : ''}{Math.abs(pct)}%</b> vs previous {days} days</>
    );
  }
  return (
    <div className="adm-stat">
      <span className="adm-stat__label">{label}</span>
      <strong>{value}</strong>
      {change && <span className="adm-stat__change">{change}</span>}
    </div>
  );
}

const RANGES = [[7, '7 days'], [30, '30 days'], [90, '90 days'], [365, '1 year']];
export function RangePicker({ value, onChange }) {
  return (
    <div className="adm-seg" role="group" aria-label="Period">
      {RANGES.map(([days, label]) => (
        <button key={days} aria-pressed={value === days} onClick={() => onChange(days)}>{label}</button>
      ))}
    </div>
  );
}
