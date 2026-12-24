# Libas Studio website

Online shop for Libas Studio, menswear in Pakistan. It used to be called "Aam Admii"; don't use that name in anything a customer sees.

## Stack

- Frontend: React 19, Vite, React Router, plain CSS. Source in `src/`.
- Backend: Express and PostgreSQL (Supabase) in `backend/`, served at `/api` through the Vite proxy (port 5000).
- If the API is down, `src/services/productService.js` falls back to `src/data/products.js`.
- Demo catalogue: `backend/src/data/catalogue.json` (30 products, used by the seed script and the fallback). Photos are `public/catalogue/<slug>-1.jpg` (full), `-2.jpg` (second view) and `-3.jpg` (close-up), 1000 × 1250 on pure white. They are stock photos from Unsplash: replace a file under the same name to swap in our own.

```bash
npm run dev            # frontend on 5173
npm run dev:backend    # API on 5000
npx eslint src         # lint the frontend
npm run build          # also rewrites stats.html
```

## Theme: "Nuqta"

**Before changing any UI, styling or customer-facing text, use the `libas-theme` skill** (`.claude/skills/libas-theme/SKILL.md`). Tokens and shared classes are in `src/index.css`.

The short version:

- **From the logo:** the red dot marks what is active, chosen or addable, and is the only round shape. Corners use the pen cut (top-left curved, the rest square). Photos and fields stand on a baseline.
- **Colour:** whites (`#ffffff`, `#f6f6f7`, `#ececee`), greys (`#dadadd`, `#8c8c94`, `#5e5e66`), ink `#1b1b1d`, one red `#b3261e`. No other hues, not even green for success.
- **Type:** Sofia Sans Semi Condensed for headings, Sofia Sans for text. Sentence case, left-aligned.
- **Buttons:** `.btn` (red, one per view), `.btn--line`, `.btn--white`, `.link`, `.icon-btn`, `.dot-btn`.
- **Cards:** `ProductCard` for products, `.panel` for forms and summaries.
- **Avoid:** gradients, glass, card shadows, pills, four rounded corners, all-caps labels, small labels above headings, raw hex values in components.

## Brand facts

- Name, phone and WhatsApp link live in `src/config/brand.js`. Change them there only.
- Logo files are in `logo/`. In the app, use `src/components/Logo.jsx`.
- Don't invent facts: no made-up customer numbers, reviews, fabrics, guarantees or company history.

## Good to know

- Browser storage keys still start with `aamadmii_`. Renaming them logs people out and clears wishlists.
- Delivery is Rs 250. It is free from Rs 5,000 only when paid in advance (bank, EasyPaisa, JazzCash); cash on delivery always pays. The amounts are in the admin settings, the rule is in `src/context/CartContext.jsx` and `backend/src/controllers/order.controller.js`. If the rule changes, update the text on the home, product and help pages too.
- Customers can order without an account. Login is only suggested, by `src/components/LoginSuggestion.jsx`. Discount codes need a login.
- Payment methods are in `src/config/payment.js`. The bank account shows as XXXXX until it is added in the admin settings.
