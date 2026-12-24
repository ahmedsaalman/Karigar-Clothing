// src/components/LogoLoader.jsx
// The two loaders, both made from the logo:
//  - "page": the mark stands and its dot keeps landing. For pages and account data.
//  - "catalogue": the red dot leaves its place and circles the mark. For products.

import Logo from './Logo';

function LogoLoader({ type = 'page', message = 'Loading...' }) {
  return (
    <>
      <style>{loaderCSS}</style>
      <div className={`loader loader--${type}`} role="status">
        <Logo variant="mark" />
        <p>{message}</p>
      </div>
    </>
  );
}

// The circle is in the logo's own units: its centre is the centre of the mark, and the
// translate moves the dot from its place in the logo out to a ring that clears every letter.
// With reduced motion the dot simply stays in its place.
const loaderCSS = `
  .loader { display: grid; justify-items: center; align-content: center; gap: 16px; min-height: 340px; padding: 40px 20px; color: var(--grey-3); }
  .loader .logo { width: 110px; overflow: visible; color: var(--ink); }
  .loader--page .logo path { animation: stand 480ms var(--ease) both; }
  .loader--page .logo__dot { transform-box: fill-box; transform-origin: center; animation: drop 1300ms 400ms var(--ease) infinite both; }
  .loader--catalogue .logo { margin-block: 44px 40px; }
  .loader--catalogue .logo__dot { transform-origin: 453px 449px; animation: orbit 1500ms linear infinite; }
  @keyframes orbit {
    from { transform: rotate(0deg) translate(131px, 175px); }
    to { transform: rotate(360deg) translate(131px, 175px); }
  }
`;

export default LogoLoader;
