// src/components/PriceDisplay.jsx

const formatter = new Intl.NumberFormat('en-PK', {
  style: 'currency',
  currency: 'PKR',
  minimumFractionDigits: 0,
});

export const formatPrice = amount => formatter.format(amount);

function PriceDisplay({ price, originalPrice, large = false }) {
  const hasDiscount = originalPrice > price;

  return (
    <p className={`price ${large ? 'price--lg' : ''}`}>
      <strong>{formatPrice(price)}</strong>
      {hasDiscount && (
        <>
          <s><span className="visually-hidden">Was </span>{formatPrice(originalPrice)}</s>
          <em>Save {Math.round(((originalPrice - price) / originalPrice) * 100)}%</em>
        </>
      )}
    </p>
  );
}

export default PriceDisplay;
