// src/components/StatsBar.jsx

import { useEffect, useRef, useState } from 'react';

function useCountUp(target, duration = 1800, start = false) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (!start) return;
    let startTime = null;
    const step = (timestamp) => {
      if (!startTime) startTime = timestamp;
      const progress = Math.min((timestamp - startTime) / duration, 1);
      const ease = 1 - Math.pow(1 - progress, 3); // ease-out cubic
      setCount(Math.floor(ease * target));
      if (progress < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }, [target, duration, start]);
  return count;
}

function StatItem({ value, label, suffix = '', index }) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);
  const count = useCountUp(value, 1800, visible);

  useEffect(() => {
    const obs = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) { setVisible(true); obs.disconnect(); } },
      { threshold: 0.3 }
    );
    if (ref.current) obs.observe(ref.current);
    return () => obs.disconnect();
  }, []);

  return (
    <>
      <style>{statCSS}</style>
      <div
        ref={ref}
        className="stat-item"
        style={{ animationDelay: `${index * 100}ms` }}
      >
        <p className="stat-value">
          {count.toLocaleString()}<span className="stat-suffix">{suffix}</span>
        </p>
        <p className="stat-label">{label}</p>
      </div>
    </>
  );
}

function StatsBar({
  products = 0,
  happyCustomers = 0,
  yearsOfCraft = 0,
  citiesDelivered = 0,
}) {
  const stats = [
    { label: 'Curated Products', value: products, suffix: '+' },
    { label: 'Happy Customers', value: happyCustomers, suffix: '+' },
    { label: 'Years of Craft', value: yearsOfCraft, suffix: '' },
    { label: 'Cities Delivered', value: citiesDelivered, suffix: '+' },
  ];

  return (
    <section className="statsbar">
      <div className="statsbar__inner">
        {stats.map((item, i) => (
          <StatItem
            key={item.label}
            value={item.value}
            label={item.label}
            suffix={item.suffix}
            index={i}
          />
        ))}
      </div>
    </section>
  );
}

const statCSS = `
  .statsbar__inner { max-width: var(--container); margin: 0 auto; display: grid; grid-template-columns: repeat(2, 1fr); border-top: var(--baseline) solid var(--ink); }
  @media (min-width: 900px) { .statsbar__inner { grid-template-columns: repeat(4, 1fr); } }
  .stat-item { padding: 18px 12px 24px 0; }
  .stat-value { font-family: var(--font-display); font-size: var(--text-3xl); font-weight: 750; line-height: 1; font-variant-numeric: tabular-nums; }
  .stat-suffix { color: var(--red); }
  .stat-label { margin-top: 6px; color: var(--grey-3); }
`;

export default StatsBar;
