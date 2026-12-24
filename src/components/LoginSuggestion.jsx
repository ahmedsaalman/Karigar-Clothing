// src/components/LoginSuggestion.jsx
// Popup that suggests logging in before checkout. Guests can close it and order anyway.

import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';

// Asked once per visit, so it never nags
let wasShown = false;

function LoginSuggestion() {
  const [open, setOpen] = useState(!wasShown);
  const ref = useRef(null);
  const location = useLocation();

  // A native dialog: Escape closes it and focus stays inside
  useEffect(() => {
    if (ref.current && !ref.current.open) ref.current.showModal();
  }, []);

  const close = () => {
    wasShown = true;
    setOpen(false);
  };

  if (!open) return null;

  return (
    <>
      <style>{suggestCSS}</style>
      <dialog ref={ref} className="suggest" aria-labelledby="suggest-title" onClose={close}>
        <h2 id="suggest-title">Log in before you order?</h2>
        <p>With an account you can follow your order here and use discount codes. You can also order without one.</p>
        <div className="suggest__actions">
          <Link to="/login" state={{ from: location }} className="btn" onClick={close}>Log in</Link>
          <button type="button" className="btn btn--line" onClick={close}>Continue as guest</button>
        </div>
      </dialog>
    </>
  );
}

const suggestCSS = `
  .suggest { margin: auto; width: min(480px, calc(100vw - 32px)); padding: clamp(22px, 5vw, 32px); border: 0; border-bottom: var(--baseline) solid var(--ink); border-radius: var(--cut-md); background: var(--white); color: var(--ink); box-shadow: var(--shadow-float); }
  .suggest::backdrop { background: var(--ink); opacity: 0.55; }
  .suggest h2 { font-size: var(--text-xl); }
  .suggest p { margin: 10px 0 22px; color: var(--grey-3); }
  .suggest__actions { display: flex; flex-wrap: wrap; gap: 10px; }
  @media (max-width: 480px) { .suggest__actions .btn { width: 100%; } }
`;

export default LoginSuggestion;
