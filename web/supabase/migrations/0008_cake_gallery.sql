-- Extra photos for a cake page (the main one stays in `photo`), and the new photo shoot (WebP).
alter table public.cakes add column if not exists gallery text[] not null default '{}'
  check (cardinality(gallery) <= 8);

update public.cakes c set photo = v.photo, gallery = v.gallery
from (values
  (0, 'cake-1.webp', array['cake-1-2.webp','cake-1-3.webp']),
  (1, 'cake-2.webp', array['cake-2-2.webp','cake-2-3.webp']),
  (2, 'cake-3.webp', array['cake-3-2.webp','cake-3-3.webp']),
  (3, 'cake-4.webp', array['cake-4-2.webp','cake-4-3.webp']),
  (4, 'cake-5.webp', array['cake-5-2.webp','cake-5-3.webp']),
  (5, 'cake-6.webp', array['cake-6-2.webp','cake-6-3.webp']),
  (6, 'cake-7.webp', array['cake-7-2.webp','cake-7-3.webp']),
  (7, 'cake-8.webp', array['cake-8-2.webp','cake-8-3.webp']),
  (8, 'cake-9.webp', array['cake-9-2.webp','cake-9-3.webp'])
) as v(id, photo, gallery)
where c.id = v.id and c.photo = 'cake-' || (v.id + 1) || '.png'; -- only cakes still on the old photo
