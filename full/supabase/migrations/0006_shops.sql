-- 0006_shops.sql — shop section (NOT applied yet; review before running on any database).
-- Shops are opened by the admin. A shop account = auth user with app_metadata.shop_id (set server-side only).
-- Garment photos live in the private bucket "shop-uploads"; finished pictures go to "shop-public" only after
-- the shop approves (status on_sale). The server re-checks every write (src/app/api/shop/uploads/route.ts).

create table if not exists public.shops (
  id text primary key,
  name text not null,
  city text not null default 'Bakı',
  about jsonb not null default '{}'::jsonb,
  delivery jsonb not null default '{}'::jsonb,
  status text not null default 'active' check (status in ('active','paused')),
  discount int not null default 0 check (discount between 0 and 70),
  sponsored boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.shop_uploads (
  id uuid primary key default gen_random_uuid(),
  shop_id text not null references public.shops(id) on delete cascade,
  set_id uuid not null,
  set_name text not null default '',
  kind text check (kind in ('top','outer','bottom','dress','shoes')),
  gender text check (gender in ('m','f')),
  name text,
  price numeric(10,2) not null default 0,
  sizes jsonb not null default '{}'::jsonb,       -- {"M": 4, "L": 0}; a size with 0 is never shown
  material text,
  photos jsonb not null,                           -- storage paths in shop-uploads
  status text not null default 'checking'
    check (status in ('checking','making','lab','shop_review','on_sale','rejected','need_photo')),
  info jsonb not null default '{}'::jsonb,         -- written by the worker
  unsure text[] not null default '{}',
  result jsonb,                                    -- finished picture paths + check scores
  reason text,
  uploaded_by text not null default 'shop' check (uploaded_by in ('shop','team')),
  history jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists shop_uploads_shop_idx on public.shop_uploads (shop_id, status);

create table if not exists public.shop_orders (
  id uuid primary key default gen_random_uuid(),
  shop_id text not null references public.shops(id) on delete cascade,
  lines jsonb not null,
  contact jsonb not null,
  status text not null default 'new' check (status in ('new','seen','done')),
  created_at timestamptz not null default now()
);

alter table public.shops enable row level security;
alter table public.shop_uploads enable row level security;
alter table public.shop_orders enable row level security;

create or replace function public.my_shop_id() returns text
language sql stable as $$ select nullif(auth.jwt() -> 'app_metadata' ->> 'shop_id', '') $$;

-- shops: everyone may read active shops; only the service role writes (admin API).
create policy "shops readable" on public.shops for select using (status = 'active');

-- uploads: a shop sees and inserts only its own rows; status changes go through the server (service role).
create policy "own uploads read" on public.shop_uploads for select using (shop_id = public.my_shop_id());
create policy "own uploads insert" on public.shop_uploads for insert
  with check (shop_id = public.my_shop_id() and status = 'checking');
-- public catalogue: only approved garments
create policy "on sale readable" on public.shop_uploads for select using (status = 'on_sale');

-- orders: anyone may place one (rate-limited server-side); a shop reads only its own.
create policy "orders insert" on public.shop_orders for insert with check (status = 'new');
create policy "own orders read" on public.shop_orders for select using (shop_id = public.my_shop_id());

-- storage (run after creating the buckets as private / public):
-- create policy "shop puts own photos" on storage.objects for insert
--   with check (bucket_id = 'shop-uploads' and (storage.foldername(name))[1] = public.my_shop_id());
-- create policy "shop reads own photos" on storage.objects for select
--   using (bucket_id = 'shop-uploads' and (storage.foldername(name))[1] = public.my_shop_id());
