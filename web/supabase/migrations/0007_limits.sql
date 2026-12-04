-- Order window and capacity.
--  * shop_settings (one row): orders on/off, a closing time, how long before its start a slot closes,
--    default cakes per branch per slot, and how long an unpaid order holds its place.
--  * branch_capacity: per-branch override of the slot capacity.
--  * cakes.stock: total pieces of a cake for the season (null = no limit).
--  * place_order(): checks all of the above and inserts the order under one lock, so two people
--    can never take the last place at the same time.

create table public.shop_settings (
  id                    boolean primary key default true check (id),
  orders_open           boolean not null default true,
  close_at              timestamptz,                      -- no new orders from this moment (null = none)
  slot_lead_minutes     integer not null default 720 check (slot_lead_minutes between 0 and 10080),
  slot_capacity         integer check (slot_capacity > 0), -- cakes per branch per time slot (null = no limit)
  pending_hold_minutes  integer not null default 30 check (pending_hold_minutes between 5 and 1440),
  pickup_year           smallint not null default extract(year from now() at time zone 'Asia/Ulaanbaatar')::smallint,
  updated_at            timestamptz not null default now(),
  updated_by            text
);
insert into public.shop_settings (slot_capacity) values (30);

create table public.branch_capacity (
  branch_id text primary key,
  capacity  integer not null check (capacity >= 0)
);

alter table public.cakes add column stock integer check (stock >= 0);
alter table public.order_items add column cake_id smallint;

alter table public.shop_settings   enable row level security;
alter table public.branch_capacity enable row level security;
grant select, insert, update, delete on public.shop_settings, public.branch_capacity to service_role;

-- When a slot starts: '12/30' + '09:00-12:00' -> 2026-12-30 09:00 Ulaanbaatar
create or replace function public.slot_start(p_year int, p_date text, p_time text)
returns timestamptz language sql immutable set search_path = '' as $$
  select make_timestamptz(p_year, split_part(p_date, '/', 1)::int, split_part(p_date, '/', 2)::int,
                          split_part(split_part(p_time, '-', 1), ':', 1)::int, split_part(split_part(p_time, '-', 1), ':', 2)::int, 0,
                          'Asia/Ulaanbaatar')
$$;

-- Cakes taken: paid orders, plus unpaid ones still inside their hold time
create or replace function public.taken_items(p_hold int)
returns table (branch_id text, pickup_date text, pickup_time text, cake_id smallint, qty int)
language sql stable set search_path = '' as $$
  select o.branch_id, o.pickup_date, o.pickup_time, i.cake_id, i.qty::int
  from public.orders o join public.order_items i on i.order_id = o.id
  where o.status = 'paid' or (o.status = 'pending' and o.created_at > now() - make_interval(mins => p_hold))
$$;

-- Everything the site needs to show what is still available
create or replace function public.availability()
returns jsonb language sql stable set search_path = '' as $$
  with s as (select * from public.shop_settings where id),
       t as (select * from public.taken_items((select pending_hold_minutes from s)))
  select jsonb_build_object(
    'settings', (select to_jsonb(s) - 'id' - 'updated_by' from s),
    'branch_capacity', coalesce((select jsonb_object_agg(branch_id, capacity) from public.branch_capacity), '{}'),
    'slots', coalesce((select jsonb_agg(jsonb_build_object('b', branch_id, 'd', pickup_date, 't', pickup_time, 'q', q))
                       from (select branch_id, pickup_date, pickup_time, sum(qty) q from t group by 1, 2, 3) x), '[]'),
    'cakes', coalesce((select jsonb_object_agg(cake_id, q) from (select cake_id, sum(qty) q from t where cake_id is not null group by 1) y), '{}'),
    'now', now()
  )
$$;

-- p = { lang, customer_name, phone, phone2, email, branch_id, pickup_date, pickup_time, total,
--       items: [{ cake_id, cake_slug, cake_name, size, unit_price, qty }] }
-- Returns { ok: true, id } or { ok: false, error, ... }
create or replace function public.place_order(p jsonb)
returns jsonb language plpgsql set search_path = '' as $$
declare
  s public.shop_settings;
  v_cap int;
  v_used int;
  v_want int;
  v_id uuid;
  r record;
begin
  perform pg_advisory_xact_lock(7224001); -- one order at a time (orders are few; this keeps counts exact)
  select * into s from public.shop_settings where id;

  if not s.orders_open or (s.close_at is not null and now() >= s.close_at) then
    return jsonb_build_object('ok', false, 'error', 'closed');
  end if;
  if now() >= public.slot_start(s.pickup_year, p->>'pickup_date', p->>'pickup_time') - make_interval(mins => s.slot_lead_minutes) then
    return jsonb_build_object('ok', false, 'error', 'slot_closed');
  end if;

  select coalesce(sum((x->>'qty')::int), 0) into v_want from jsonb_array_elements(p->'items') x;
  v_cap := coalesce((select capacity from public.branch_capacity where branch_id = p->>'branch_id'), s.slot_capacity);
  if v_cap is not null then
    select coalesce(sum(qty), 0) into v_used from public.taken_items(s.pending_hold_minutes)
      where branch_id = p->>'branch_id' and pickup_date = p->>'pickup_date' and pickup_time = p->>'pickup_time';
    if v_used + v_want > v_cap then
      return jsonb_build_object('ok', false, 'error', 'slot_full', 'left', greatest(v_cap - v_used, 0));
    end if;
  end if;

  for r in
    select c.id, c.name, c.stock, sum((x->>'qty')::int) as want
    from jsonb_array_elements(p->'items') x join public.cakes c on c.id = (x->>'cake_id')::smallint
    where c.stock is not null
    group by c.id, c.name, c.stock
  loop
    select coalesce(sum(qty), 0) into v_used from public.taken_items(s.pending_hold_minutes) where cake_id = r.id;
    if v_used + r.want > r.stock then
      return jsonb_build_object('ok', false, 'error', 'sold_out', 'cake', r.name, 'left', greatest(r.stock - v_used, 0));
    end if;
  end loop;

  insert into public.orders (lang, customer_name, phone, phone2, email, branch_id, pickup_date, pickup_time, total)
  values (p->>'lang', p->>'customer_name', p->>'phone', nullif(p->>'phone2', ''), nullif(p->>'email', ''),
          p->>'branch_id', p->>'pickup_date', p->>'pickup_time', (p->>'total')::int)
  returning id into v_id;

  insert into public.order_items (order_id, cake_id, cake_slug, cake_name, size, unit_price, qty)
  select v_id, (x->>'cake_id')::smallint, x->>'cake_slug', x->>'cake_name', (x->>'size')::smallint, (x->>'unit_price')::int, (x->>'qty')::smallint
  from jsonb_array_elements(p->'items') x;

  return jsonb_build_object('ok', true, 'id', v_id);
end $$;

revoke all on function public.slot_start(int, text, text), public.taken_items(int), public.availability(), public.place_order(jsonb) from public, anon, authenticated;
grant execute on function public.slot_start(int, text, text), public.taken_items(int), public.availability(), public.place_order(jsonb) to service_role;
