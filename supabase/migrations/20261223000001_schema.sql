-- Zirr store: tables, constraints and indexes. Money is numeric(12,2) in EGP.
create extension if not exists pg_trgm with schema extensions;
create schema if not exists private;
revoke all on schema private from public;

create type public.app_role as enum ('customer','admin','demo_admin');
create type public.order_status as enum ('pending','confirmed','processing','shipped','delivered','cancelled','refunded');
create type public.payment_status as enum ('pending','collected','refunded','void');
create type public.delivery_method as enum ('standard','express');
create type public.coupon_type as enum ('percent','fixed');
create type public.stock_reason as enum ('order','cancel','refund','restock','correction','damage','initial');

-- Arabic-aware text normalisation, used for search.
create or replace function public.normalize_text(p text) returns text
language sql immutable parallel safe set search_path = '' as $$
  select lower(translate(regexp_replace(coalesce(p,''), '[\u064B-\u065F\u0670\u0640]', '', 'g'), 'أإآٱىةؤئ', 'اااايهوي'));
$$;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text check (char_length(full_name) <= 120),
  phone text check (phone is null or phone ~ '^\+?[0-9]{8,15}$'),
  locale text not null default 'ar' check (locale in ('ar','en')),
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.user_roles (
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.app_role not null,
  created_at timestamptz not null default now(),
  primary key (user_id, role)
);

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name_ar text not null, name_en text not null,
  sort int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.categories(id) on delete restrict,
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name_ar text not null check (char_length(name_ar) between 1 and 160),
  name_en text not null check (char_length(name_en) between 1 and 160),
  tagline_ar text not null default '', tagline_en text not null default '',
  description_ar text not null default '', description_en text not null default '',
  specs jsonb not null default '[]' check (jsonb_typeof(specs) = 'array'),
  attributes jsonb not null default '{}' check (jsonb_typeof(attributes) = 'object'),
  is_active boolean not null default true,
  is_featured boolean not null default false,
  sold_count int not null default 0 check (sold_count >= 0),
  search_text text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index products_category_idx on public.products(category_id) where is_active;
create index products_created_idx on public.products(created_at desc) where is_active;
create index products_search_idx on public.products using gin (search_text extensions.gin_trgm_ops);

create table public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  path text not null, alt_ar text not null default '', alt_en text not null default '',
  sort int not null default 0,
  created_at timestamptz not null default now()
);
create index product_images_product_idx on public.product_images(product_id, sort);

create table public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  sku text not null unique,
  name_ar text not null, name_en text not null,
  price numeric(12,2) not null check (price > 0),
  compare_at_price numeric(12,2) check (compare_at_price is null or compare_at_price > price),
  is_active boolean not null default true,
  sort int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index product_variants_product_idx on public.product_variants(product_id, sort);

create table public.inventory (
  variant_id uuid primary key references public.product_variants(id) on delete cascade,
  quantity int not null default 0 check (quantity >= 0),
  low_stock_threshold int not null default 5 check (low_stock_threshold >= 0),
  updated_at timestamptz not null default now()
);

create table public.product_cost_history (
  id uuid primary key default gen_random_uuid(),
  variant_id uuid not null references public.product_variants(id) on delete cascade,
  unit_cost numeric(12,2) not null check (unit_cost >= 0),
  effective_from timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create index product_cost_variant_idx on public.product_cost_history(variant_id, effective_from desc);

create table public.addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  label text not null default '' check (char_length(label) <= 40),
  full_name text not null check (char_length(full_name) between 2 and 120),
  phone text not null check (phone ~ '^\+?[0-9]{8,15}$'),
  governorate text not null check (char_length(governorate) between 2 and 60),
  city text not null check (char_length(city) between 2 and 80),
  street text not null check (char_length(street) between 3 and 240),
  notes text not null default '' check (char_length(notes) <= 240),
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index addresses_user_idx on public.addresses(user_id);
create unique index addresses_one_default on public.addresses(user_id) where is_default;

create table public.coupons (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code = upper(code) and code ~ '^[A-Z0-9_-]{3,24}$'),
  type public.coupon_type not null,
  value numeric(12,2) not null check (value > 0),
  min_order numeric(12,2) not null default 0 check (min_order >= 0),
  max_discount numeric(12,2) check (max_discount is null or max_discount > 0),
  starts_at timestamptz, ends_at timestamptz,
  usage_limit int check (usage_limit is null or usage_limit > 0),
  per_customer_limit int check (per_customer_limit is null or per_customer_limit > 0),
  used_count int not null default 0 check (used_count >= 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (type <> 'percent' or value <= 90),
  check (starts_at is null or ends_at is null or ends_at > starts_at)
);

create table public.carts (
  id uuid primary key default gen_random_uuid(),
  token uuid not null unique default gen_random_uuid(),
  user_id uuid unique references auth.users(id) on delete cascade,
  coupon_code text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.cart_items (
  cart_id uuid not null references public.carts(id) on delete cascade,
  variant_id uuid not null references public.product_variants(id) on delete cascade,
  quantity int not null check (quantity between 1 and 10),
  added_at timestamptz not null default now(),
  primary key (cart_id, variant_id)
);
create index cart_items_variant_idx on public.cart_items(variant_id);

create sequence public.order_number_seq start 100001;
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  number text not null unique default ('ZR-' || nextval('public.order_number_seq')),
  access_token uuid not null unique default gen_random_uuid(),
  idempotency_key uuid unique,
  user_id uuid references auth.users(id) on delete set null,
  contact_name text not null, phone text not null, email text,
  governorate text not null, city text not null, street text not null, address_notes text not null default '',
  delivery_method public.delivery_method not null default 'standard',
  payment_method text not null default 'cod',
  subtotal numeric(12,2) not null check (subtotal >= 0),
  discount numeric(12,2) not null default 0 check (discount >= 0),
  delivery_fee numeric(12,2) not null default 0 check (delivery_fee >= 0),
  total numeric(12,2) not null check (total >= 0),
  coupon_id uuid references public.coupons(id) on delete set null,
  coupon_code text,
  status public.order_status not null default 'pending',
  locale text not null default 'ar' check (locale in ('ar','en')),
  is_demo boolean not null default false,
  placed_at timestamptz not null default now(),
  confirmed_at timestamptz, shipped_at timestamptz, delivered_at timestamptz, cancelled_at timestamptz, refunded_at timestamptz,
  updated_at timestamptz not null default now(),
  check (discount <= subtotal),
  check (total = subtotal - discount + delivery_fee)
);
create index orders_user_idx on public.orders(user_id, placed_at desc);
create index orders_placed_idx on public.orders(placed_at desc);
create index orders_delivered_idx on public.orders(delivered_at) where delivered_at is not null;
create index orders_status_idx on public.orders(status, placed_at desc);
create index orders_coupon_idx on public.orders(coupon_id) where coupon_id is not null;

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  variant_id uuid references public.product_variants(id) on delete set null,
  sku text not null, name_ar text not null, name_en text not null,
  variant_ar text not null default '', variant_en text not null default '', image text,
  unit_price numeric(12,2) not null check (unit_price >= 0),
  quantity int not null check (quantity > 0),
  discount_share numeric(12,2) not null default 0 check (discount_share >= 0),
  line_total numeric(12,2) generated always as (unit_price * quantity) stored
);
create index order_items_order_idx on public.order_items(order_id);
create index order_items_product_idx on public.order_items(product_id);
create index order_items_variant_idx on public.order_items(variant_id);

-- Kept apart from order_items so customers can never read what the store paid.
create table public.order_item_costs (
  order_item_id uuid primary key references public.order_items(id) on delete cascade,
  unit_cost numeric(12,2) not null check (unit_cost >= 0)
);

create table public.order_events (
  id bigint generated always as identity primary key,
  order_id uuid not null references public.orders(id) on delete cascade,
  from_status public.order_status, to_status public.order_status not null,
  actor uuid references auth.users(id) on delete set null,
  note text not null default '' check (char_length(note) <= 500),
  created_at timestamptz not null default now()
);
create index order_events_order_idx on public.order_events(order_id, created_at);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.orders(id) on delete cascade,
  provider text not null default 'cod',
  amount numeric(12,2) not null check (amount >= 0),
  status public.payment_status not null default 'pending',
  provider_reference text,
  collected_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.refunds (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.orders(id) on delete cascade,
  amount numeric(12,2) not null check (amount >= 0),
  restocked boolean not null default false,
  reason text not null default '',
  created_at timestamptz not null default now()
);
create index refunds_created_idx on public.refunds(created_at);

create table public.inventory_movements (
  id bigint generated always as identity primary key,
  variant_id uuid not null references public.product_variants(id) on delete cascade,
  delta int not null check (delta <> 0),
  reason public.stock_reason not null,
  order_id uuid references public.orders(id) on delete set null,
  actor uuid references auth.users(id) on delete set null,
  note text not null default '',
  created_at timestamptz not null default now()
);
create index inventory_movements_variant_idx on public.inventory_movements(variant_id, created_at desc);
create index inventory_movements_order_idx on public.inventory_movements(order_id) where order_id is not null;

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  rating int not null check (rating between 1 and 5),
  body text not null default '' check (char_length(body) <= 2000),
  is_approved boolean not null default false,
  created_at timestamptz not null default now(),
  unique (product_id, user_id)
);
create index reviews_user_idx on public.reviews(user_id);

create table public.wishlists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
create table public.wishlist_items (
  wishlist_id uuid not null references public.wishlists(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (wishlist_id, product_id)
);
create index wishlist_items_product_idx on public.wishlist_items(product_id);

create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  visitor_token uuid,
  kind text not null default 'shop' check (kind in ('shop','insights')),
  locale text not null default 'ar' check (locale in ('ar','en')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (user_id is not null or visitor_token is not null)
);
create index conversations_user_idx on public.conversations(user_id, updated_at desc);
create index conversations_visitor_idx on public.conversations(visitor_token, updated_at desc);
create table public.messages (
  id bigint generated always as identity primary key,
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  role text not null check (role in ('user','assistant')),
  content text not null check (char_length(content) <= 8000),
  data jsonb not null default '{}',
  mode text check (mode in ('ai','basic')),
  created_at timestamptz not null default now()
);
create index messages_conversation_idx on public.messages(conversation_id, id);

create table public.customer_events (
  id bigint generated always as identity primary key,
  visitor_token uuid, user_id uuid references auth.users(id) on delete set null,
  type text not null check (type in ('product_view','add_to_cart','checkout_start','assistant_open','search')),
  product_id uuid references public.products(id) on delete cascade,
  meta jsonb not null default '{}',
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);
create index customer_events_type_idx on public.customer_events(type, created_at desc);
create index customer_events_product_idx on public.customer_events(product_id) where product_id is not null;
create index customer_events_user_idx on public.customer_events(user_id) where user_id is not null;

create table public.store_settings (
  key text primary key check (key ~ '^[a-z_]+$'),
  value jsonb not null,
  is_public boolean not null default false,
  updated_at timestamptz not null default now()
);

create table public.audit_log (
  id bigint generated always as identity primary key,
  actor uuid references auth.users(id) on delete set null,
  action text not null, entity text not null, entity_id text not null,
  changes jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index audit_log_created_idx on public.audit_log(created_at desc);

create table private.rate_limits (
  key text not null, window_start timestamptz not null, hits int not null default 1,
  primary key (key, window_start)
);
