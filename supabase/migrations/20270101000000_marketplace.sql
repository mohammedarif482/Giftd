-- Giftd marketplace.
-- Anything with a rule (prices, quotes, statuses, approvals) goes through a function in part 5.
-- The browser can read what the policies in part 4 allow, and write only the few columns granted there.

-- ---------- 1. Small checks ----------

create function public.valid_options(o jsonb) returns boolean language plpgsql immutable set search_path = '' as $$
declare g jsonb; c jsonb;
begin
  if o is null or jsonb_typeof(o) <> 'array' or jsonb_array_length(o) > 6 then return false; end if;
  for g in select * from jsonb_array_elements(o) loop
    if jsonb_typeof(g) <> 'object' or coalesce(jsonb_typeof(g->'name'), '') <> 'string' or length(btrim(g->>'name')) not between 1 and 40 then return false; end if;
    if g ? 'ask' and jsonb_typeof(g->'ask') <> 'boolean' then return false; end if;
    if coalesce(jsonb_typeof(g->'choices'), '') <> 'array' or jsonb_array_length(g->'choices') not between 1 and 30 then return false; end if;
    for c in select * from jsonb_array_elements(g->'choices') loop
      if jsonb_typeof(c) <> 'object' or coalesce(jsonb_typeof(c->'name'), '') <> 'string' or length(btrim(c->>'name')) not between 1 and 60 then return false; end if;
      if c ? 'add' and (jsonb_typeof(c->'add') <> 'number' or c->>'add' !~ '^[0-9]{1,7}$') then return false; end if;
      if c ? 'swatch' and (jsonb_typeof(c->'swatch') <> 'string' or c->>'swatch' !~ '^#[0-9A-Fa-f]{6}$') then return false; end if;
    end loop;
    if (select count(*) <> count(distinct x->>'name') from jsonb_array_elements(g->'choices') x) then return false; end if;
  end loop;
  return (select count(*) = count(distinct x->>'name') from jsonb_array_elements(o) x);
end $$;

-- A photo is either a file that ships with the site (public/img/<name>.jpg) or an upload in the "photos" bucket (<user>/<file>).
create function public.valid_photo(p text) returns boolean language sql immutable set search_path = '' as
$$ select p ~ '^([a-z0-9-]+|[0-9a-f-]{36}/[0-9a-f-]{36}\.jpg)$' $$;

-- ---------- 2. Tables ----------

create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  name text not null default '' check (length(name) <= 80),
  email text not null default '',
  phone text not null default '' check (length(phone) <= 20),
  address text not null default '' check (length(address) <= 400),
  pin text not null default '' check (pin ~ '^([1-9][0-9]{5})?$'),
  created_at timestamptz not null default now()
);

-- Super admins. Only added from the SQL editor, never from the app.
create table public.admins (user_id uuid primary key references public.profiles on delete cascade);

create table public.stores (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  owner uuid unique references public.profiles on delete set null, -- one store per account
  name text not null check (length(btrim(name)) between 2 and 60),
  maker text not null check (length(btrim(maker)) between 2 and 60),
  does text not null check (length(btrim(does)) between 2 and 80),
  about text not null default '' check (length(about) <= 1000),
  cover text check (public.valid_photo(cover)),
  cover_at text check (cover_at ~ '^[0-9]{1,3}%$'),
  photo text check (public.valid_photo(photo)),
  status text not null default 'pending' check (status in ('pending', 'live', 'rejected', 'paused')),
  review_note text not null default '',
  position int not null default 1000,
  created_at timestamptz not null default now()
);

create table public.pieces (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  store_id uuid not null references public.stores on delete cascade,
  name text not null check (length(btrim(name)) between 2 and 80),
  category text not null check (category in ('wear', 'home', 'portraits', 'jewellery')),
  section text not null default 'Pieces' check (length(btrim(section)) between 1 and 40),
  price int not null check (price between 1 and 10000000), -- rupees. For a personalised piece this is the "starting from" price
  days int not null check (days between 1 and 365),
  image text not null check (public.valid_photo(image)),
  image_w int check (image_w > 0),
  image_h int check (image_h > 0),
  alt text not null default '' check (length(alt) <= 200),
  about text not null default '' check (length(about) <= 1000),
  gift boolean not null default false,
  personalised boolean not null default false, -- true: agreed and ordered in chat. false: bought from the bag
  options jsonb not null default '[]' check (public.valid_options(options)),
  status text not null default 'live' check (status in ('live', 'hidden')),
  position int not null default 1000,
  created_at timestamptz not null default now()
);
create index on public.pieces (store_id);

-- One conversation between a buyer and a store about one thing to be made.
--   requested   the buyer has asked, the maker has not answered yet
--   discussing  both are working out what it should be
--   quoted      a quote is waiting for the buyer
--   accepted    the buyer said yes, and there is an order
--   cancelled   either side ended it
create table public.requests (
  id uuid primary key default gen_random_uuid(),
  buyer_id uuid not null references public.profiles on delete cascade,
  store_id uuid not null references public.stores on delete cascade,
  piece_id uuid references public.pieces on delete set null, -- empty when it is not about a listed piece
  buyer_name text not null,
  store_name text not null, -- copied, so a buyer still sees who they dealt with if the store is paused
  maker_name text not null,
  title text not null,
  choice jsonb not null default '{}',
  status text not null default 'requested' check (status in ('requested', 'discussing', 'quoted', 'accepted', 'cancelled')),
  last_text text not null default '',
  last_at timestamptz not null default now(),
  buyer_read_at timestamptz not null default now(),
  seller_read_at timestamptz not null default 'epoch',
  created_at timestamptz not null default now()
);
create index on public.requests (buyer_id, last_at desc);
create index on public.requests (store_id, last_at desc);

-- Quotes are never edited. Sending again replaces the one before it, so both sides can see what changed.
create table public.quotes (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.requests on delete cascade,
  version int not null,
  price int not null check (price between 1 and 10000000),
  days int not null check (days between 1 and 365),
  details text not null check (length(btrim(details)) between 5 and 2000),
  status text not null default 'open' check (status in ('open', 'changes', 'replaced', 'accepted', 'declined')),
  created_at timestamptz not null default now(),
  unique (request_id, version)
);
create unique index one_open_quote on public.quotes (request_id) where status = 'open';

create table public.messages (
  id bigint generated always as identity primary key,
  request_id uuid not null references public.requests on delete cascade,
  sender text not null check (sender in ('buyer', 'seller', 'system')),
  kind text not null check (kind in ('text', 'photo', 'quote', 'event')),
  body text not null default '' check (length(body) <= 2000),
  photo text,
  quote_id uuid references public.quotes on delete cascade,
  created_at timestamptz not null default now()
);
create index on public.messages (request_id, id);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  number text not null unique default 'G' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8)),
  buyer_id uuid references public.profiles on delete set null,
  store_id uuid not null references public.stores on delete restrict,
  request_id uuid unique references public.requests on delete set null, -- set when it was agreed in chat
  checkout_id uuid not null default gen_random_uuid(), -- one bag with several makers becomes one order per maker, sharing this
  checkout_hash text not null default '', -- what was sent with it, to tell a retry from a changed bag
  status text not null default 'placed' check (status in ('placed', 'making', 'dispatched', 'delivered', 'cancelled')),
  total int not null default 0,
  store_name text not null,
  name text not null,
  phone text not null,
  address text not null,
  pin text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (buyer_id, checkout_id, store_id)
);
create index on public.orders (store_id, created_at desc);

-- What was bought, copied at the time, so later edits to a piece never change a past order.
create table public.order_items (
  id bigint generated always as identity primary key,
  order_id uuid not null references public.orders on delete cascade,
  piece_id uuid references public.pieces on delete set null,
  name text not null,
  image text,
  choice jsonb not null default '{}',
  details text not null default '',
  days int not null,
  unit_price int not null,
  qty int not null check (qty between 1 and 99)
);
create index on public.order_items (order_id);

-- ---------- 3. Who is asking, and triggers ----------

create function public.is_admin() returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.admins where user_id = auth.uid()) $$;

create function public.owns_store(p_store uuid) returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.stores where id = p_store and owner = auth.uid()) $$;

create function public.in_request(p_request uuid) returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.requests r join public.stores s on s.id = r.store_id where r.id = p_request and auth.uid() in (r.buyer_id, s.owner)) $$;

create function public.new_user() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, name, email, phone)
  values (new.id, left(coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', ''), 80), coalesce(new.email, ''),
    case when coalesce(new.phone, '') = '' then '' else left('+' || ltrim(new.phone, '+'), 20) end);
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.new_user();

-- Turns a name into an address nobody else has
create function public.set_slug() returns trigger language plpgsql security definer set search_path = '' as $$
declare base text; n int := 1; taken boolean;
begin
  if coalesce(new.slug, '') <> '' then return new; end if;
  base := left(coalesce(nullif(btrim(regexp_replace(lower(new.name), '[^a-z0-9]+', '-', 'g'), '-'), ''), 'made'), 60);
  new.slug := base;
  loop
    execute format('select exists (select 1 from public.%I where slug = $1)', tg_table_name) into taken using new.slug;
    exit when not taken;
    n := n + 1;
    new.slug := base || '-' || n;
  end loop;
  return new;
end $$;
create trigger stores_slug before insert on public.stores for each row execute function public.set_slug();
create trigger pieces_slug before insert on public.pieces for each row execute function public.set_slug();

-- ---------- 4. Access ----------

revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;

alter table public.profiles enable row level security;
alter table public.admins enable row level security;
alter table public.stores enable row level security;
alter table public.pieces enable row level security;
alter table public.requests enable row level security;
alter table public.quotes enable row level security;
alter table public.messages enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;

grant select on public.stores, public.pieces to anon, authenticated;
grant select on public.profiles, public.requests, public.quotes, public.messages, public.orders, public.order_items to authenticated;
grant update (name, phone, address, pin) on public.profiles to authenticated;
grant update (name, maker, does, about, cover, cover_at, photo) on public.stores to authenticated;
grant insert (store_id, name, category, section, price, days, image, image_w, image_h, alt, about, gift, personalised, options, status) on public.pieces to authenticated;
grant update (name, category, section, price, days, image, image_w, image_h, alt, about, gift, personalised, options, status) on public.pieces to authenticated;

create policy "own profile" on public.profiles for select to authenticated using (id = (select auth.uid()) or (select public.is_admin()));
create policy "edit own profile" on public.profiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "live stores" on public.stores for select using (status = 'live');
create policy "own store" on public.stores for select to authenticated using (owner = (select auth.uid()) or (select public.is_admin()));
create policy "edit own store" on public.stores for update to authenticated using (owner = (select auth.uid()) or (select public.is_admin())) with check (owner = (select auth.uid()) or (select public.is_admin()));

create policy "live pieces" on public.pieces for select using (status = 'live' and exists (select 1 from public.stores s where s.id = store_id and s.status = 'live'));
create policy "own pieces" on public.pieces for select to authenticated using (public.owns_store(store_id) or (select public.is_admin()));
create policy "add pieces" on public.pieces for insert to authenticated with check (public.owns_store(store_id) or (select public.is_admin()));
create policy "edit pieces" on public.pieces for update to authenticated using (public.owns_store(store_id) or (select public.is_admin())) with check (public.owns_store(store_id) or (select public.is_admin()));

-- Admins can read conversations, to sort out a dispute, but only the two people in one can write in it.
create policy "own requests" on public.requests for select to authenticated using (buyer_id = (select auth.uid()) or public.owns_store(store_id) or (select public.is_admin()));
create policy "own quotes" on public.quotes for select to authenticated using (public.in_request(request_id) or (select public.is_admin()));
create policy "own messages" on public.messages for select to authenticated using (public.in_request(request_id) or (select public.is_admin()));

create policy "own orders" on public.orders for select to authenticated using (buyer_id = (select auth.uid()) or public.owns_store(store_id) or (select public.is_admin()));
create policy "own order items" on public.order_items for select to authenticated using (exists (select 1 from public.orders o where o.id = order_id));

-- ---------- 5. What people can do ----------
-- Errors raised here with plain "raise exception" are written for the person using the app and are shown as they are.

-- Keeps only the options a piece really has. With p_strict every option must be chosen.
create function public.clean_choice(p_options jsonb, p_choice jsonb, p_strict boolean) returns jsonb language plpgsql immutable set search_path = '' as $$
declare g jsonb; picked text; out jsonb := '{}';
begin
  for g in select * from jsonb_array_elements(p_options) loop
    picked := p_choice->>(g->>'name');
    if exists (select 1 from jsonb_array_elements(g->'choices') c where c->>'name' = picked) then
      out := out || jsonb_build_object(g->>'name', picked);
    elsif p_strict then
      raise exception 'Choose a % again. The options for this piece have changed.', lower(g->>'name');
    end if;
  end loop;
  return out;
end $$;

create function public.price_of(p_price int, p_options jsonb, p_choice jsonb) returns int language sql immutable set search_path = '' as $$
  select p_price + coalesce(sum((c->>'add')::int), 0)::int
  from jsonb_array_elements(p_options) g, jsonb_array_elements(g->'choices') c
  where c->>'name' = p_choice->>(g->>'name')
$$;

create function public.check_delivery(p_name text, p_phone text, p_address text, p_pin text) returns void language plpgsql immutable set search_path = '' as $$
begin
  if length(btrim(coalesce(p_name, ''))) not between 1 and 80 then raise exception 'Add your full name.'; end if;
  if coalesce(p_phone, '') !~ '^\+?[0-9][0-9 -]{8,17}$' then raise exception 'Check the mobile number.'; end if;
  if length(btrim(coalesce(p_address, ''))) not between 5 and 400 then raise exception 'Add the full delivery address.'; end if;
  if coalesce(p_pin, '') !~ '^[1-9][0-9]{5}$' then raise exception 'The PIN code should be six digits.'; end if;
end $$;

-- Internal: adds a message and moves the conversation to the top for both sides
create function public.post(p_request uuid, p_sender text, p_kind text, p_body text, p_photo text default null, p_quote uuid default null) returns void language plpgsql security definer set search_path = '' as $$
begin
  insert into public.messages (request_id, sender, kind, body, photo, quote_id) values (p_request, p_sender, p_kind, coalesce(p_body, ''), p_photo, p_quote);
  update public.requests set last_at = now(), last_text = case when p_kind = 'photo' and coalesce(p_body, '') = '' then 'Photo' else left(p_body, 140) end where id = p_request;
end $$;

-- Internal: locks a request and says which side the caller is on
create function public.my_side(p_request uuid) returns text language plpgsql security definer set search_path = '' as $$
declare r public.requests; o uuid;
begin
  select * into r from public.requests where id = p_request for update;
  select owner into o from public.stores where id = r.store_id;
  if r.buyer_id = auth.uid() then return 'buyer'; end if;
  if o = auth.uid() then return 'seller'; end if;
  raise exception 'This conversation is not available.';
end $$;

create function public.start_request(p_store text, p_piece text, p_choice jsonb, p_body text) returns uuid language plpgsql security definer set search_path = '' as $$
declare s public.stores; p public.pieces; who text; new_id uuid;
begin
  if auth.uid() is null then raise exception 'Sign in first.'; end if;
  select btrim(name) into who from public.profiles where id = auth.uid();
  if coalesce(who, '') = '' then raise exception 'Add your name first, so the maker knows who is asking.'; end if;
  select * into s from public.stores where slug = p_store and status = 'live';
  if s.id is null or s.owner is null then raise exception 'This maker is not taking requests yet.'; end if;
  if s.owner = auth.uid() then raise exception 'This is your own store.'; end if;
  if p_piece is not null then
    select * into p from public.pieces where slug = p_piece and store_id = s.id and status = 'live';
    if p.id is null then raise exception 'This piece is no longer available.'; end if;
  end if;
  if length(btrim(coalesce(p_body, ''))) not between 1 and 2000 then raise exception 'Tell the maker what you have in mind.'; end if;
  if (select count(*) from public.requests where buyer_id = auth.uid() and status in ('requested', 'discussing', 'quoted')) >= 20 then
    raise exception 'You have 20 open requests. Close one before starting another.';
  end if;
  insert into public.requests (buyer_id, store_id, piece_id, buyer_name, store_name, maker_name, title, choice)
  values (auth.uid(), s.id, p.id, who, s.name, s.maker, coalesce(p.name, 'Something new'), case when p.id is null then '{}' else public.clean_choice(p.options, coalesce(p_choice, '{}'), false) end)
  returning id into new_id;
  perform public.post(new_id, 'buyer', 'text', btrim(p_body));
  return new_id;
end $$;

create function public.send_message(p_request uuid, p_body text, p_photo text default null) returns void language plpgsql security definer set search_path = '' as $$
declare side text := public.my_side(p_request); st text;
begin
  select status into st from public.requests where id = p_request;
  if st = 'cancelled' then raise exception 'This request is closed.'; end if;
  if p_photo is not null and p_photo !~ ('^' || p_request || '/[0-9a-f-]{36}\.jpg$') then raise exception 'That photo could not be added.'; end if;
  if p_photo is null and btrim(coalesce(p_body, '')) = '' then raise exception 'Write a message first.'; end if;
  if length(coalesce(p_body, '')) > 2000 then raise exception 'That message is too long.'; end if;
  perform public.post(p_request, side, case when p_photo is null then 'text' else 'photo' end, btrim(coalesce(p_body, '')), p_photo);
  update public.requests set
    status = case when status = 'requested' and side = 'seller' then 'discussing' else status end,
    buyer_read_at = case when side = 'buyer' then now() else buyer_read_at end,
    seller_read_at = case when side = 'seller' then now() else seller_read_at end
  where id = p_request;
end $$;

create function public.mark_read(p_request uuid) returns void language sql security definer set search_path = '' as $$
  update public.requests r set
    buyer_read_at = case when r.buyer_id = auth.uid() then now() else r.buyer_read_at end,
    seller_read_at = case when s.owner = auth.uid() then now() else r.seller_read_at end
  from public.stores s
  where r.id = p_request and s.id = r.store_id
    and ((r.buyer_id = auth.uid() and r.buyer_read_at < r.last_at) or (s.owner = auth.uid() and r.seller_read_at < r.last_at))
$$;

-- The first quote, and every edited one after it
create function public.send_quote(p_request uuid, p_price int, p_days int, p_details text) returns void language plpgsql security definer set search_path = '' as $$
declare side text := public.my_side(p_request); st text; v int; q uuid;
begin
  if side <> 'seller' then raise exception 'Only the maker can send a quote.'; end if;
  select status into st from public.requests where id = p_request;
  if st not in ('requested', 'discussing', 'quoted') then raise exception 'This request is already %.', st; end if;
  if coalesce(p_price, 0) not between 1 and 10000000 then raise exception 'Check the price.'; end if;
  if coalesce(p_days, 0) not between 1 and 365 then raise exception 'Check the making time.'; end if;
  if length(btrim(coalesce(p_details, ''))) not between 5 and 2000 then raise exception 'Write down what was agreed.'; end if;
  update public.quotes set status = 'replaced' where request_id = p_request and status in ('open', 'changes');
  select coalesce(max(version), 0) + 1 into v from public.quotes where request_id = p_request;
  insert into public.quotes (request_id, version, price, days, details) values (p_request, v, p_price, p_days, btrim(p_details)) returning id into q;
  perform public.post(p_request, 'seller', 'quote', case when v = 1 then 'Sent a quote' else 'Sent an updated quote' end, null, q);
  update public.requests set status = 'quoted', seller_read_at = now() where id = p_request;
end $$;

-- Internal: the quote a buyer is answering, with its request locked. Refuses one that has been replaced in the meantime.
create function public.open_quote(p_quote uuid) returns public.quotes language plpgsql security definer set search_path = '' as $$
declare q public.quotes;
begin
  select * into q from public.quotes where id = p_quote;
  if q.id is null or public.my_side(q.request_id) <> 'buyer' then raise exception 'This quote is not available.'; end if;
  select * into q from public.quotes where id = p_quote; -- again, now that the request is locked
  if q.status <> 'open' then raise exception 'This quote is no longer open. Check the latest one.'; end if;
  return q;
end $$;

create function public.ask_changes(p_quote uuid, p_body text) returns void language plpgsql security definer set search_path = '' as $$
declare q public.quotes := public.open_quote(p_quote);
begin
  if length(btrim(coalesce(p_body, ''))) not between 1 and 2000 then raise exception 'Say what you would like changed.'; end if;
  update public.quotes set status = 'changes' where id = q.id;
  perform public.post(q.request_id, 'system', 'event', 'Changes asked for on quote ' || q.version);
  perform public.post(q.request_id, 'buyer', 'text', btrim(p_body));
  update public.requests set status = 'discussing', buyer_read_at = now() where id = q.request_id;
end $$;

create function public.accept_quote(p_quote uuid, p_name text, p_phone text, p_address text, p_pin text) returns uuid language plpgsql security definer set search_path = '' as $$
declare q public.quotes := public.open_quote(p_quote); r public.requests; new_id uuid; num text; pic text;
begin
  perform public.check_delivery(p_name, p_phone, p_address, p_pin);
  select * into r from public.requests where id = q.request_id;
  -- A paused store can finish what it started. One with no account can't.
  perform 1 from public.stores where id = r.store_id and owner is not null and status in ('live', 'paused') for share;
  if not found then raise exception 'This maker is not taking orders right now.'; end if;
  select image into pic from public.pieces where id = r.piece_id;
  insert into public.orders (buyer_id, store_id, store_name, request_id, total, name, phone, address, pin)
  values (r.buyer_id, r.store_id, r.store_name, r.id, q.price, btrim(p_name), btrim(p_phone), btrim(p_address), p_pin) returning id, number into new_id, num;
  insert into public.order_items (order_id, piece_id, name, image, choice, details, days, unit_price, qty)
  values (new_id, r.piece_id, r.title, pic, r.choice, q.details, q.days, q.price, 1);
  update public.quotes set status = 'accepted' where id = q.id;
  perform public.post(r.id, 'system', 'event', 'Quote accepted. Order ' || num || ' is confirmed');
  update public.requests set status = 'accepted', buyer_read_at = now() where id = r.id;
  return new_id;
end $$;

-- Declining a quote, or either side walking away before there is an order
create function public.cancel_request(p_request uuid) returns void language plpgsql security definer set search_path = '' as $$
declare side text := public.my_side(p_request); st text;
begin
  select status into st from public.requests where id = p_request;
  if st not in ('requested', 'discussing', 'quoted') then raise exception 'This request is already %.', st; end if;
  update public.quotes set status = 'declined' where request_id = p_request and status in ('open', 'changes');
  perform public.post(p_request, 'system', 'event', case when side = 'seller' then 'The maker closed this request' when st = 'quoted' then 'Quote declined. This request is cancelled' else 'The buyer cancelled this request' end);
  update public.requests set status = 'cancelled',
    buyer_read_at = case when side = 'buyer' then now() else buyer_read_at end,
    seller_read_at = case when side = 'seller' then now() else seller_read_at end
  where id = p_request;
end $$;

-- Checks out a bag of ready-made pieces. Prices come from here, never from the browser: p_expected is only what the buyer
-- saw, so they are told if it changed. Sending the same p_checkout twice gives back the first orders.
create function public.place_orders(p_checkout uuid, p_lines jsonb, p_expected int, p_name text, p_phone text, p_address text, p_pin text) returns setof public.orders language plpgsql security definer set search_path = '' as $$
declare l jsonb; p public.pieces; s public.stores; pick jsonb; unit int; n int; oid uuid; sum_all int := 0;
  hash text := md5(jsonb_build_array(p_lines, p_name, p_phone, p_address, p_pin)::text);
begin
  if auth.uid() is null then raise exception 'Sign in first.'; end if;
  if p_checkout is null then raise exception 'Something went wrong. Reload the page and try again.'; end if;
  perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text || p_checkout::text, 0));
  if exists (select 1 from public.orders where buyer_id = auth.uid() and checkout_id = p_checkout) then
    if exists (select 1 from public.orders where buyer_id = auth.uid() and checkout_id = p_checkout and checkout_hash <> hash) then
      raise exception 'Your earlier order went through. Look in Orders before ordering again.';
    end if;
    return query select * from public.orders where buyer_id = auth.uid() and checkout_id = p_checkout;
    return;
  end if;
  perform public.check_delivery(p_name, p_phone, p_address, p_pin);
  if coalesce(jsonb_typeof(p_lines), '') <> 'array' or jsonb_array_length(p_lines) not between 1 and 50 then raise exception 'Your bag is empty.'; end if;
  for l in select * from jsonb_array_elements(p_lines) loop
    select * into p from public.pieces where slug = l->>'slug' and status = 'live';
    select * into s from public.stores where id = p.store_id and status = 'live';
    if p.id is null or s.id is null then raise exception 'A piece in your bag is no longer available. Remove it to go on.'; end if;
    if p.personalised then raise exception '% is made to order. Ask for it in a message.', p.name; end if;
    if s.owner is null then raise exception '% is not taking orders yet.', s.name; end if;
    if s.owner = auth.uid() then raise exception '% is from your own store.', p.name; end if;
    if coalesce(l->>'qty', '') !~ '^[1-9][0-9]?$' then raise exception 'Check the quantity of %.', p.name; end if;
    n := (l->>'qty')::int;
    pick := public.clean_choice(p.options, coalesce(l->'choice', '{}'), true);
    unit := public.price_of(p.price, p.options, pick);
    insert into public.orders (buyer_id, store_id, store_name, checkout_id, checkout_hash, name, phone, address, pin)
    values (auth.uid(), s.id, s.name, p_checkout, hash, btrim(p_name), btrim(p_phone), btrim(p_address), p_pin)
    on conflict (buyer_id, checkout_id, store_id) do nothing;
    select id into oid from public.orders where buyer_id = auth.uid() and checkout_id = p_checkout and store_id = s.id;
    insert into public.order_items (order_id, piece_id, name, image, choice, days, unit_price, qty) values (oid, p.id, p.name, p.image, pick, p.days, unit, n);
    update public.orders set total = total + unit * n where id = oid;
    sum_all := sum_all + unit * n;
  end loop;
  if sum_all is distinct from p_expected then raise exception 'A price has changed since you opened your bag. Reload the page to see the new total.'; end if;
  return query select * from public.orders where buyer_id = auth.uid() and checkout_id = p_checkout;
end $$;

-- placed > making > dispatched > delivered. The buyer can cancel until making starts, the maker until it is dispatched.
create function public.set_order_status(p_order uuid, p_status text) returns void language plpgsql security definer set search_path = '' as $$
declare o public.orders; seller boolean;
begin
  select * into o from public.orders where id = p_order for update;
  seller := public.owns_store(o.store_id) or public.is_admin();
  if o.id is null or not (seller or coalesce(o.buyer_id = auth.uid(), false)) then raise exception 'This order is not available.'; end if;
  if not coalesce(
    (seller and (o.status, p_status) in (('placed', 'making'), ('making', 'dispatched'), ('dispatched', 'delivered'), ('placed', 'cancelled'), ('making', 'cancelled')))
    or (o.buyer_id = auth.uid() and o.status = 'placed' and p_status = 'cancelled'), false)
  then raise exception 'This order can’t be changed that way. Reload the page to see where it is.'; end if;
  update public.orders set status = p_status, updated_at = now() where id = o.id;
  if o.request_id is not null then
    perform public.post(o.request_id, 'system', 'event', 'Order ' || o.number || case p_status when 'making' then ' is being made' when 'cancelled' then ' was cancelled' else ' is ' || p_status end);
    -- Not news to whoever did it
    update public.requests set
      buyer_read_at = case when buyer_id = auth.uid() then now() else buyer_read_at end,
      seller_read_at = case when public.owns_store(store_id) then now() else seller_read_at end
    where id = o.request_id;
  end if;
end $$;

-- Asking to open a store, or asking again after a no
create function public.apply_store(p_name text, p_maker text, p_does text, p_about text) returns void language plpgsql security definer set search_path = '' as $$
declare s public.stores;
begin
  if auth.uid() is null then raise exception 'Sign in first.'; end if;
  if length(btrim(coalesce(p_name, ''))) not between 2 and 60 or length(btrim(coalesce(p_maker, ''))) not between 2 and 60
    or length(btrim(coalesce(p_does, ''))) not between 2 and 80 or length(btrim(coalesce(p_about, ''))) not between 1 and 1000 then
    raise exception 'Fill in every field.';
  end if;
  select * into s from public.stores where owner = auth.uid();
  if s.id is null then
    insert into public.stores (owner, name, maker, does, about) values (auth.uid(), btrim(p_name), btrim(p_maker), btrim(p_does), btrim(p_about));
  elsif s.status in ('pending', 'rejected') then
    update public.stores set name = btrim(p_name), maker = btrim(p_maker), does = btrim(p_does), about = btrim(p_about), status = 'pending', review_note = '' where id = s.id;
  else
    raise exception 'You already have a store.';
  end if;
end $$;

create function public.review_store(p_store uuid, p_status text, p_note text default '') returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Only an admin can do that.'; end if;
  if p_status is null or p_status not in ('live', 'rejected', 'paused') then raise exception 'Unknown status.'; end if;
  update public.stores set status = p_status, review_note = case when p_status = 'live' then '' else coalesce(p_note, '') end where id = p_store;
end $$;

-- Hands a store to an account, found by the email or phone it signs in with. An empty contact takes the store back.
create function public.assign_store(p_store uuid, p_contact text) returns void language plpgsql security definer set search_path = '' as $$
declare who uuid; c text := lower(btrim(coalesce(p_contact, ''))); digits text;
begin
  if not public.is_admin() then raise exception 'Only an admin can do that.'; end if;
  if c <> '' then
    digits := regexp_replace(c, '[^0-9]', '', 'g');
    if length(digits) = 10 then digits := '91' || digits; end if;
    select id into who from auth.users where (position('@' in c) > 0 and lower(email) = c) or (position('@' in c) = 0 and digits <> '' and phone = digits) limit 1;
    if who is null then raise exception 'No account uses that. Ask them to sign in to Giftd once first.'; end if;
    if exists (select 1 from public.stores where owner = who and id <> p_store) then raise exception 'That account already has a store.'; end if;
  end if;
  update public.stores set owner = who where id = p_store;
end $$;

-- Numbers for the front page of a portal. No store means all of Giftd, for admins.
create function public.portal_stats(p_store uuid default null) returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() and (p_store is null or not public.owns_store(p_store)) then raise exception 'This is not available.'; end if;
  return (select jsonb_build_object(
    'new_orders', count(*) filter (where status = 'placed'),
    'making', count(*) filter (where status = 'making'),
    'month_orders', count(*) filter (where status <> 'cancelled' and created_at > now() - interval '30 days'),
    'month_value', coalesce(sum(total) filter (where status <> 'cancelled' and created_at > now() - interval '30 days'), 0)
  ) from public.orders where p_store is null or store_id = p_store)
  || (select jsonb_build_object(
    'new_requests', count(*) filter (where status = 'requested'),
    'discussing', count(*) filter (where status = 'discussing'),
    'quoted', count(*) filter (where status = 'quoted')
  ) from public.requests where p_store is null or store_id = p_store)
  || (select jsonb_build_object('live_pieces', count(*)) from public.pieces p join public.stores s on s.id = p.store_id where p.status = 'live' and s.status = 'live' and (p_store is null or p.store_id = p_store))
  || case when p_store is null then jsonb_build_object(
    'pending_stores', (select count(*) from public.stores where status = 'pending'),
    'live_stores', (select count(*) from public.stores where status = 'live'),
    'people', (select count(*) from public.profiles)) else '{}' end;
end $$;

-- Supabase lets everyone call new functions, so close them all and open the ones the app uses
revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function public.is_admin(), public.owns_store(uuid), public.in_request(uuid) to anon, authenticated;
grant execute on function public.valid_options(jsonb), public.valid_photo(text),
  public.start_request(text, text, jsonb, text), public.send_message(uuid, text, text), public.mark_read(uuid), public.send_quote(uuid, int, int, text),
  public.ask_changes(uuid, text), public.accept_quote(uuid, text, text, text, text), public.cancel_request(uuid),
  public.place_orders(uuid, jsonb, int, text, text, text, text), public.set_order_status(uuid, text), public.apply_store(text, text, text, text),
  public.review_store(uuid, text, text), public.assign_store(uuid, text), public.portal_stats(uuid) to authenticated;

-- ---------- 6. Photos ----------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('photos', 'photos', true, 5242880, '{image/jpeg}'),  -- pieces and stores: anyone can see them
  ('chat', 'chat', false, 5242880, '{image/jpeg}');     -- sent in a conversation: only the people in it

create function public.chat_photo(p_path text, p_write boolean) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.requests r join public.stores s on s.id = r.store_id
    where r.id::text = split_part(p_path, '/', 1) and (not p_write or r.status <> 'cancelled')
    and (auth.uid() in (r.buyer_id, s.owner) or (not p_write and public.is_admin())))
$$;
create function public.can_add_photos() returns boolean language sql stable security definer set search_path = '' as
$$ select public.is_admin() or exists (select 1 from public.stores where owner = auth.uid()) $$;
revoke execute on function public.chat_photo(text, boolean), public.can_add_photos() from public, anon;
grant execute on function public.chat_photo(text, boolean), public.can_add_photos() to authenticated;

create policy "add shop photos" on storage.objects for insert to authenticated
  with check (bucket_id = 'photos' and split_part(name, '/', 1) = (select auth.uid())::text and (select public.can_add_photos()));
create policy "see chat photos" on storage.objects for select to authenticated using (bucket_id = 'chat' and public.chat_photo(name, false));
create policy "add chat photos" on storage.objects for insert to authenticated with check (bucket_id = 'chat' and public.chat_photo(name, true));

-- ---------- 7. Live updates ----------
-- Every change to a conversation or an order touches one of these rows. The policies above still decide who hears about it.
alter publication supabase_realtime add table public.requests, public.messages, public.orders;
