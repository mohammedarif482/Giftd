-- Giftd's own highlights on the home page. Admins edit them under Highlights in the admin portal.
-- While there are none, the home page shows the built-in ones from lib/highlights.ts.

create table public.home_highlights (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(btrim(name)) between 1 and 20),
  cover text check (public.valid_photo(cover)), -- empty: the first slide's photo
  position int not null,
  created_at timestamptz not null default now()
);

create table public.home_slides (
  id uuid primary key default gen_random_uuid(),
  highlight_id uuid not null references public.home_highlights on delete cascade,
  tag text not null check (length(btrim(tag)) between 1 and 60),
  title text not null check (length(btrim(title)) between 1 and 80),
  body text not null default '' check (length(body) <= 300),
  photo text check (public.valid_photo(photo)),
  piece_id uuid references public.pieces on delete cascade, -- what its button opens: a piece, a store or nothing
  store_id uuid references public.stores on delete cascade,
  position int not null,
  created_at timestamptz not null default now(),
  check (piece_id is null or store_id is null)
);
create index on public.home_slides (highlight_id, position);
create index on public.home_slides (piece_id);
create index on public.home_slides (store_id);

revoke all on public.home_highlights, public.home_slides from anon, authenticated;
alter table public.home_highlights enable row level security;
alter table public.home_slides enable row level security;
grant select on public.home_highlights, public.home_slides to anon, authenticated;
grant insert, update, delete on public.home_highlights, public.home_slides to authenticated;

create policy "see home highlights" on public.home_highlights for select using (true);
create policy "see home slides" on public.home_slides for select using (true);
create policy "admins edit home highlights" on public.home_highlights for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admins edit home slides" on public.home_slides for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
