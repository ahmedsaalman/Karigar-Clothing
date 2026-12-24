---
name: libas-theme
description: The Libas Studio website theme ("Nuqta"), with its colours, type, buttons, cards, fields, logo use and copy style. Use whenever adding or changing any page, component, styling, icon or user-facing text on the Libas website, or when checking that UI matches the brand.
---

# Libas Studio theme: "Nuqta"

The theme lives in `src/index.css`. This file explains how to use it. If the two disagree, the CSS is right; update this file.

## The idea

Everything comes from the logo, the word لباس drawn with a pen-cut stroke and one red dot.

1. **The dot (nuqta).** The only round shape on the site. It marks what is active, chosen or addable.
2. **The pen cut.** One curved top-left corner, three square corners, like the tops of the letter stems.
3. **The baseline.** Photos and fields stand on a solid line, like the letters do.

If a new element doesn't use at least one of these, or fights one of them, rethink it.

## Colour

Only whites, greys and one red. Never add another hue; product photos and fabric swatches bring the colour.

| Token | Hex | Use |
|---|---|---|
| `--white` | `#ffffff` | Header, panels, fields, alternate sections |
| `--white-2` | `#f6f6f7` | Page background |
| `--white-3` | `#ececee` | Photo placeholders, icon hover |
| `--grey-1` | `#dadadd` | Hairlines, resting baseline |
| `--grey-2` | `#8c8c94` | Control borders. Not for text |
| `--grey-3` | `#5e5e66` | Secondary text |
| `--grey-4` | `#3a3a3f` | Lines on dark |
| `--ink` | `#1b1b1d` | Text, baselines, footer, done states |
| `--red` | `#b3261e` | The dot, main action, savings, errors |
| `--red-deep` | `#8f1c16` | Logo shape on red, error toast |
| `--red-wash` | `#f9eceb` | Rare: soft red background |

- One red button per view. Everything else is `btn--line` or a link.
- One full red section per page at most.
- Success is ink with a check mark, not green. Errors are red **and** have words, never colour alone.

## Type

- `--font-display`: Sofia Sans Semi Condensed, 700 to 800, for headings. It matches the DIN-style "LIBAS STUDIO" wordmark.
- `--font-body`: Sofia Sans for everything else. Body text is 17px, and nothing is smaller than `--text-sm`.
- Sentence case everywhere. No all-caps labels, no letter-spaced small caps, no little label above a heading.
- Headings are left-aligned. Sizes: `--text-hero`, `--text-3xl` (page title), `--text-2xl` (section), `--text-xl` (panel).

## Shape

Use the cut tokens as `border-radius`: `--cut-xs` 8px, `--cut-sm` 14px (buttons), `--cut-md` 28px (panels), `--cut-lg` 56px (product photos), `--cut-xl` 104px (large photos, red section).

- Never round all four corners. Never use pills.
- Round (`50%`) is for the dot only: `.dot-btn`, `.count`, radio marks, the accordion dot.
- No card shadows, glass, blur or gradients. `--shadow-float` is for overlays only (toast, search).

## Components

Reuse these before writing new CSS.

**Buttons.** The small dot at the end floods the button on hover. It is automatic, so don't add icons.
```jsx
<button className="btn">Add to cart</button>                  // main action
<button className="btn btn--line">Go back</button>            // second action
<a className="btn btn--white" href="...">Message us</a>       // on red or ink
<button className="btn btn--sm btn--block">Move to cart</button>
<button className="link">Remove</button>                      // quiet action
<button className="icon-btn" aria-label="Search"><Icon name="search" /></button>
<button className="dot-btn" aria-label="Add Oxford to cart"><Icon name="plus" /></button>
```

**Choices** (sizes, filters, tabs). `dotted` puts the red dot below the chosen one, like the dot below ب.
```jsx
<button className={`choice dotted ${on ? 'is-on' : ''}`} aria-pressed={on}>M</button>
```

**Cards**
- Product: `ProductCard`, inside `ProductGrid`. Photo, baseline, then the red dot that opens sizes. No box around it. On mouse hover the photos play forwards and back (`HoverPhotos`), so give every product at least three.
- Surface: `<section className="panel"><h2>…</h2>…</section>` for forms, summaries and tables. Don't nest panels.
- Photo: `className="photo"` with `LazyImage` inside. `LazyImage` shows the logo mark while loading and if the photo fails, so never use an outside placeholder service.

**Forms.** `FormField` for labelled fields, or `.field` + `.field__label` + `.input`. Labels are always visible. Mark optional fields, not required ones.

**Also available:** `.page-head`, `.split` (content and summary), `.rows` with `.rows__total`, `.qty`, `.swatch`, `.tag`, `PriceDisplay` / `formatPrice`, `.empty` (logo, heading, one line, one button), `LogoLoader`, `ErrorMessage`, `Icon`.

**Layout.** Wrap content in `.wrap`; use `.page` for page padding. Space sections with `--section`. Component-only layout CSS goes in the component's `<style>` string, using tokens and never raw hex values.

## Logo

Use `src/components/Logo.jsx`. Source files are in `logo/`.

- `variant="mark"`: لباس alone. `variant="wordmark"`: LIBAS STUDIO alone. `variant="full"`: stacked, for 120px wide and up.
- Header: mark and wordmark side by side. Footer: full, in white on ink. Favicon: mark on a white tile.
- The letters take `currentColor`: ink on light, white on dark. The dot stays red. The two exceptions are the grey placeholder and the white dot on the red section.
- Don't redraw, stretch, outline, or set the name in a different font.

## Motion

- The hero stems take turns to fade to the next photo (`HeroStems`), one at a time, and stop on hover. They show only our own shoots, in `src/assets/home/hero`, never stock photos.
- The hero stems rise and the dot drops, once. While the mouse is over لباس in the header, footer or admin logo (not the wordmark), the dot circles it and lands back in its place: `<Logo circles />`. That is the brand motion; don't add scroll reveals or lift-on-hover.
- Otherwise use `--fast` for feedback and `--slow` for size changes. `prefers-reduced-motion` is handled globally.
- Loading always shows the logo, through `LogoLoader`. `type="catalogue"` (the dot circles the mark) is for products, through `useCatalogueLoader` so the dot always finishes its turn; `type="page"`, the default, is for everything else. `Preloader` is the first-visit screen. A product or list that was already downloaded opens straight away, with no loader. Don't add other spinners or plain "Loading" text.

## Copy

- Plain, short and specific. Say what happens: "Pick a size to add it", not "Elevate your wardrobe".
- Buttons name the action, and keep the same words all the way through.
- Errors say what to do next.
- Prices are `Rs 4,999`. Use `formatPrice`.
- Name, phone and WhatsApp link come from `src/config/brand.js`. Never type them into a page.
- Never invent numbers, reviews, fabric claims, guarantees or history. If a fact isn't confirmed, ask or leave it out.
- Have the owner check any new Urdu text before it goes live.

## Before you finish

1. Check at 360px and 1280px wide: no sideways scrolling, no button text wrapping.
2. Tab through it: focus is visible, and every icon button has an `aria-label`. Touch targets are at least 44px.
3. Look at the loading, empty and error states.
4. Run `npx eslint src`.
5. Search your change for raw hex colours, `text-transform: uppercase`, `box-shadow` and `50%` radii. Each one needs a reason from this file.
