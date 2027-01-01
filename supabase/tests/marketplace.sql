-- Checks the marketplace rules. See run.sh. Everything here is undone at the end.
\set QUIET on
\set ON_ERROR_STOP on
begin;
create schema t; grant usage, create on schema t to anon, authenticated;
create function t.ok(b boolean, what text) returns void language plpgsql as $$ begin if b is not true then raise exception 'FAILED: %', what; end if; raise notice 'ok   %', what; end $$;
-- Runs a statement that must be refused, with an error containing "part"
create function t.no(stmt text, part text, what text) returns void language plpgsql as $$
begin
  begin execute stmt; exception when others then
    if position(lower(part) in lower(sqlerrm)) = 0 then raise exception 'FAILED: % (wrong error: %)', what, sqlerrm; end if;
    raise notice 'ok   %', what; return;
  end;
  raise exception 'FAILED: % (it was allowed)', what;
end $$;
create function t.act(who text) returns void language sql as $$ select set_config('request.jwt.claims', case who when '' then '' else '{"sub":"00000000-0000-0000-0000-00000000000' || who || '"}' end, true) $$;
-- 1 admin, 2 seller, 3 buyer, 4 stranger, 5 another seller
insert into auth.users (id, email, phone, raw_user_meta_data) select ('00000000-0000-0000-0000-00000000000' || n)::uuid, 'u' || n || '@test.dev', '91900000000' || n, jsonb_build_object('full_name', 'User ' || n) from generate_series(1, 5) n;
insert into public.admins values ('00000000-0000-0000-0000-000000000001');
create temp table ids (k text primary key, v text); grant all on ids to anon, authenticated;
create function t.id(key text) returns uuid language sql as $$ select v::uuid from ids where k = key $$;
insert into public.stores (slug, name, maker, does, status) values ('nobody', 'Nobody Yet', 'No One', 'Things', 'live');

-- Opening a store
set local role authenticated; select t.act('2');
select public.apply_store('Clay & Co', 'Meera Das', 'Pots', 'Hand thrown pots.');
insert into ids select 'store', id from public.stores where owner = auth.uid();
select t.ok((select status = 'pending' and slug = 'clay-co' from public.stores where id = t.id('store')), 'an application waits as pending');
select t.no('update public.stores set status = ''live''', 'permission denied', 'a seller cannot approve themselves');
select t.no(format('select public.review_store(%L, ''live'')', t.id('store')), 'only an admin', 'nor through the function');
select t.no('insert into public.admins values (auth.uid())', 'permission denied', 'nobody can make themselves admin');
insert into public.pieces (store_id, name, category, price, days, image, options) values (t.id('store'), 'Clay mug', 'home', 500, 5, 'print', '[{"name":"Size","ask":true,"choices":[{"name":"Small"},{"name":"Large","add":200}]}]');
insert into public.pieces (store_id, name, category, price, days, image, personalised) values (t.id('store'), 'Name plate', 'home', 1000, 9, 'print', true);
select t.no(format('insert into public.pieces (store_id, name, category, price, days, image, options) values (%L, ''Bad'', ''home'', 5, 5, ''print'', ''[{"name":"x"}]'')', t.id('store')), 'check constraint', 'broken options are refused');
select t.no(format('insert into public.pieces (store_id, name, category, price, days, image) values (%L, ''Bad'', ''home'', 5, 5, ''https://evil.test/x.jpg'')', t.id('store')), 'check constraint', 'photos from other sites are refused');
select t.act('5');
select t.no(format('insert into public.pieces (store_id, name, category, price, days, image) values (%L, ''Mine'', ''home'', 5, 5, ''print'')', t.id('store')), 'row-level security', 'nobody can add to another store');
update public.pieces set price = 1 where slug = 'clay-mug';
set local role anon; select t.act('');
select t.ok(not exists (select 1 from public.pieces where slug = 'clay-mug'), 'pieces of a pending store are not public');
select t.no('select * from public.orders', 'permission denied', 'visitors cannot read orders');
set local role authenticated; select t.act('1');
select public.review_store(t.id('store'), 'live');
set local role anon; select t.act('');
select t.ok((select price = 500 from public.pieces where slug = 'clay-mug'), 'once approved its pieces are public, with the price untouched by a stranger');

-- Stories and highlights
set local role anon; select t.act('');
select t.ok((select count(*) = 25 and count(*) filter (where highlight_id is null) = 9 from public.stories) and (select count(*) = 9 from public.highlights), 'the example stories show, once each after two runs');
set local role authenticated; select t.act('2');
insert into public.highlights (store_id, name) values (t.id('store'), 'Mugs');
insert into ids select 'hl', id from public.highlights where store_id = t.id('store');
insert into public.stories (store_id, photo, title) values (t.id('store'), 'print', 'Kiln day');
insert into public.stories (store_id, photo, title, highlight_id, piece_id) values (t.id('store'), 'print', 'Kept', t.id('hl'), (select id from public.pieces where slug = 'clay-mug'));
select t.no(format('insert into public.highlights (store_id, name) values (%L, '' mugs'')', t.id('store')), 'duplicate key', 'two highlights cannot share a name');
select t.no(format('insert into public.stories (store_id, photo, title) values (%L, ''https://evil.test/x.jpg'', ''x'')', t.id('store')), 'check constraint', 'a story''s photo must be ours');
select t.no(format('insert into public.stories (store_id, photo, title, piece_id) values (%L, ''print'', ''x'', (select id from public.pieces where slug = ''fawn-shirt''))', t.id('store')), 'not in this store', 'a story cannot link to another store''s piece');
select t.no('update public.stories set created_at = now()', 'permission denied', 'a maker cannot restart a story''s 24 hours');
select t.act('5');
select t.no(format('insert into public.stories (store_id, photo, title) values (%L, ''print'', ''x'')', t.id('store')), 'row-level security', 'nobody can add a story to another store');
delete from public.stories; delete from public.highlights; update public.stories set title = 'Changed';
set local role anon; select t.act('');
select t.ok((select count(*) = 2 and bool_and(title <> 'Changed') from public.stories where store_id = t.id('store')), 'visitors see a new story, untouched by a stranger');
select t.no(format('insert into public.stories (store_id, photo, title) values (%L, ''print'', ''x'')', t.id('store')), 'permission denied', 'visitors cannot add one');
reset role; update public.stories set created_at = now() - interval '25 hours' where store_id = t.id('store');
set local role anon;
select t.ok((select count(*) = 1 and min(title) = 'Kept' from public.stories where store_id = t.id('store')), 'after 24 hours only the one in a highlight is left');
set local role authenticated; select t.act('2');
select t.ok((select count(*) = 2 from public.stories where store_id = t.id('store')), 'its maker still sees both');
delete from public.highlights where id = t.id('hl');
select t.ok((select count(*) = 2 and count(highlight_id) = 0 from public.stories where store_id = t.id('store')), 'removing a highlight leaves its stories with the maker');
select t.no(format('insert into public.stories (store_id, photo, title) select %L, ''print'', ''x'' from generate_series(1, 21)', t.id('store')), '20 stories a day', 'there is a daily limit');
set local role anon; select t.act('');

-- The home page's highlights
set local role authenticated; select t.act('2');
select t.no('insert into public.home_highlights (name, position) values (''Mine'', 0)', 'row-level security', 'a maker cannot add to the home page');
select t.act('1');
insert into public.home_highlights (name, position) values ('Offers', 0);
insert into public.home_slides (highlight_id, tag, title, piece_id, position) select h.id, 'Offer', 'Mugs', p.id, 0 from public.home_highlights h, public.pieces p where p.slug = 'clay-mug';
select t.no('update public.home_slides set store_id = (select id from public.stores where slug = ''clay-co'')', 'check constraint', 'a slide opens one thing, not two');
select t.act('2'); update public.home_slides set title = 'Changed'; delete from public.home_highlights;
set local role anon; select t.act('');
select t.ok((select count(*) = 1 and min(title) = 'Mugs' from public.home_slides), 'visitors see what the admin added, untouched by a maker');

-- Buying ready-made
set local role authenticated; select t.act('3');
create function t.buy(checkout int, lines text, expected int) returns text language sql as $$ select format('select * from public.place_orders(%L, %L, %s, ''Bea'', ''+91 9000000003'', ''1 Main Road, Kochi'', ''682001'')', '00000000-0000-0000-0000-0000000001' || checkout, lines, expected) $$;
select t.no(t.buy(10, '[{"slug":"clay-mug","choice":{"Size":"Large"},"qty":2}]', 2), 'price has changed', 'a made-up total is refused');
select t.no(t.buy(10, '[{"slug":"clay-mug","choice":{},"qty":1}]', 500), 'choose a size', 'a missing option is refused');
select t.no(t.buy(10, '[{"slug":"clay-mug","choice":{"Size":"Small"},"qty":-5}]', 500), 'quantity', 'a negative quantity is refused');
select t.no(t.buy(10, '[{"slug":"name-plate","choice":{},"qty":1}]', 1000), 'made to order', 'a personalised piece cannot be bought from the bag');
select * from public.place_orders('00000000-0000-0000-0000-000000000111', '[{"slug":"clay-mug","choice":{"Size":"Large"},"qty":2}]', 1400, 'Bea', '+91 9000000003', '1 Main Road, Kochi', '682001') \g /dev/null
select * from public.place_orders('00000000-0000-0000-0000-000000000111', '[{"slug":"clay-mug","choice":{"Size":"Large"},"qty":2}]', 1400, 'Bea', '+91 9000000003', '1 Main Road, Kochi', '682001') \g /dev/null
select t.ok((select count(*) = 1 and max(total) = 1400 from public.orders), 'an order is placed at the database''s price, once, even if sent twice');
insert into ids select 'order', id from public.orders;
select t.no(t.buy(11, '[{"slug":"clay-mug","choice":{"Size":"Large"},"qty":3}]', 2100), 'earlier order went through', 'a changed bag sent with an old checkout is not mistaken for a retry');
select t.no(format('select public.set_order_status(%L, ''delivered'')', t.id('order')), 'changed that way', 'a buyer cannot mark it delivered');
select t.act('4');
select t.ok((select count(*) = 0 from public.orders) and (select count(*) = 0 from public.order_items), 'a stranger sees no orders');
select t.no(format('select public.set_order_status(%L, ''cancelled'')', t.id('order')), 'not available', 'nor can they cancel one');
select t.act('2');
select t.no(t.buy(12, '[{"slug":"clay-mug","choice":{"Size":"Small"},"qty":1}]', 500), 'own store', 'a seller cannot buy from themselves');
select public.set_order_status(t.id('order'), 'making');
select t.act('3');
select t.no(format('select public.set_order_status(%L, ''cancelled'')', t.id('order')), 'changed that way', 'a buyer cannot cancel once making has started');

-- Asking for something personalised
select t.no('select public.start_request(''nobody'', null, ''{}'', ''Hi'')', 'not taking requests', 'a store without an account takes no requests');
insert into ids select 'req', public.start_request('clay-co', 'name-plate', '{"junk":"x"}', 'For my sister');
select t.ok((select status = 'requested' and choice = '{}' from public.requests), 'a request starts as requested, junk options dropped');
select t.no(format('select public.send_quote(%L, 1, 1, ''cheap please'')', t.id('req')), 'only the maker', 'a buyer cannot quote');
select t.no('insert into public.messages (request_id, sender, kind) values (t.id(''req''), ''seller'', ''text'')', 'permission denied', 'nobody can write messages directly');
select t.act('4');
select t.ok((select count(*) = 0 from public.requests) and (select count(*) = 0 from public.messages), 'a stranger sees no conversation');
select t.no(format('select public.send_message(%L, ''hi'')', t.id('req')), 'not available', 'nor can they join it');
select t.act('5');
select t.no(format('select public.send_quote(%L, 1, 1, ''stolen deal'')', t.id('req')), 'not available', 'another seller cannot quote on it');
select t.act('2');
select t.ok((select seller_read_at < last_at and isfinite(seller_read_at) from public.requests), 'it is unread for the maker');
select public.mark_read(t.id('req'));
select public.send_message(t.id('req'), 'Which colour?');
select t.ok((select status = 'discussing' and seller_read_at >= last_at from public.requests), 'the maker''s first answer starts the discussion');
select public.send_quote(t.id('req'), 1200, 7, 'Blue plate, name Anu');
insert into ids select 'q1', id from public.quotes where status = 'open';
select public.send_quote(t.id('req'), 1100, 7, 'Blue plate, name Anu, no border');
insert into ids select 'q2', id from public.quotes where status = 'open';
select t.no(format('select public.accept_quote(%L, ''a'', ''9000000003'', ''1 Main Road'', ''682001'')', t.id('q2')), 'not available', 'the maker cannot accept their own quote');
select t.act('3');
select t.ok((select status = 'quoted' from public.requests) and (select count(*) = 2 from public.quotes), 'an edited quote replaces the first, and both stay visible');
select t.no(format('select public.accept_quote(%L, ''Bea'', ''9000000003'', ''1 Main Road'', ''682001'')', t.id('q1')), 'no longer open', 'the replaced quote cannot be accepted');
select public.ask_changes(t.id('q2'), 'Could it be 1000?');
select t.ok((select status = 'discussing' from public.requests), 'asking for changes goes back to discussing');
select t.act('2'); select public.send_quote(t.id('req'), 1000, 7, 'Blue plate, name Anu, final');
insert into ids select 'q3', id from public.quotes where status = 'open';
select t.act('3');
select t.no(format('select public.accept_quote(%L, ''Bea'', ''9000000003'', ''1 Main Road'', ''12'')', t.id('q3')), 'pin code', 'a bad address is refused');
insert into ids select 'order2', public.accept_quote(t.id('q3'), 'Bea', '9000000003', '1 Main Road', '682001');
select t.ok((select status = 'accepted' from public.requests) and (select total = 1000 and status = 'placed' from public.orders where id = t.id('order2')), 'accepting makes an order at the quoted price');
select t.no(format('select public.accept_quote(%L, ''Bea'', ''9000000003'', ''1 Main Road'', ''682001'')', t.id('q3')), 'no longer open', 'it cannot be accepted twice');
select t.no(format('select public.cancel_request(%L)', t.id('req')), 'already accepted', 'nor declined afterwards');

select t.act('2'); select public.set_order_status(t.id('order2'), 'making');
select t.ok((select seller_read_at >= last_at and buyer_read_at < last_at + interval '1 second' from public.requests), 'an order update is not unread for the maker who made it');
select t.act('3');

-- Declining
insert into ids select 'req2', public.start_request('clay-co', 'name-plate', null, 'Another');
select t.act('2'); select public.send_quote(t.id('req2'), 900, 3, 'Small plate');
select t.act('3'); select public.cancel_request(t.id('req2'));
select t.ok((select status = 'cancelled' from public.requests where id = t.id('req2')) and (select status = 'declined' from public.quotes where request_id = t.id('req2')), 'declining a quote cancels the request');
select t.no(format('select public.send_message(%L, ''wait'')', t.id('req2')), 'closed', 'a cancelled request takes no more messages');

-- Photos
insert into storage.objects (bucket_id, name) values ('chat', t.id('req') || '/a.jpg');
select t.no(format('insert into storage.objects (bucket_id, name) values (''chat'', ''%s/a.jpg'')', t.id('req2')), 'row-level security', 'no photos into a closed request');
select t.no('insert into storage.objects (bucket_id, name) values (''photos'', auth.uid() || ''/a.jpg'')', 'row-level security', 'buyers cannot upload shop photos');
select t.act('4'); select t.ok((select count(*) = 0 from storage.objects), 'a stranger sees no chat photos');
select t.no('select public.portal_stats()', 'not available', 'nor Giftd''s numbers');
select t.ok((select count(*) = 1 from public.profiles), 'nor anyone else''s profile');
select t.act('2'); select t.ok((select count(*) = 1 from public.profiles), 'a seller cannot read buyers'' profiles');
select t.ok((public.portal_stats(t.id('store'))->>'month_value')::int = 2400, 'a seller sees their own numbers');

-- A store taken back after it quoted
select t.act('3'); insert into ids select 'req3', public.start_request('clay-co', 'name-plate', null, 'Third');
select t.act('2'); select public.send_quote(t.id('req3'), 900, 3, 'Small plate');
insert into ids select 'q4', id from public.quotes where request_id = t.id('req3');
select t.act('1'); select public.assign_store(t.id('store'), '');
select t.act('3'); select t.no(format('select public.accept_quote(%L, ''Bea'', ''9000000003'', ''1 Main Road'', ''682001'')', t.id('q4')), 'not taking orders', 'its quote cannot be accepted');
select t.act('1'); select public.assign_store(t.id('store'), 'u2@test.dev');

-- Admin
select t.ok((select count(*) = 5 from public.profiles) and (select count(*) = 2 from public.orders) and (public.portal_stats()->>'people')::int = 5, 'the admin sees everyone and every order');
select t.no(format('select public.send_message(%L, ''hello'')', t.id('req')), 'not available', 'the admin can read a conversation but not write in it');
select t.no(format('select public.assign_store((select id from public.stores where slug = ''nobody''), ''u2@test.dev'')'), 'already has a store', 'one store per account');
select public.assign_store((select id from public.stores where slug = 'nobody'), '90000 00005');
select t.ok((select owner = '00000000-0000-0000-0000-000000000005' from public.stores where slug = 'nobody'), 'a store can be handed over by phone number');
select public.review_store(t.id('store'), 'paused');
select t.act('3'); select t.no(t.buy(13, '[{"slug":"clay-mug","choice":{"Size":"Small"},"qty":1}]', 500), 'no longer available', 'a paused store sells nothing');
select t.ok((select bool_and(store_name = 'Clay & Co' and maker_name = 'Meera Das') from public.requests) and (select bool_and(store_name = 'Clay & Co') from public.orders), 'its buyers still see who they dealt with');
rollback;
