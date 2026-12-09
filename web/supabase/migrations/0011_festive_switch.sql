-- Admin switch for the New Year look on the whole site (snow, festive colours). On by default.
alter table public.shop_settings add column festive boolean not null default true;
