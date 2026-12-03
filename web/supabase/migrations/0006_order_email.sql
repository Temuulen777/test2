-- Optional customer e-mail for the order confirmation (sent once, after payment).
alter table public.orders
  add column email text check (email is null or (char_length(email) <= 200 and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$')),
  add column confirmation_sent_at timestamptz;
