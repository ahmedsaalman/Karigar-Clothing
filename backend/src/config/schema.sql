-- Runs every time the API starts, so every statement must be safe to repeat.
-- To change a table that already exists, add an "alter table ... if not exists"
-- at the end instead of editing its "create table".

-- Two servers starting together take turns
select pg_advisory_xact_lock(710001);

create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  name text not null check (name <> '' and length(name) <= 50),
  email text not null unique check (email ~ '^\S+@\S+$'),
  password_hash text not null,
  role text not null default 'customer' check (role in ('customer', 'admin')),
  is_blocked boolean not null default false,
  last_login_at timestamptz,
  refresh_token_hash text,
  token_version integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists categories (
  id uuid primary key default gen_random_uuid(),
  name text not null check (name <> '' and length(name) <= 40),
  -- Products store this slug, so it never changes after creation
  slug text not null unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists products (
  id uuid primary key default gen_random_uuid(),
  name text not null check (name <> ''),
  slug text not null unique,
  price numeric(12, 2) not null check (price >= 0),
  original_price numeric(12, 2) not null check (original_price >= 0),
  category text not null references categories (slug),
  sizes text[] not null default '{S,M,L,XL,XXL}',
  colors text[] not null default '{}',
  color_names text[] not null default '{}',
  images text[] not null default '{}',
  thumbnail text not null,
  rating numeric(2, 1) not null default 0 check (rating between 0 and 5),
  review_count integer not null default 0,
  description text not null check (description <> ''),
  stock_count integer not null default 0 check (stock_count >= 0),
  in_stock boolean generated always as (stock_count > 0) stored,
  badge text check (badge in ('sale', 'bestseller', 'new', 'premium')),
  featured boolean not null default false,
  -- Hidden products stay in the admin panel but never appear in the shop
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists discount_codes (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code <> ''),
  discount_percent integer not null check (discount_percent between 1 and 100),
  is_active boolean not null default true,
  expires_at timestamptz,
  usage_limit integer, -- null = unlimited
  usage_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists cart_items (
  user_id uuid not null references users (id) on delete cascade,
  product_id uuid not null references products (id) on delete cascade,
  size text not null,
  quantity integer not null check (quantity > 0),
  created_at timestamptz not null default now(),
  primary key (user_id, product_id, size)
);

create table if not exists orders (
  id uuid primary key default gen_random_uuid(),
  order_id text not null unique,
  user_id uuid references users (id) on delete set null,
  shipping_address jsonb not null,
  payment_method text not null check (payment_method in ('cod', 'bank', 'easypaisa')),
  order_notes text not null default '',
  discount_code text,
  discount_percent integer not null default 0,
  subtotal numeric(12, 2) not null,
  shipping numeric(12, 2) not null,
  grand_total numeric(12, 2) not null,
  status text not null default 'pending'
    check (status in ('pending', 'confirmed', 'shipped', 'delivered', 'cancelled', 'returned')),
  status_history jsonb not null default '[]',
  payment_status text not null default 'unpaid' check (payment_status in ('unpaid', 'paid', 'refunded')),
  courier text not null default '' check (length(courier) <= 100),
  tracking_number text not null default '' check (length(tracking_number) <= 100),
  admin_note text not null default '' check (length(admin_note) <= 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
-- JazzCash was added later. Checked first, so a normal start doesn't lock the table
do $$ begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'orders'::regclass and conname = 'orders_payment_method_check'
      and pg_get_constraintdef(oid) like '%jazzcash%'
  ) then
    alter table orders drop constraint if exists orders_payment_method_check;
    alter table orders add constraint orders_payment_method_check
      check (payment_method in ('cod', 'bank', 'easypaisa', 'jazzcash'));
  end if;
end $$;
create index if not exists orders_created_at on orders (created_at desc);
create index if not exists orders_user_id on orders (user_id, created_at desc);

create table if not exists order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders (id) on delete cascade,
  position integer not null,
  -- Not a reference: past orders outlive deleted products and keep their own copy
  product_id uuid not null,
  name text not null,
  price numeric(12, 2) not null,
  size text not null,
  color text not null default '',
  quantity integer not null check (quantity > 0),
  image text
);
create index if not exists order_items_order_id on order_items (order_id);

-- Anonymous shop activity. No IP address, name or email is stored.
create table if not exists events (
  id bigint generated always as identity primary key,
  visitor uuid not null,
  type text not null check (type in ('page', 'product', 'cart', 'checkout')),
  path text not null default '',
  product_id uuid,
  device text not null default 'desktop' check (device in ('mobile', 'tablet', 'desktop')),
  source text not null default 'Direct',
  created_at timestamptz not null default now()
);
create index if not exists events_created_at on events (created_at);

-- One row holds the settings for the whole store
create table if not exists settings (
  id integer primary key default 1 check (id = 1),
  shipping_fee numeric(12, 2) not null default 250 check (shipping_fee >= 0),
  free_shipping_threshold numeric(12, 2) not null default 5000 check (free_shipping_threshold >= 0),
  low_stock_threshold integer not null default 10 check (low_stock_threshold >= 0),
  support_phone text not null default '' check (length(support_phone) <= 40),
  bank_name text not null default '' check (length(bank_name) <= 80),
  bank_account_title text not null default '' check (length(bank_account_title) <= 80),
  bank_account_number text not null default '' check (length(bank_account_number) <= 60),
  easypaisa_number text not null default '' check (length(easypaisa_number) <= 40),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
insert into settings (id) values (1) on conflict do nothing;

-- A new store starts with the three categories shown on the home page
insert into categories (name, slug)
select name, lower(name) from unnest(array['Bottoms', 'Shirts', 'Jackets']) as name
where not exists (select 1 from categories)
on conflict do nothing;

-- Supabase also offers tables through a public web API. Row level security with
-- no policies closes that door; this API connects as the owner and is unaffected.
alter table users enable row level security;
alter table categories enable row level security;
alter table products enable row level security;
alter table discount_codes enable row level security;
alter table cart_items enable row level security;
alter table orders enable row level security;
alter table order_items enable row level security;
alter table events enable row level security;
alter table settings enable row level security;
