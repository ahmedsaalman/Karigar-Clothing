// src/components/SectionTitle.jsx

function SectionTitle({ title, subtitle }) {
  return (
    <div className="page-head">
      <div>
        <h2>{title}</h2>
        {subtitle && <p>{subtitle}</p>}
      </div>
    </div>
  );
}

export default SectionTitle;
