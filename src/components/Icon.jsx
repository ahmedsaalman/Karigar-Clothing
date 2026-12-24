// src/components/Icon.jsx
// One icon set, one stroke weight, square ends to match the logo.

const PATHS = {
  search: <><circle cx="10.5" cy="10.5" r="6.5" /><path d="M15.5 15.5 21 21" /></>,
  heart: <path d="M12 20 4.2 12.2a4.9 4.9 0 0 1 0-7 4.9 4.9 0 0 1 7 0l.8.8.8-.8a4.9 4.9 0 0 1 7 0 4.9 4.9 0 0 1 0 7Z" />,
  cart: <><path d="M5 8h14v13H5z" /><path d="M8.5 11V7a3.5 3.5 0 0 1 7 0v4" /></>,
  menu: <path d="M3 7h18M3 13h18M3 19h11" />,
  close: <path d="M5 5l14 14M19 5 5 19" />,
  plus: <path d="M12 5v14M5 12h14" />,
  minus: <path d="M5 12h14" />,
  check: <path d="m4.5 12.5 5 5 10-11" />,
  left: <path d="M20 12H5M11 5.5 4.5 12l6.5 6.5" />,
  right: <path d="M4 12h15M13 5.5l6.5 6.5-6.5 6.5" />,
  up: <path d="M12 20V5M5.5 11.5 12 5l6.5 6.5" />,
  down: <path d="m5.5 9 6.5 6.5L18.5 9" />,
  filter: <path d="M3 7h18M7 13h10M10 19h4" />,
  alert: <path d="M12 4v10M12 18v2.5" />,
};

function Icon({ name, size = 22, strokeWidth = 1.9 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="square"
      aria-hidden="true"
    >
      {PATHS[name]}
    </svg>
  );
}

export default Icon;
