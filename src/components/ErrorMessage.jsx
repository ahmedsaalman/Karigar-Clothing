// src/components/ErrorMessage.jsx

import Logo from './Logo';

function ErrorMessage({ message, onRetry }) {
  return (
    <div className="wrap">
      <div className="empty" role="alert">
        <Logo variant="mark" />
        <h2>That didn't load</h2>
        <p>{message || "We couldn't load the products."} Check your connection and try again.</p>
        {onRetry && <button onClick={onRetry} className="btn">Try again</button>}
      </div>
    </div>
  );
}

export default ErrorMessage;
