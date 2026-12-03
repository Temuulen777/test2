-- Cakes move from lib/catalog.ts into the database, so admins can edit them at /admin.
-- Admin e-mails go in public.admins by hand (SQL editor); they are not kept in the repo.

create table public.cakes (
  id         smallint primary key,            -- never changes: cart keys use it ("3", "3-15")
  slug       text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 40),
  name       text not null check (char_length(name) between 1 and 60),
  sizes      smallint[] not null check (cardinality(sizes) between 1 and 2 and sizes <@ array[15, 21]::smallint[]),
  price15    integer check (price15 > 0),      -- ₮
  price21    integer check (price21 > 0),      -- ₮
  photo      text not null check (char_length(photo) between 1 and 500), -- file in /public/assets, or a full URL
  code       text check (char_length(code) <= 20),
  feature_mn text check (char_length(feature_mn) <= 1000),
  feature_en text check (char_length(feature_en) <= 1000),
  sort       smallint not null default 0,
  hidden     boolean not null default false,
  updated_at timestamptz not null default now(),
  updated_by text,
  -- every size on sale has a price
  check (not (15 = any(sizes)) or price15 is not null),
  check (not (21 = any(sizes)) or price21 is not null)
);

create table public.admins (
  email      text primary key check (email = lower(email)),
  created_at timestamptz not null default now()
);

alter table public.cakes  enable row level security;
alter table public.admins enable row level security;

-- The menu is public; only the server (service role) writes it. admins: no policy, server only.
create policy "cakes are public" on public.cakes for select to anon, authenticated using (not hidden);

-- Photos uploaded from /admin
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('cake-photos', 'cake-photos', true, 5242880, array['image/png', 'image/jpeg', 'image/webp']);

-- The cakes the site launched with
insert into public.cakes (id, slug, name, sizes, price15, price21, photo, code, feature_mn, feature_en, sort) values
  (0, 'red-velvet',        'Red Velvet Cake',      '{15,21}', 89800, 139800, 'cake-1.png', '2710030', null, null, 0),
  (1, 'oreo-cheese',       'Oreo Cheese Cake',     '{21}',    89800, 139800, 'cake-2.png', null, null, null, 1),
  (2, 'strawberry',        'Strawberry Cake',      '{15,21}', 89800, 129800, 'cake-3.png', null, null, null, 2),
  (3, 'rich-cheese',       'Rich Cheese Cake',     '{21}',    89800, 139800, 'cake-4.png', null, null, null, 3),
  (4, 'matilda',           'Matilda Cake',         '{15}',    89800, 99800,  'cake-5.png', null, null, null, 4),
  (5, 'oreo',              'Oreo Cake',            '{15,21}', 89800, 139800, 'cake-6.png', null, null, null, 5),
  (6, 'real-tiramisu',     'Real Tiramisu Cake',   '{15,21}', 89800, 119800, 'cake-7.png', null,
     'Какаоны нунтгаар бүрсэн, зөөлөн маскарпоне кремтэй сонгодог тирамису бялуу. Кофены анхилуун амттай баярын ширээний сонголт.',
     'A classic tiramisu with soft mascarpone cream under a dusting of cocoa — a coffee-scented pick for the holiday table.', 6),
  (7, 'gangnam-passion',   'Gangnam Passion Cake', '{21}',    89800, 109800, 'cake-8.png', null, null, null, 7),
  (8, 'choco-blue-velvet', 'Choco Blue Velvet',    '{15,21}', 89800, 139800, 'cake-9.png', null, null, null, 8);
