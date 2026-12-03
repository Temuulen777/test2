-- Admins mark an order as handed to the customer at the branch.
alter table public.orders add column handed_at timestamptz, add column handed_by text;
create index orders_paid_idx on public.orders (paid_at desc) where status = 'paid';
