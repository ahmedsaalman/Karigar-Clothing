// src/components/LoadingSpinner.jsx

function LoadingSpinner({ message = 'Loading...' }) {
  return (
    <>
      <style>{spinnerCSS}</style>
      <div className="loading" role="status">
        <span className="loading__stage"><span className="loading__dot" /></span>
        {message && <p>{message}</p>}
      </div>
    </>
  );
}

const spinnerCSS = `
  .loading { display: grid; justify-items: center; align-content: center; gap: 16px; min-height: 340px; padding: 40px 20px; color: var(--grey-3); }
  .loading__stage { display: flex; justify-content: center; width: 72px; padding-top: 48px; border-bottom: var(--baseline) solid var(--ink); }
  .loading__dot { width: 18px; height: 18px; margin-bottom: 4px; border-radius: 50%; background: var(--red); animation: hop 900ms cubic-bezier(0.4, 0, 0.6, 1) infinite; }
`;

export default LoadingSpinner;
