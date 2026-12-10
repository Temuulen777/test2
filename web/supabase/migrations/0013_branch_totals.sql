-- Capacity per branch for the whole season instead of per time slot (admin asked: "салбарын нийт үлдэгдэл").
--  * shop_settings.slot_capacity = default total cakes per branch (null = no limit)
--  * branch_capacity.capacity     = that branch's own total
-- The old per-slot default (30) would now cap a branch at 30 for both days, so it is cleared.
update public.shop_settings set slot_capacity = null where id;
comment on column public.shop_settings.slot_capacity is 'Default total cakes per branch for the season (null = no limit)';
comment on column public.branch_capacity.capacity is 'Total cakes this branch hands out for the season';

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
  -- Capacity is the branch's total for the season (both days, every time), not per time slot
  v_cap := coalesce((select capacity from public.branch_capacity where branch_id = p->>'branch_id'), s.slot_capacity);
  if v_cap is not null then
    select coalesce(sum(qty), 0) into v_used from public.taken_items(s.pending_hold_minutes)
      where branch_id = p->>'branch_id';
    if v_used + v_want > v_cap then
      return jsonb_build_object('ok', false, 'error', 'branch_full', 'left', greatest(v_cap - v_used, 0));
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

