-- Stories and highlights for stores.
-- A story shows on its store for 24 hours. Kept in a highlight, it stays there for as long as the maker wants.

create table public.highlights (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores on delete cascade,
  name text not null check (length(btrim(name)) between 1 and 20),
  created_at timestamptz not null default now()
);
create unique index highlight_names on public.highlights (store_id, lower(btrim(name)));

create table public.stories (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores on delete cascade,
  highlight_id uuid references public.highlights on delete set null, -- empty: gone from the store after 24 hours
  piece_id uuid references public.pieces on delete set null, -- what its button opens
  photo text not null check (public.valid_photo(photo)),
  title text not null check (length(btrim(title)) between 1 and 60),
  body text not null default '' check (length(body) <= 200),
  created_at timestamptz not null default now()
);
create index on public.stories (store_id, created_at desc);
create index on public.stories (highlight_id);
create index on public.stories (piece_id);

-- A story can only use its own store's highlights and pieces. The limits keep a store's page quick to load.
create function public.check_story() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.highlight_id is not null and not exists (select 1 from public.highlights where id = new.highlight_id and store_id = new.store_id) then raise exception 'That highlight is not in this store.'; end if;
  if new.piece_id is not null and not exists (select 1 from public.pieces where id = new.piece_id and store_id = new.store_id) then raise exception 'That piece is not in this store.'; end if;
  if tg_op = 'INSERT' and (select count(*) from public.stories where store_id = new.store_id and created_at > now() - interval '24 hours') >= 20 then raise exception 'You can add 20 stories a day. Try again tomorrow.'; end if;
  if new.highlight_id is not null and (select count(*) from public.stories where highlight_id = new.highlight_id and id <> new.id) >= 20 then raise exception 'A highlight holds 20 stories. Take one out first.'; end if;
  return new;
end $$;
create trigger stories_check before insert or update on public.stories for each row execute function public.check_story();

create function public.check_highlight() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.highlights where store_id = new.store_id) >= 10 then raise exception 'A store can have 10 highlights. Remove one first.'; end if;
  return new;
end $$;
create trigger highlights_check before insert on public.highlights for each row execute function public.check_highlight();
revoke execute on function public.check_story(), public.check_highlight() from public, anon, authenticated;

revoke all on public.highlights, public.stories from anon, authenticated;
alter table public.highlights enable row level security;
alter table public.stories enable row level security;
grant select on public.highlights, public.stories to anon, authenticated;
grant insert (store_id, name), update (name), delete on public.highlights to authenticated;
grant insert (store_id, highlight_id, piece_id, photo, title, body), update (highlight_id, piece_id, photo, title, body), delete on public.stories to authenticated;

create policy "live highlights" on public.highlights for select using (exists (select 1 from public.stores s where s.id = store_id and s.status = 'live'));
create policy "live stories" on public.stories for select using ((highlight_id is not null or created_at > now() - interval '24 hours') and exists (select 1 from public.stores s where s.id = store_id and s.status = 'live'));
create policy "own highlights" on public.highlights for all to authenticated using (public.owns_store(store_id) or (select public.is_admin())) with check (public.owns_store(store_id) or (select public.is_admin()));
create policy "own stories" on public.stories for all to authenticated using (public.owns_store(store_id) or (select public.is_admin())) with check (public.owns_store(store_id) or (select public.is_admin()));
