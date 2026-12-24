// src/components/Accordion.jsx

import { useState } from 'react';

// items: [{ id, question, answer }]
export function Accordion({ items }) {
  const [openId, setOpenId] = useState(items[0]?.id ?? null);

  return (
    <>
      <style>{accordionCSS}</style>
      <div className="acc">
        {items.map(({ id, question, answer }) => {
          const isOpen = openId === id;
          return (
            <div key={id} className={`acc__item ${isOpen ? 'is-open' : ''}`}>
              <h2>
                <button
                  className="acc__q"
                  onClick={() => setOpenId(isOpen ? null : id)}
                  aria-expanded={isOpen}
                  aria-controls={`${id}-answer`}
                >
                  {question}
                  <span className="acc__dot" />
                </button>
              </h2>
              <div className="acc__a" id={`${id}-answer`} inert={!isOpen}>
                <div><p>{answer}</p></div>
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}

const accordionCSS = `
  .acc__item { border-bottom: 1px solid var(--grey-1); }
  .acc__item:first-child { border-top: var(--baseline) solid var(--ink); }
  .acc__q { width: 100%; display: flex; align-items: center; justify-content: space-between; gap: 24px; padding: 20px 0; text-align: left; font-family: var(--font-display); font-size: var(--text-xl); font-weight: 700; line-height: 1.15; }
  .acc__q:hover { color: var(--red); }
  .acc__dot { flex: none; width: 14px; height: 14px; margin-right: 4px; border-radius: 50%; background: var(--grey-1); transition: background-color var(--fast), scale var(--slow) var(--ease); }
  .acc__item.is-open .acc__dot { background: var(--red); scale: 1.5; }
  .acc__a { display: grid; grid-template-rows: 0fr; transition: grid-template-rows var(--slow) var(--ease); }
  .acc__item.is-open .acc__a { grid-template-rows: 1fr; }
  .acc__a > div { overflow: hidden; }
  .acc__a p { max-width: 62ch; padding-bottom: 26px; color: var(--grey-3); }
`;
