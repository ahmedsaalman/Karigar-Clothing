// src/components/Badge.jsx

const BADGES = {
  sale: { label: 'Sale', className: 'tag tag--red' },
  new: { label: 'New', className: 'tag' },
  bestseller: { label: 'Best seller', className: 'tag' },
  premium: { label: 'Premium', className: 'tag' },
  featured: { label: 'Featured', className: 'tag' },
};

function Badge({ type }) {
  const badge = BADGES[type];
  if (!badge) return null;
  return <span className={badge.className}>{badge.label}</span>;
}

export default Badge;
