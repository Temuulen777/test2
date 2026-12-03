-- Coffee Namu pre-orders. Run once in Supabase (SQL editor, or `supabase db push`).
-- Only the server (service role key) writes. Signed-in customers can read their own orders.

create table public.orders (
  id              uuid primary key default gen_random_uuid(),
  created_at      timestamptz not null default now(),
  status          text not null default 'pending' check (status in ('pending', 'paid', 'cancelled', 'expired')),
  lang            text not null default 'mn' check (lang in ('mn', 'en')),
  user_id         uuid references auth.users (id) on delete set null,
  customer_name   text not null check (char_length(customer_name) between 1 and 60),
  phone           text not null check (phone ~ '^[0-9]{8}$'),
  phone2          text check (phone2 is null or phone2 ~ '^[0-9]{8}$'),
  branch_id       text not null,
  pickup_date     text not null check (pickup_date in ('12/30', '12/31')),
  pickup_time     text not null check (pickup_time in ('09:00-12:00', '12:00-15:00', '15:00-17:00')),
  total           integer not null check (total > 0),          -- ₮, priced on the server
  byl_checkout_id text unique,
  paid_at         timestamptz
);
create index orders_status_idx on public.orders (status, pickup_date, branch_id);
create index orders_phone_idx on public.orders (phone);

create table public.order_items (
  id         bigint generated always as identity primary key,
  order_id   uuid not null references public.orders (id) on delete cascade,
  cake_slug  text not null,
  cake_name  text not null,
  size       smallint not null check (size in (15, 21)),
  unit_price integer not null check (unit_price > 0),
  qty        smallint not null check (qty between 1 and 99)
);
create index order_items_order_idx on public.order_items (order_id);

-- Every BYL webhook we accepted, so a retried event is handled once
create table public.webhook_events (
  id          text primary key,
  type        text not null,
  received_at timestamptz not null default now(),
  payload     jsonb not null
);

alter table public.orders         enable row level security;
alter table public.order_items    enable row level security;
alter table public.webhook_events enable row level security;

-- Signed-in customers see their own orders; nobody but the server writes
create policy "own orders" on public.orders
  for select to authenticated using (user_id = (select auth.uid()));
create policy "own order items" on public.order_items
  for select to authenticated using (
    exists (select 1 from public.orders o where o.id = order_id and o.user_id = (select auth.uid()))
  );
-- webhook_events: no policy = closed to everyone except the service role
