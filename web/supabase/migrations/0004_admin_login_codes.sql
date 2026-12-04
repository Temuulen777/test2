-- Admin sign-in codes. The Worker e-mails a 6-digit code and a link (Cloudflare Email Service);
-- only SHA-256 hashes are stored. Each code lasts 10 minutes, is used once, and allows 5 tries.
create table public.admin_login_codes (
  id          bigint generated always as identity primary key,
  email       text not null,
  code_hash   text not null,
  token_hash  text not null unique,
  expires_at  timestamptz not null,
  attempts    smallint not null default 0,
  used_at     timestamptz,
  created_at  timestamptz not null default now()
);
create index admin_login_codes_email_idx on public.admin_login_codes (email, created_at desc);

alter table public.admin_login_codes enable row level security; -- no policy: server only
grant select, insert, update, delete on public.admin_login_codes to service_role;
grant usage, select on all sequences in schema public to service_role;
