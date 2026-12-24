// src/components/Toast.jsx

import { useToast } from '../context/ToastContext';
import Icon from './Icon';

function Toast() {
  const { toasts, removeToast } = useToast();

  return (
    <>
      <style>{toastCSS}</style>
      <div className="toasts" role="status" aria-live="polite">
        {toasts.map(toast => (
          <div key={toast.id} className={`toast toast--${toast.type}`}>
            <Icon name={toast.type === 'error' ? 'alert' : 'check'} size={20} strokeWidth={2.4} />
            <p>{toast.message}</p>
            <button onClick={() => removeToast(toast.id)} aria-label="Dismiss message">
              <Icon name="close" size={16} />
            </button>
          </div>
        ))}
      </div>
    </>
  );
}

const toastCSS = `
  .toasts { position: fixed; right: 20px; bottom: 20px; z-index: 500; display: grid; gap: 8px; width: min(380px, calc(100vw - 40px)); }
  .toast { display: flex; align-items: center; gap: 12px; padding: 8px 6px 8px 16px; background: var(--ink); color: var(--white); border-radius: var(--cut-sm); box-shadow: var(--shadow-float); animation: rise 220ms var(--ease) both; }
  .toast--error { background: var(--red-deep); }
  .toast svg { flex: none; }
  .toast p { flex: 1; line-height: 1.35; }
  .toast button { width: 44px; height: 44px; display: grid; place-items: center; }
  .toast :focus-visible { outline-color: var(--white); outline-offset: -4px; }
`;

export default Toast;
