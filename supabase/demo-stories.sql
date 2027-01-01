-- Example stories and highlights for the four sample stores, using the photos that ship with the site.
-- Stories last 24 hours, so run this again whenever you want fresh ones. It replaces only what it added itself,
-- and never touches a maker's own. Needs every file in supabase/migrations first.
begin;

create temp table demo (store text, highlight text, n int, hours_ago numeric, piece text, title text, body text) on commit drop;
insert into demo values
  -- On the store's story for 24 hours
  ('craft-aid', null, 1, 6, 'couple-canvas', 'Today’s canvas', 'One clear photo, then acrylic on canvas.'),
  ('craft-aid', null, 2, 4, 'festive-portrait', 'Down to the ornaments', 'A holiday scene drawn around someone you love.'),
  ('craft-aid', null, 3, 1, 'portrait-trio', 'Three moments, one style', 'A longer story for your shelf.'),
  ('pura-vida', null, 1, 7, 'woven-panels', 'Five panels, one wall', 'Colours and patterns can change panel by panel.'),
  ('pura-vida', null, 2, 2, 'bust-planter', 'The one everybody asks about', 'Sealed inside, with a drain plug.'),
  ('nadeem-shades', null, 1, 5, 'wedding-sneakers', 'Gold thread on red', 'Embroidered to match your outfit.'),
  ('nadeem-shades', null, 2, 1, 'fawn-shirt', 'Meet the fawn', 'Want a different animal? Ask, it is the same work.'),
  ('artidio', null, 1, 8, 'flower-pendant', 'Real flowers, set in resin', 'You can post your own, from a bouquet or a garden.'),
  ('artidio', null, 2, 3, 'botanical-print', 'Pick your plant', 'Painted and printed on cotton paper.'),
  -- Kept in highlights
  ('craft-aid', 'Portraits', 11, null, 'couple-canvas', 'Painted couple canvas', 'Acrylic on canvas, painted from one clear photo.'),
  ('craft-aid', 'Portraits', 12, null, 'family-portrait', 'Framed family portrait', 'Ink and watercolour from your album.'),
  ('craft-aid', 'Portraits', 13, null, 'festive-portrait', 'Festive portrait', 'Drawn down to the ornaments on the tree.'),
  ('craft-aid', 'How it works', 21, null, 'couple-canvas', 'Send one clear photo', 'That is all it takes to start.'),
  ('craft-aid', 'How it works', 22, null, 'couple-canvas', 'See a sketch first', 'You see it before any paint goes down.'),
  ('craft-aid', 'Sets', 31, null, 'portrait-trio', 'Set of three portraits', 'A good way to tell a longer story on a shelf.'),
  ('pura-vida', 'Woven', 11, null, 'woven-panels', 'Woven wall panels', 'Five hand-woven panels in box frames.'),
  ('pura-vida', 'Woven', 12, null, 'woven-panel', 'Single woven panel', 'One panel to start a wall, or to finish one.'),
  ('pura-vida', 'Planters', 21, null, 'bust-planters', 'Bust planters, set of four', 'Cast and finished by hand.'),
  ('pura-vida', 'Planters', 22, null, 'bust-planter', 'Bust planter', 'Sealed inside, so it holds a real plant.'),
  ('nadeem-shades', 'Embroidery', 11, null, 'fawn-shirt', 'Fawn embroidered shirt', 'A cotton shirt with a full-chest fawn.'),
  ('nadeem-shades', 'Embroidery', 12, null, 'wedding-sneakers', 'Wedding sneakers', 'Soft-soled, and covered in hand embroidery.'),
  ('nadeem-shades', 'Made to match', 21, null, 'wedding-sneakers', 'Send a photo of the fabric', 'The thread colours follow it.'),
  ('artidio', 'Flowers', 11, null, 'flower-pendant', 'Pressed flower pendant', 'A real flower set in clear resin.'),
  ('artidio', 'Prints', 21, null, 'botanical-wall', 'Botanical gallery wall', 'Comes with a paper hanging guide at full size.'),
  ('artidio', 'Prints', 22, null, 'botanical-print', 'Single botanical print', 'Choose the plant in a message.');

-- Take out what an earlier run added. Makers' own photos are uploads, with a / in the name.
delete from public.stories x using demo d, public.stores s where s.slug = d.store and x.store_id = s.id and x.title = d.title and x.photo not like '%/%';

insert into public.highlights (store_id, name, created_at)
select s.id, d.highlight, now() - interval '30 days' + min(d.n) * interval '1 minute'
from demo d join public.stores s on s.slug = d.store
where d.highlight is not null and not exists (select 1 from public.highlights h where h.store_id = s.id and lower(btrim(h.name)) = lower(d.highlight))
group by s.id, d.highlight;

insert into public.stories (store_id, highlight_id, piece_id, photo, title, body, created_at)
select s.id, h.id, p.id, p.image, d.title, d.body, case when d.highlight is null then now() - d.hours_ago * interval '1 hour' else now() - interval '30 days' + d.n * interval '1 minute' end
from demo d
join public.stores s on s.slug = d.store
join public.pieces p on p.slug = d.piece and p.store_id = s.id
left join public.highlights h on h.store_id = s.id and lower(btrim(h.name)) = lower(d.highlight)
where d.highlight is null or h.id is not null;

commit;
