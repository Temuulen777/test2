-- This project does not grant table rights to the API roles by default, so grant them here.
-- RLS still decides which rows anon/authenticated see; service_role (the server) passes RLS.

grant select, insert, update, delete on public.orders, public.order_items, public.webhook_events, public.cakes, public.admins to service_role;
grant usage, select on all sequences in schema public to service_role;

-- Public menu (policy "cakes are public" shows only cakes that are not hidden)
grant select on public.cakes to anon, authenticated;
-- Signed-in customers read their own orders (policies "own orders", "own order items")
grant select on public.orders, public.order_items to authenticated;
