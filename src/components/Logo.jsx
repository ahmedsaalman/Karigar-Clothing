// src/components/Logo.jsx
// Path data comes straight from logo/libas-logo-dark.svg. Do not redraw it.
// The strokes use currentColor (ink on light, white on dark); the dot is always brand red.

import { useRef, useState } from 'react';

const STEMS = 'M773 560V188Q773 144 827 130V560Z M645 620V536Q645 492 699 478V620Z M517 647V273Q517 229 571 215V647Z M403 580V536Q403 492 457 478V580Z M309 620V536Q309 492 363 478V620Z M215 680V536Q215 492 269 478V680Z M47 641V628Q47 584 101 570V641Z';
const JOINS = 'M800 559V570Q800 620 750 620H517 M430 579V580Q430 620 390 620H242 M242 679V690A84 84 0 0 1 74 690V640';
const WORDMARK = 'M218.8 920H239.8V915.3H223.8V887.3H218.8Z M259.4 920H264.4V887.3H259.4Z M286.3 920H300.1Q303.9 920 306.5 917.4Q309.1 914.9 309.2 910.7Q309.2 908.1 307.9 906Q306.5 903.9 303.9 903.2V903.1Q305.3 902.4 306.2 901.6Q307.2 900.8 307.7 899.9Q308.7 898.1 308.7 896Q308.7 892.1 306.2 889.7Q303.8 887.3 299 887.3H286.3ZM298.9 905.5Q301.7 905.5 302.9 906.9Q304.2 908.4 304.2 910.4Q304.2 912.4 302.9 913.8Q301.7 915.3 298.9 915.3H291.3V905.5ZM298.4 891.7Q301.1 891.7 302.4 893Q303.7 894.4 303.7 896.3Q303.7 898.3 302.4 899.6Q301.1 901 298.4 901H291.3V891.7Z M335.1 908.3 339.9 894H340L344.7 908.3ZM348.7 920H353.9L342 887.3H337.8L325.9 920H331.2L333.7 912.7H346.1Z M372.8 912 369.5 915.8Q374.8 920.3 382.1 920.3Q393.3 920.1 393.6 910.7Q393.6 907.3 391.4 904.6Q389.2 902 384.6 901.3Q382.2 901 380.9 900.8Q378.5 900.4 377.4 899.2Q376.3 898.1 376.3 896.6Q376.3 894.3 377.9 893.1Q379.4 891.9 381.7 891.9Q386.1 892 389.8 894.5L392.6 890.4Q388.1 887.1 382 887Q376.9 887 374.1 889.6Q371.3 892.3 371.3 896.6Q371.3 900.1 373.5 902.6Q375.7 905 380 905.7Q382.3 906.1 384.3 906.3Q388.6 907.1 388.6 910.7Q388.5 915.2 382.1 915.3Q376.7 915.3 372.8 912Z M440.2 912 437 915.8Q442.2 920.3 449.5 920.3Q460.7 920.1 461 910.7Q461 907.3 458.8 904.6Q456.6 902 452 901.3Q449.7 901 448.3 900.8Q445.9 900.4 444.8 899.2Q443.7 898.1 443.7 896.6Q443.7 894.3 445.3 893.1Q446.8 891.9 449.1 891.9Q453.6 892 457.2 894.5L460 890.4Q455.5 887.1 449.4 887Q444.3 887 441.5 889.6Q438.7 892.3 438.7 896.6Q438.7 900.1 441 902.6Q443.2 905 447.4 905.7Q449.7 906.1 451.7 906.3Q456 907.1 456 910.7Q455.9 915.2 449.5 915.3Q444.1 915.3 440.2 912Z M486.8 920H491.7V891.7H500.7V887.3H477.8V891.7H486.8Z M518.6 908.9Q518.6 914.1 522 917.1Q525.3 920.2 530.2 920.3Q535.2 920.2 538.5 917.1Q541.8 914.1 541.9 908.9V887.3H536.9V908.4Q536.9 911.7 535 913.5Q533.1 915.3 530.2 915.3Q527.3 915.3 525.5 913.5Q523.6 911.7 523.6 908.4V887.3H518.6Z M563.2 920H574.3Q578 920 580.5 918.4Q583.1 916.9 584.5 914.6Q585.1 913.7 585.4 912.9Q585.8 912 586 911Q586.4 908.9 586.4 903.6Q586.4 898.7 586.1 896.6Q585.8 894.6 584.6 892.8Q581.3 887.3 574.6 887.3H563.2ZM568.1 891.9H574.1Q577.9 891.9 579.9 894.7Q580.9 895.9 581.2 897.7Q581.4 899.5 581.4 903.8Q581.4 908.2 581.2 909.8Q581 911.4 580.1 912.5Q578.3 915.3 574.1 915.3H568.1Z M607.2 920H612.1V887.3H607.2Z M632.9 903.6Q632.9 909.2 633.2 911.2Q633.4 912.3 633.7 913Q634 913.6 634.3 914.4Q635.5 916.7 638.1 918.4Q640.7 920.2 644.6 920.3Q648.5 920.2 651.1 918.4Q653.7 916.7 654.8 914.4Q655.7 913.2 656 911.2Q656.3 909.2 656.3 903.6Q656.3 897.9 656 896Q655.7 894.1 654.8 892.9Q653.7 890.6 651.1 888.8Q648.5 887 644.6 887Q640.7 887 638.1 888.8Q635.5 890.6 634.3 892.9Q633.6 894.1 633.2 896Q632.9 897.9 632.9 903.6ZM637.9 903.6Q637.9 898.8 638.2 897Q638.6 895.4 639.5 894.3Q640.3 893.3 641.6 892.6Q642.8 892 644.6 891.9Q646.4 892 647.7 892.6Q648.9 893.3 649.6 894.3Q650.6 895.4 651 897Q651.3 898.8 651.3 903.6Q651.3 908.5 651 910.2Q650.6 911.9 649.6 912.9Q648.9 913.9 647.7 914.6Q646.4 915.3 644.6 915.3Q642.8 915.3 641.6 914.6Q640.3 913.9 639.5 912.9Q638.6 911.9 638.2 910.2Q637.9 908.5 637.9 903.6Z';

const VIEWBOX = {
  mark: '40 122 794 690',
  full: '40 122 794 806',
  wordmark: '218 886 439 35',
};

// `circles`: while the mouse is over لباس (not the wordmark), the dot goes around the logo.
// It needs about a fifth of the logo's width free on every side. The motion is in index.css.
function Logo({ variant = 'mark', className = '', title, circles = false }) {
  const [isCircling, setIsCircling] = useState(false);
  const isOverMark = useRef(false);
  const a11y = title ? { role: 'img', 'aria-label': title } : { 'aria-hidden': true };

  // Mouse only: a tap has no "leave", so on a phone the dot would never stop.
  function handleMarkEnter(e) {
    if (e.pointerType !== 'mouse') return;
    isOverMark.current = true;
    setIsCircling(true);
  }

  // After the pointer leaves, the dot finishes its lap instead of jumping home.
  function handleLapEnd() {
    if (!isOverMark.current) setIsCircling(false);
  }

  const orbit = circles && {
    className: `logo__orbit${isCircling ? ' is-circling' : ''}`,
    onPointerEnter: handleMarkEnter,
    onPointerLeave: () => { isOverMark.current = false; },
    onAnimationIteration: handleLapEnd,
  };

  return (
    <svg className={`logo logo--${variant}${circles ? ' logo--circles' : ''} ${className}`} viewBox={VIEWBOX[variant]} fill="currentColor" {...a11y}>
      {variant !== 'wordmark' && (
        <g {...orbit}>
          {circles && <rect x="40" y="122" width="794" height="690" fill="none" pointerEvents="all" />}
          <path d={STEMS} />
          <path d={JOINS} fill="none" stroke="currentColor" strokeWidth="54" />
          <circle className="logo__dot" cx="672" cy="742" r="62" fill="var(--red)" />
        </g>
      )}
      {variant !== 'mark' && <path d={WORDMARK} />}
    </svg>
  );
}

export default Logo;
