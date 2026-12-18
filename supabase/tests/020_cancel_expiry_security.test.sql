-- Cancellation releases stock, unconfirmed orders expire, tracking leaks nothing,
-- private data (costs, suppliers, outbox) is unreachable from client roles.
begin;
create extension if not exists pgtap with schema extensions;
select plan(19);

insert into auth.users (id, email, aud, role) values
  ('00000000-0000-0000-0000-00000000000c', 'c@test.local', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-0000000000f2', 'support@test.local', 'authenticated', 'authenticated');
insert into public.staff_members (user_id, full_name) values ('00000000-0000-0000-0000-0000000000f2', 'Support');
insert into public.staff_roles (user_id, role_id)
  select '00000000-0000-0000-0000-0000000000f2', id from public.roles where key = 'customer_support';
insert into public.categories (id, slug) values ('10000000-0000-0000-0000-000000000001', 'shirts');
insert into public.products (id, slug, gender, primary_category_id, base_price_minor) values
  ('20000000-0000-0000-0000-000000000001', 'linen-shirt', 'men', '10000000-0000-0000-0000-000000000001', 450000);
insert into public.product_translations (product_id, locale, name) values ('20000000-0000-0000-0000-000000000001', 'ar', 'قميص');
update public.products set status = 'published' where id::text like '20000000-%';
insert into public.product_variants (id, product_id, sku) values ('30000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001', 'SHIRT-M');
select private.apply_movement('30000000-0000-0000-0000-000000000001', private.default_location(), 'receipt', 4, 0, 0, 0, 'test', 'receipt', null);
insert into private.variant_costs (variant_id, unit_cost_minor) values ('30000000-0000-0000-0000-000000000001', 200000);
insert into public.shipping_zones (id, code, name) values ('40000000-0000-0000-0000-000000000001', 'north', 'North');
insert into public.shipping_zone_regions (zone_id, region_id) values ('40000000-0000-0000-0000-000000000001', 16);
insert into public.shipping_rates (zone_id, method_id, price_minor)
  select '40000000-0000-0000-0000-000000000001', id, 50000 from public.shipping_methods where code = 'home';

create function pg_temp.req(p_key text, p_qty int, p_phone text) returns jsonb language sql as $$
  select jsonb_build_object('idempotency_key', p_key, 'locale', 'ar',
    'items', jsonb_build_array(jsonb_build_object('variant_id', '30000000-0000-0000-0000-000000000001', 'quantity', p_qty)),
    'contact', jsonb_build_object('full_name', 'Karim Test', 'phone', p_phone),
    'address', jsonb_build_object('region_id', 16,
       'municipality_id', (select id from public.municipalities where region_id = 16 order by id limit 1), 'address_line', 'Rue 1'),
    'shipping_method', 'home', 'expected_total_minor', 450000 * p_qty + 50000);
$$;
grant execute on function pg_temp.req(text, int, text) to authenticated;

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000c","role":"authenticated"}';
create temp table o1 as select (public.checkout_place_order(pg_temp.req('60000000-0000-0000-0000-000000000001', 2, '+213661111111')) ->> 'order_id')::uuid as id;
create temp table o2 as select (public.checkout_place_order(pg_temp.req('60000000-0000-0000-0000-000000000002', 2, '+213661111111')) ->> 'order_id')::uuid as id;
select throws_like($$ select public.checkout_place_order(pg_temp.req('60000000-0000-0000-0000-000000000003', 1, '+213661111111')) $$,
  'insufficient_stock:%', 'cannot oversell: stock fully reserved');
reset role;
select is((select reserved from public.inventory_levels where variant_id = '30000000-0000-0000-0000-000000000001'), 4, 'all 4 units reserved');
select is((select user_id from public.customers where phone = '+213661111111'), '00000000-0000-0000-0000-00000000000c'::uuid,
  'registered customer record linked to the account');

-- Customer self-cancels a pending order (Q12): stock released.
grant select on o1, o2 to authenticated, anon;
set local role authenticated;
select is(public.order_transition((select id from o1), 'cancelled', 'changed my mind') ->> 'status', 'cancelled', 'customer cancels own pending order');
reset role;
select is((select reserved from public.inventory_levels where variant_id = '30000000-0000-0000-0000-000000000001'), 2, 'cancellation released 2 units');
select is((select status from public.stock_reservations where order_id = (select id from o1)), 'released', 'reservation marked released');

-- The per-phone daily limit (3) counts cancelled orders too.
set local role authenticated;
select lives_ok($$ select public.checkout_place_order(pg_temp.req('60000000-0000-0000-0000-000000000004', 1, '+213661111111')) $$, 'third order of the day');
select throws_ok($$ select public.checkout_place_order(pg_temp.req('60000000-0000-0000-0000-000000000005', 1, '+213661111111')) $$,
  'P0001', 'rate_limited: too many orders for this phone number today', 'fourth order for the same phone is refused (Q11)');
reset role;

-- Expiry of unconfirmed orders (Q10).
update public.orders set expires_at = now() - interval '1 minute' where id = (select id from o2);
update public.orders set expires_at = now() + interval '1 hour' where status = 'pending' and id <> (select id from o2);
select is(private.expire_unconfirmed_orders(), 1, 'one order expired');
select is((select status::text from public.orders where id = (select id from o2)), 'cancelled', 'expired order is cancelled');
select is((select count(*)::int from public.inventory_movements where reference_id = (select id from o2) and movement_type = 'release_expired'), 1,
  'expiry recorded as release_expired in the ledger');
select is((select reserved from public.inventory_levels where variant_id = '30000000-0000-0000-0000-000000000001'), 1, 'only the live order keeps a reservation');

-- Customer cannot cancel after confirmation.
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000f2","role":"authenticated","aal":"aal2"}';
select throws_ok($$ select public.order_transition((select id from o1), 'confirmed') $$, 'P0001', 'invalid_transition: cancelled -> confirmed',
  'a cancelled order cannot be revived');
select is((select count(*)::int from public.orders where phone = '+213661111111'), 3, 'customer support can view orders');

-- Private data is unreachable from client roles, even for staff.
select throws_ok($$ select * from private.order_item_costs $$, '42501', null, 'staff cannot read item costs directly');
select throws_ok($$ select * from private.variant_costs $$, '42501', null, 'staff cannot read variant costs directly');
select throws_ok($$ select * from private.outbox_messages $$, '42501', null, 'outbox is not readable by clients');
reset role;

select set_config('test.o1_number', (select order_number from public.orders where id = (select id from o1)), true);
set local role anon;
select is(public.order_track(current_setting('test.o1_number'), '+213669999999'), null::jsonb,
  'tracking with the wrong phone returns nothing');
select throws_ok($$ select * from public.orders $$, '42501', null, 'anon cannot read orders');
reset role;

select * from finish();
rollback;
