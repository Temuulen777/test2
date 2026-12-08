-- Two-hour pick-up slots: Dec 30 09:00-19:00, Dec 31 09:00-17:00.
-- The old three-hour values stay allowed so earlier orders keep their time.
alter table public.orders drop constraint orders_pickup_time_check;
alter table public.orders add constraint orders_pickup_time_check check (pickup_time in (
  '09:00-11:00', '11:00-13:00', '13:00-15:00', '15:00-17:00', '17:00-19:00',
  '09:00-12:00', '12:00-15:00'));
alter table public.orders add constraint orders_pickup_slot_day_check check (
  pickup_date <> '12/31' or pickup_time <> '17:00-19:00');
