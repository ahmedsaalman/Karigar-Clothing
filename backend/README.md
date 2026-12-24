# Libas Studio API

## Setup
- Copy `.env.example` to `.env` and set `DATABASE_URL` to a PostgreSQL database (see below).
- Install dependencies: `npm install`.
- Start API: `npm run dev`.
- Fill a new, empty database: `npm run seed`, with `ADMIN_EMAIL` and `ADMIN_PASSWORD` set. It stops if there is already data.
- Add only the demo products: `npm run seed:products`. It stops if there are already products.
- Test: `npm test`. It starts its own temporary PostgreSQL, so nothing needs to be installed.

## Database
The tables are in `src/config/schema.sql` and are created when the API starts.

On Supabase, copy the **Session pooler** address from **Connect**. The direct address only works over IPv6, which hosts such as Render do not support. `src/config/supabase-ca.crt` is Supabase's public certificate, used to check that the connection is really to Supabase.

Row level security is on for every table and has no policies, so Supabase's public web API cannot read them. Keep that when adding a table.

## Product photos
Photos uploaded in the admin panel are saved in `backend/uploads`. To keep them on Cloudinary instead, set `CLOUDINARY_URL` in `.env` (from Settings > API Keys in the Cloudinary console) and restart the API. Photos already in `backend/uploads` stay there and keep working.

## Auth Endpoints
- `POST /api/auth/register`
- `POST /api/auth/login`
- `POST /api/auth/refresh-token`
- `POST /api/auth/logout`
- `POST /api/auth/logout-all`
- `GET /api/auth/me`

## Product Endpoints
- `GET /api/products`
- `GET /api/products/:id`
- `POST /api/products` (admin)
- `PUT /api/products/:id` (admin)
- `DELETE /api/products/:id` (admin)

## Cart Endpoints
- `GET /api/cart`
- `PUT /api/cart/item`
- `DELETE /api/cart/item/:productId/:size`
- `DELETE /api/cart`

## Order Endpoints
- `POST /api/orders`
- `GET /api/orders`
- `GET /api/orders/:id`
- `GET /api/orders/admin/all` (admin)
- `PATCH /api/orders/:id/status` (admin)

## Discount Endpoints
- `POST /api/discounts/validate`
- `POST /api/discounts` (admin)
- `GET /api/discounts` (admin)
