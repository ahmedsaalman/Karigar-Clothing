// src/components/AuthShell.jsx
// Shared layout for the log in and sign up pages

import photo from '../assets/home/stripe-front.jpg';

function AuthShell({ title, intro, children }) {
  return (
    <>
      <style>{authCSS}</style>
      <div className="auth">
        <div className="auth__form">
          <h1>{title}</h1>
          <p>{intro}</p>
          {children}
        </div>
        <div className="auth__photo-wrap">
          <img src={photo} alt="" className="auth__photo" />
        </div>
      </div>
    </>
  );
}

const authCSS = `
  .auth { display: grid; }
  .auth__form { width: 100%; max-width: 460px; margin: 0 auto; padding: clamp(36px, 7vw, 88px) var(--gutter) var(--section); }
  .auth__form h1 { font-size: var(--text-3xl); }
  .auth__form > p { margin: 8px 0 28px; color: var(--grey-3); }
  .auth__form .btn { margin-top: 26px; }
  .auth__form > .auth__swap { margin: 22px 0 6px; }
  .auth__photo { display: none; }
  @media (min-width: 900px) {
    .auth { grid-template-columns: 1fr 1fr; min-height: calc(100vh - var(--header-h)); background: var(--white); }
    .auth__photo { display: block; width: 100%; height: 100%; min-height: 0; object-fit: cover; object-position: 50% 30%; border-radius: 180px 0 0 0; border-bottom: 13px solid var(--ink); }
    .auth__photo-wrap { position: relative; }
    .auth__photo-wrap img { position: absolute; inset: 0; }
  }
`;

export default AuthShell;
