-- Pocket Zero (pay later) next to BYL/QPay: which way an order is paid, and Pocket's invoice for it.
alter table public.orders
  add column pay_method text not null default 'byl' check (pay_method in ('byl', 'pocket')),
  add column pocket_invoice_id bigint,
  add column pocket_qr text; -- the QR string Pocket gave; shown on the order page until it is paid
