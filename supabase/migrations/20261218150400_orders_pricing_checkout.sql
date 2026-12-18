-- =============================================================================
-- 0005 Orders, payments, shipments, the pricing engine (single implementation,
-- ADR-05), transactional order placement, status transitions with inventory effects,
-- order tracking, unconfirmed-order expiry, notification outbox.
-- =============================================================================

create type public.order_status as enum (
  'pending', 'confirmed', 'preparing', 'shipped', 'out_for_delivery', 'delivered',
  'cancelled', 'failed_delivery', 'returned', 'partially_returned'
);
create type public.payment_status as enum ('unpaid', 'paid', 'failed', 'partially_refunded', 'refunded');
create type public.sales_channel as enum ('web', 'android', 'admin');

create sequence public.order_number_seq;

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  customer_id uuid not null references public.customers (id) on delete restrict,
  user_id uuid references auth.users (id) on delete set null,
  channel public.sales_channel not null,
  locale text not null references public.locales (code),
  currency char(3) not null references public.currencies (code),
  status public.order_status not null default 'pending',
  payment_status public.payment_status not null default 'unpaid',
  payment_method text not null default 'cod' check (payment_method in ('cod')),
  subtotal_minor bigint not null check (subtotal_minor >= 0),
  discount_minor bigint not null default 0 check (discount_minor >= 0),
  shipping_minor bigint not null default 0 check (shipping_minor >= 0),
  total_minor bigint not null check (total_minor >= 0),
  -- Delivery snapshot (kept even if the customer's address book changes).
  recipient_name text not null,
  phone public.dz_mobile not null,
  region_id smallint not null references public.regions (id),
  region_name text not null,
  municipality_id integer not null references public.municipalities (id),
  municipality_name text not null,
  address_line text not null,
  landmark text,
  shipping_method_id uuid not null references public.shipping_methods (id),
  shipping_method_code text not null,
  pickup_point_id uuid references public.pickup_points (id),
  customer_note text check (char_length(customer_note) <= 500),
  coupon_code text,
  idempotency_key uuid not null unique,
  request_hash text not null,
  placed_at timestamptz not null default now(),
  expires_at timestamptz,
  confirmed_at timestamptz,
  shipped_at timestamptz,
  delivered_at timestamptz,
  cancelled_at timestamptz,
  cancel_reason text,
  updated_at timestamptz not null default now(),
  constraint orders_total_consistent check (total_minor = subtotal_minor - discount_minor + shipping_minor),
  constraint orders_discount_le_subtotal check (discount_minor <= subtotal_minor)
);
create index orders_customer_idx on public.orders (customer_id, placed_at desc);
create index orders_user_idx on public.orders (user_id, placed_at desc);
create index orders_status_idx on public.orders (status, placed_at desc);
create index orders_phone_recent_idx on public.orders (phone, placed_at desc);
create index orders_pending_expiry_idx on public.orders (expires_at) where status = 'pending';
create trigger orders_updated_at before update on public.orders for each row execute function private.set_updated_at();

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete restrict,
  line_no smallint not null,
  product_id uuid references public.products (id) on delete set null,
  variant_id uuid references public.product_variants (id) on delete set null,
  sku text not null,
  product_name text not null,
  variant_label text,
  options jsonb not null default '[]'::jsonb,
  image_path text,
  unit_price_minor bigint not null check (unit_price_minor >= 0),
  compare_at_price_minor bigint,
  quantity integer not null check (quantity > 0),
  line_subtotal_minor bigint not null,
  discount_minor bigint not null default 0 check (discount_minor >= 0),
  line_total_minor bigint not null,
  unique (order_id, line_no),
  constraint order_items_math check (
    line_subtotal_minor = unit_price_minor * quantity and line_total_minor = line_subtotal_minor - discount_minor
    and discount_minor <= line_subtotal_minor
  )
);
create index order_items_variant_idx on public.order_items (variant_id);

create table private.order_item_costs (
  order_item_id uuid primary key references public.order_items (id) on delete restrict,
  unit_cost_minor bigint not null check (unit_cost_minor >= 0),
  currency char(3) not null references public.currencies (code)
);
alter table private.order_item_costs enable row level security;

create table public.order_adjustments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete restrict,
  kind text not null check (kind in ('coupon', 'promotion', 'manual')),
  source_id uuid,
  code text,
  amount_minor bigint not null check (amount_minor >= 0),
  description text,
  created_at timestamptz not null default now()
);

create table public.order_status_transitions (
  from_status public.order_status not null,
  to_status public.order_status not null,
  required_permission text not null references public.permissions (code),
  inventory_effect text not null check (inventory_effect in ('none', 'release', 'commit', 'return_to_quarantine')),
  customer_allowed boolean not null default false,
  primary key (from_status, to_status)
);
-- Report §5.4. Partial returns are handled by the returns flow (Phase 5), not by a transition.
insert into public.order_status_transitions values
  ('pending', 'confirmed', 'orders.update_status', 'none', false),
  ('pending', 'cancelled', 'orders.cancel', 'release', true),     -- Q12: customer may cancel until confirmed
  ('confirmed', 'preparing', 'orders.update_status', 'none', false),
  ('confirmed', 'cancelled', 'orders.cancel', 'release', false),
  ('preparing', 'cancelled', 'orders.cancel', 'release', false),
  ('preparing', 'shipped', 'orders.update_status', 'commit', false),
  ('shipped', 'out_for_delivery', 'orders.update_status', 'none', false),
  ('shipped', 'delivered', 'orders.update_status', 'none', false),
  ('out_for_delivery', 'delivered', 'orders.update_status', 'none', false),
  ('shipped', 'failed_delivery', 'orders.update_status', 'none', false),
  ('out_for_delivery', 'failed_delivery', 'orders.update_status', 'none', false),
  ('failed_delivery', 'out_for_delivery', 'orders.update_status', 'none', false),
  ('failed_delivery', 'returned', 'orders.update_status', 'return_to_quarantine', false),
  ('delivered', 'returned', 'orders.update_status', 'return_to_quarantine', false);

create table public.order_status_history (
  id bigint generated always as identity primary key,
  order_id uuid not null references public.orders (id) on delete restrict,
  from_status public.order_status,
  to_status public.order_status not null,
  actor_id uuid,
  actor_type text not null check (actor_type in ('customer', 'staff', 'system')),
  reason text,
  created_at timestamptz not null default now()
);
create index order_status_history_order_idx on public.order_status_history (order_id, created_at);
create trigger order_status_history_append_only before update or delete on public.order_status_history
  for each row execute function private.prevent_mutation();

create table public.order_notes (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete restrict,
  kind text not null check (kind in ('internal', 'confirmation_call')),
  call_outcome text check (call_outcome in ('confirmed', 'no_answer', 'refused', 'wrong_number', 'callback_requested')),
  body text check (char_length(body) <= 2000),
  author_id uuid not null references auth.users (id),
  created_at timestamptz not null default now(),
  constraint order_notes_call_outcome check ((kind = 'confirmation_call') = (call_outcome is not null))
);
create index order_notes_order_idx on public.order_notes (order_id, created_at);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete restrict,
  method text not null check (method in ('cod')),
  status text not null default 'pending' check (status in ('pending', 'paid', 'failed', 'refunded', 'partially_refunded')),
  amount_minor bigint not null check (amount_minor >= 0),
  currency char(3) not null references public.currencies (code),
  provider_reference text,
  confirmed_at timestamptz,
  created_at timestamptz not null default now()
);
create index payments_order_idx on public.payments (order_id);

create table public.refunds (
  id uuid primary key default gen_random_uuid(),
  payment_id uuid not null references public.payments (id) on delete restrict,
  order_id uuid not null references public.orders (id) on delete restrict,
  amount_minor bigint not null check (amount_minor > 0),
  reason text not null,
  created_by uuid references auth.users (id),
  created_at timestamptz not null default now()
);

create table public.shipments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete restrict,
  carrier_id uuid references public.carriers (id) on delete set null,
  tracking_number text,
  status text not null default 'created' check (status in ('created', 'in_transit', 'out_for_delivery', 'delivered', 'failed', 'returned')),
  failure_reason text,
  created_by uuid references auth.users (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index shipments_order_idx on public.shipments (order_id);

create table public.delivery_tracking_events (
  id bigint generated always as identity primary key,
  shipment_id uuid not null references public.shipments (id) on delete restrict,
  status text not null,
  note text,
  source text not null default 'manual' check (source in ('manual', 'carrier')),
  occurred_at timestamptz not null default now(),
  created_by uuid references auth.users (id)
);
create trigger delivery_tracking_events_append_only before update or delete on public.delivery_tracking_events
  for each row execute function private.prevent_mutation();

create table public.coupon_redemptions (
  id uuid primary key default gen_random_uuid(),
  coupon_id uuid not null references public.coupons (id) on delete restrict,
  order_id uuid not null unique references public.orders (id) on delete restrict,
  customer_id uuid not null references public.customers (id) on delete restrict,
  discount_minor bigint not null check (discount_minor >= 0),
  status text not null default 'active' check (status in ('active', 'reversed')),
  created_at timestamptz not null default now()
);
create index coupon_redemptions_coupon_idx on public.coupon_redemptions (coupon_id) where status = 'active';

-- Reservations link stock to order lines.
create table public.stock_reservations (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete restrict,
  order_item_id uuid not null unique references public.order_items (id) on delete restrict,
  variant_id uuid not null references public.product_variants (id) on delete restrict,
  location_id uuid not null references public.stock_locations (id) on delete restrict,
  quantity integer not null check (quantity > 0),
  status text not null default 'active' check (status in ('active', 'committed', 'released', 'expired', 'returned')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index stock_reservations_order_idx on public.stock_reservations (order_id);
create trigger stock_reservations_updated_at before update on public.stock_reservations for each row execute function private.set_updated_at();

-- Outbox: notifications/events written in the same transaction as the change (ADR-15).
create table private.outbox_messages (
  id bigint generated always as identity primary key,
  topic text not null,
  payload jsonb not null,
  status text not null default 'pending' check (status in ('pending', 'sent', 'failed')),
  attempts integer not null default 0,
  available_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  processed_at timestamptz
);
create index outbox_pending_idx on private.outbox_messages (available_at) where status = 'pending';
alter table private.outbox_messages enable row level security;

create or replace function private.emit(p_topic text, p_payload jsonb)
returns void language sql security definer set search_path = ''
as $$ insert into private.outbox_messages (topic, payload) values (p_topic, p_payload); $$;

-- =============================================================================
-- Pricing engine
-- =============================================================================
create or replace function private.round_to(p_amount numeric, p_unit integer)
returns bigint language sql immutable set search_path = ''
as $$ select (round(p_amount / p_unit) * p_unit)::bigint; $$;  -- half away from zero = half-up for amounts >= 0

create or replace function private.localized(p_labels jsonb, p_locale text)
returns text language sql immutable set search_path = ''
as $$ select coalesce(p_labels ->> p_locale, p_labels ->> 'ar', p_labels ->> 'en'); $$;

-- Single implementation of every money rule (report §5.5). Read-only; place_order locks first.
create or replace function private.compute_quote(
  p_items jsonb, p_region_id smallint, p_method_code text, p_coupon_code text,
  p_customer_id uuid, p_locale text
)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_currency text := private.setting_text('store.default_currency');
  v_unit integer;
  v_max_line integer := private.setting_int('orders.max_quantity_per_line');
  v_max_order integer := private.setting_int('orders.max_quantity_per_order');
  v_location uuid := private.default_location();
  v_lines jsonb := '[]'::jsonb;
  v_errors jsonb := '[]'::jsonb;
  v_warnings jsonb := '[]'::jsonb;
  v_subtotal bigint := 0;
  v_total_qty integer := 0;
  v_discount bigint := 0;
  v_shipping bigint := 0;
  v_shipping_info jsonb := null;
  v_coupon public.coupons;
  v_coupon_info jsonb := null;
  v_eligible bigint := 0;
  r record;
  v_alloc bigint[];
  v_rem numeric[];
  v_idx integer;
  v_left bigint;
  v_line jsonb;
begin
  select rounding_minor into v_unit from public.currencies where code = v_currency;

  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    return jsonb_build_object('errors', jsonb_build_array(jsonb_build_object('code', 'empty_cart')));
  end if;

  -- Lines (duplicates merged), ordered for stable output.
  for r in
    with req as (
      select (e ->> 'variant_id')::uuid as variant_id, sum((e ->> 'quantity')::integer) as quantity
      from jsonb_array_elements(p_items) e
      group by 1
    )
    select req.variant_id, req.quantity, v.sku, v.status as variant_status, p.id as product_id, p.status as product_status,
           coalesce(v.price_override_minor, p.base_price_minor) as unit_price,
           p.compare_at_price_minor as compare_at, p.currency as product_currency,
           coalesce(pt.name, ptd.name) as name,
           (select string_agg(private.localized(ov.labels, p_locale), ' / ' order by po.position)
              from public.variant_option_values vov
              join public.option_values ov on ov.id = vov.option_value_id
              join public.product_options po on po.product_id = p.id and po.option_type_id = vov.option_type_id
              where vov.variant_id = v.id) as variant_label,
           (select coalesce(jsonb_agg(jsonb_build_object('type', ot.key, 'code', ov.code,
                     'label', private.localized(ov.labels, p_locale)) order by po.position), '[]'::jsonb)
              from public.variant_option_values vov
              join public.option_values ov on ov.id = vov.option_value_id
              join public.option_types ot on ot.id = vov.option_type_id
              join public.product_options po on po.product_id = p.id and po.option_type_id = vov.option_type_id
              where vov.variant_id = v.id) as options,
           (select m.storage_path from public.product_media m
              where m.product_id = p.id and (m.variant_id is null or m.variant_id = v.id)
              order by (m.variant_id = v.id) desc nulls last, m.position limit 1) as image_path,
           coalesce((select il.available from public.inventory_levels il
                     where il.variant_id = v.id and il.location_id = v_location), 0) as available,
           p.primary_category_id
    from req
    left join public.product_variants v on v.id = req.variant_id
    left join public.products p on p.id = v.product_id
    left join public.product_translations pt on pt.product_id = p.id and pt.locale = p_locale
    left join public.product_translations ptd on ptd.product_id = p.id
      and ptd.locale = (select code from public.locales where is_default)
    order by req.variant_id
  loop
    if r.quantity is null or r.quantity < 1 then
      v_errors := v_errors || jsonb_build_object('code', 'invalid_quantity', 'variant_id', r.variant_id);
      continue;
    end if;
    if r.sku is null or r.variant_status <> 'active' or r.product_status <> 'published' then
      v_errors := v_errors || jsonb_build_object('code', 'unavailable_product', 'variant_id', r.variant_id);
      continue;
    end if;
    if r.product_currency <> v_currency then
      v_errors := v_errors || jsonb_build_object('code', 'currency_mismatch', 'variant_id', r.variant_id);
      continue;
    end if;
    if r.quantity > v_max_line then
      v_errors := v_errors || jsonb_build_object('code', 'quantity_limit', 'variant_id', r.variant_id, 'max', v_max_line);
    end if;
    if r.available < r.quantity then
      v_errors := v_errors || jsonb_build_object('code', 'insufficient_stock', 'variant_id', r.variant_id,
                                                 'available', greatest(r.available, 0));
    elsif r.available - r.quantity <= 2 then
      v_warnings := v_warnings || jsonb_build_object('code', 'low_stock', 'variant_id', r.variant_id);
    end if;
    v_total_qty := v_total_qty + r.quantity;
    v_subtotal := v_subtotal + r.unit_price * r.quantity;
    v_lines := v_lines || jsonb_build_object(
      'variant_id', r.variant_id, 'product_id', r.product_id, 'category_id', r.primary_category_id,
      'sku', r.sku, 'name', r.name, 'variant_label', r.variant_label, 'options', r.options, 'image_path', r.image_path,
      'quantity', r.quantity, 'unit_price_minor', r.unit_price,
      'compare_at_price_minor', case when r.compare_at > r.unit_price then r.compare_at end,
      'is_sale', coalesce(r.compare_at > r.unit_price, false),
      'line_subtotal_minor', r.unit_price * r.quantity, 'discount_minor', 0,
      'line_total_minor', r.unit_price * r.quantity
    );
  end loop;

  if v_total_qty > v_max_order then
    v_errors := v_errors || jsonb_build_object('code', 'order_quantity_limit', 'max', v_max_order);
  end if;

  -- Coupon (Q15: at most one per order; sale items excluded unless the coupon allows them).
  if nullif(trim(p_coupon_code), '') is not null then
    select * into v_coupon from public.coupons where code operator(extensions.=) trim(p_coupon_code)::extensions.citext;
    v_coupon_info := jsonb_build_object('code', upper(trim(p_coupon_code)));
    if v_coupon.id is null or not v_coupon.is_active
       or (v_coupon.starts_at is not null and now() < v_coupon.starts_at)
       or (v_coupon.ends_at is not null and now() >= v_coupon.ends_at) then
      v_coupon_info := v_coupon_info || '{"status":"rejected","reason":"invalid_or_expired"}';
    elsif v_coupon.currency <> v_currency then
      v_coupon_info := v_coupon_info || '{"status":"rejected","reason":"invalid_or_expired"}';
    elsif v_coupon.usage_limit is not null and (select count(*) from public.coupon_redemptions cr
            where cr.coupon_id = v_coupon.id and cr.status = 'active') >= v_coupon.usage_limit then
      v_coupon_info := v_coupon_info || '{"status":"rejected","reason":"usage_limit_reached"}';
    elsif v_coupon.per_customer_limit is not null and p_customer_id is not null and (select count(*) from public.coupon_redemptions cr
            where cr.coupon_id = v_coupon.id and cr.customer_id = p_customer_id and cr.status = 'active') >= v_coupon.per_customer_limit then
      v_coupon_info := v_coupon_info || '{"status":"rejected","reason":"customer_limit_reached"}';
    elsif v_subtotal < v_coupon.min_order_minor then
      v_coupon_info := v_coupon_info || jsonb_build_object('status', 'rejected', 'reason', 'minimum_not_reached',
                                                           'min_order_minor', v_coupon.min_order_minor);
    else
      -- Eligible lines
      v_alloc := array[]::bigint[];
      for i in 0 .. jsonb_array_length(v_lines) - 1 loop
        v_line := v_lines -> i;
        if (v_coupon.applies_to_sale_items or not (v_line ->> 'is_sale')::boolean)
           and (v_coupon.scope = 'all'
             or (v_coupon.scope = 'products' and exists (select 1 from public.coupon_targets t
                  where t.coupon_id = v_coupon.id and t.product_id = (v_line ->> 'product_id')::uuid))
             or (v_coupon.scope = 'categories' and exists (select 1 from public.coupon_targets t
                  join public.product_categories pc on pc.category_id = t.category_id
                  where t.coupon_id = v_coupon.id and pc.product_id = (v_line ->> 'product_id')::uuid
                  union all select 1 from public.coupon_targets t
                  where t.coupon_id = v_coupon.id and t.category_id = (v_line ->> 'category_id')::uuid))
             or (v_coupon.scope = 'collections' and exists (select 1 from public.coupon_targets t
                  join public.collection_products cp on cp.collection_id = t.collection_id
                  where t.coupon_id = v_coupon.id and cp.product_id = (v_line ->> 'product_id')::uuid))) then
          v_alloc := v_alloc || (v_line ->> 'line_subtotal_minor')::bigint;
          v_eligible := v_eligible + (v_line ->> 'line_subtotal_minor')::bigint;
        else
          v_alloc := v_alloc || 0::bigint;
        end if;
      end loop;

      if v_eligible = 0 then
        v_coupon_info := v_coupon_info || '{"status":"rejected","reason":"no_eligible_items"}';
      else
        v_discount := case v_coupon.kind
          when 'percentage' then private.round_to(v_eligible::numeric * v_coupon.percent_bps / 10000, v_unit)
          else private.round_to(v_coupon.amount_minor, v_unit) end;
        if v_coupon.max_discount_minor is not null then v_discount := least(v_discount, v_coupon.max_discount_minor); end if;
        v_discount := least(v_discount, v_eligible);

        -- Allocate the discount to eligible lines in rounding units (largest remainder).
        v_rem := array[]::numeric[];
        v_left := v_discount;
        for i in 1 .. array_length(v_alloc, 1) loop
          if v_alloc[i] > 0 then
            v_rem := v_rem || (v_discount::numeric * v_alloc[i] / v_eligible);
            v_alloc[i] := (floor(v_rem[i] / v_unit) * v_unit)::bigint;
            v_rem[i] := v_rem[i] - v_alloc[i];
            v_left := v_left - v_alloc[i];
          else
            v_rem := v_rem || (-1)::numeric;
          end if;
        end loop;
        while v_left > 0 loop
          select idx into v_idx from unnest(v_rem) with ordinality as u(val, idx) order by val desc, idx limit 1;
          v_alloc[v_idx] := v_alloc[v_idx] + least(v_unit, v_left);
          v_left := v_left - least(v_unit, v_left);
          v_rem[v_idx] := -1;
        end loop;
        for i in 0 .. jsonb_array_length(v_lines) - 1 loop
          v_lines := jsonb_set(v_lines, array[i::text, 'discount_minor'], to_jsonb(v_alloc[i + 1]));
          v_lines := jsonb_set(v_lines, array[i::text, 'line_total_minor'],
                               to_jsonb((v_lines -> i ->> 'line_subtotal_minor')::bigint - v_alloc[i + 1]));
        end loop;
        v_coupon_info := v_coupon_info || jsonb_build_object('status', 'applied', 'id', v_coupon.id, 'discount_minor', v_discount);
      end if;
    end if;
  end if;

  -- Delivery fee (zone of the region × method; free over the threshold after discount).
  if p_region_id is not null and p_method_code is not null then
    select jsonb_build_object('method', sm.code, 'method_id', sm.id, 'zone_id', sr.zone_id,
             'requires_pickup_point', sm.requires_pickup_point,
             'est_days_min', sr.est_days_min, 'est_days_max', sr.est_days_max,
             'price_minor', sr.price_minor, 'free_over_minor', sr.free_over_minor)
      into v_shipping_info
    from public.shipping_methods sm
    join public.shipping_zone_regions szr on szr.region_id = p_region_id
    join public.shipping_zones z on z.id = szr.zone_id and z.is_active
    join public.shipping_rates sr on sr.zone_id = szr.zone_id and sr.method_id = sm.id and sr.is_active
      and sr.valid_from <= now() and (sr.valid_to is null or sr.valid_to > now()) and sr.currency = v_currency
    where sm.code = p_method_code and sm.is_active;

    if v_shipping_info is null then
      v_errors := v_errors || jsonb_build_object('code', 'shipping_unavailable');
    else
      v_shipping := case
        when (v_shipping_info ->> 'free_over_minor') is not null
             and v_subtotal - v_discount >= (v_shipping_info ->> 'free_over_minor')::bigint then 0
        else (v_shipping_info ->> 'price_minor')::bigint end;
      v_shipping_info := v_shipping_info || jsonb_build_object('charged_minor', v_shipping);
    end if;
  end if;

  return jsonb_build_object(
    'currency', v_currency,
    'lines', v_lines,
    'subtotal_minor', v_subtotal,
    'discount_minor', v_discount,
    'shipping_minor', v_shipping,
    'total_minor', v_subtotal - v_discount + v_shipping,
    'coupon', v_coupon_info,
    'shipping', v_shipping_info,
    'errors', v_errors,
    'warnings', v_warnings
  );
end;
$$;

-- Public quote (read-only, any caller). The Commerce API rate-limits it.
create or replace function public.checkout_quote(p_request jsonb)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_locale text := coalesce(p_request ->> 'locale', (select code from public.locales where is_default));
begin
  if not exists (select 1 from public.locales where code = v_locale and is_enabled) then
    v_locale := (select code from public.locales where is_default);
  end if;
  return private.compute_quote(
    p_request -> 'items',
    (p_request #>> '{address,region_id}')::smallint,
    p_request ->> 'shipping_method',
    p_request ->> 'coupon_code',
    private.my_customer_id(),
    v_locale
  );
end;
$$;
grant execute on function public.checkout_quote(jsonb) to anon, authenticated;

-- =============================================================================
-- Order placement
-- =============================================================================
create or replace function private.order_summary(p_order public.orders, p_replayed boolean)
returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('order_id', p_order.id, 'order_number', p_order.order_number,
    'status', p_order.status, 'total_minor', p_order.total_minor, 'currency', p_order.currency,
    'placed_at', p_order.placed_at, 'replayed', p_replayed);
$$;

create or replace function public.checkout_place_order(p_request jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_is_anonymous boolean := coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false);
  v_key uuid;
  v_hash text := md5(p_request::text);
  v_existing public.orders;
  v_order public.orders;
  v_locale text := coalesce(p_request ->> 'locale', (select code from public.locales where is_default));
  v_channel public.sales_channel;
  v_name text := trim(p_request #>> '{contact,full_name}');
  v_phone text := p_request #>> '{contact,phone}';
  v_region public.regions;
  v_municipality public.municipalities;
  v_method public.shipping_methods;
  v_pickup uuid := nullif(p_request ->> 'pickup_point_id', '')::uuid;
  v_customer uuid;
  v_quote jsonb;
  v_line jsonb;
  v_item_id uuid;
  v_location uuid := private.default_location();
  v_line_no integer := 0;
begin
  if v_uid is null then perform private.fail('auth_required', 'a (guest) session is required'); end if;
  if v_is_anonymous and not private.setting_bool('orders.guest_checkout_enabled') then
    perform private.fail('account_required');
  end if;

  begin
    v_key := (p_request ->> 'idempotency_key')::uuid;
  exception when invalid_text_representation then
    perform private.fail('invalid_request', 'idempotency_key must be a UUID');
  end;
  if v_key is null then perform private.fail('invalid_request', 'idempotency_key is required'); end if;

  -- Idempotency: a retry with the same key returns the same order (never a second one).
  perform pg_advisory_xact_lock(hashtextextended(v_key::text, 0));
  select * into v_existing from public.orders where idempotency_key = v_key;
  if v_existing.id is not null then
    if v_existing.user_id = v_uid and v_existing.request_hash = v_hash then
      return private.order_summary(v_existing, true);
    end if;
    perform private.fail('idempotency_conflict', 'this key was already used for a different request');
  end if;

  -- Request validation
  if v_name is null or char_length(v_name) < 2 or char_length(v_name) > 120 then
    perform private.fail('invalid_name');
  end if;
  if v_phone is null or v_phone !~ '^\+213[567][0-9]{8}$' then
    perform private.fail('invalid_phone', 'expected an Algerian mobile in E.164 format');
  end if;
  if char_length(coalesce(trim(p_request #>> '{address,address_line}'), '')) < 3 then
    perform private.fail('invalid_address');
  end if;
  if not exists (select 1 from public.locales where code = v_locale and is_enabled) then
    v_locale := (select code from public.locales where is_default);
  end if;
  begin
    v_channel := coalesce(p_request ->> 'channel', 'web')::public.sales_channel;
  exception when invalid_text_representation then
    perform private.fail('invalid_request', 'unknown channel');
  end;
  if v_channel = 'admin' then perform private.fail('invalid_request', 'admin orders use the admin flow'); end if;

  select * into v_region from public.regions where id = (p_request #>> '{address,region_id}')::smallint and is_active;
  select * into v_municipality from public.municipalities
    where id = (p_request #>> '{address,municipality_id}')::integer and region_id = v_region.id and is_active;
  if v_region.id is null or v_municipality.id is null then perform private.fail('invalid_address', 'unknown wilaya or commune'); end if;

  select * into v_method from public.shipping_methods where code = p_request ->> 'shipping_method' and is_active;
  if v_method.id is null then perform private.fail('shipping_unavailable'); end if;
  if v_method.requires_pickup_point and not exists (
    select 1 from public.pickup_points where id = v_pickup and region_id = v_region.id and is_active
  ) then
    perform private.fail('pickup_point_required');
  end if;
  if not v_method.requires_pickup_point then v_pickup := null; end if;

  -- Anti-abuse (Q11)
  if (select count(*) from public.orders o where o.phone = v_phone and o.placed_at > now() - interval '24 hours')
       >= private.setting_int('orders.max_orders_per_phone_per_day') then
    perform private.fail('rate_limited', 'too many orders for this phone number today');
  end if;

  -- Customer: the signed-in user's record, else the record for this phone, else a new one.
  select id into v_customer from public.customers where user_id = v_uid and not v_is_anonymous;
  if v_customer is null then
    select id into v_customer from public.customers where phone = v_phone;
    -- No automatic linking of a phone-matched record to this account: the phone is not
    -- verified, so linking would expose another person's history. Staff can merge later.
  end if;
  if v_customer is null then
    insert into public.customers (user_id, full_name, phone)
    values (case when v_is_anonymous then null else v_uid end, v_name, v_phone)
    returning id into v_customer;
  end if;
  if (select status from public.customers where id = v_customer) = 'blocked' then
    perform private.fail('customer_blocked');
  end if;

  -- Lock stock rows (fixed order avoids deadlocks) and the coupon, then price under the locks.
  perform 1 from public.inventory_levels il
  where il.location_id = v_location
    and il.variant_id in (select (e ->> 'variant_id')::uuid from jsonb_array_elements(p_request -> 'items') e)
  order by il.variant_id
  for update;
  if nullif(trim(p_request ->> 'coupon_code'), '') is not null then
    perform 1 from public.coupons where code operator(extensions.=) trim(p_request ->> 'coupon_code')::extensions.citext for update;
  end if;

  v_quote := private.compute_quote(p_request -> 'items', v_region.id, v_method.code,
                                   p_request ->> 'coupon_code', v_customer, v_locale);

  if jsonb_array_length(v_quote -> 'errors') > 0 then
    perform private.fail(v_quote -> 'errors' -> 0 ->> 'code', (v_quote -> 'errors' -> 0)::text);
  end if;
  if v_quote -> 'coupon' is not null and v_quote #>> '{coupon,status}' <> 'applied' then
    perform private.fail('coupon_rejected', v_quote #>> '{coupon,reason}');
  end if;
  -- ADR-05: never charge a total the customer did not see.
  if (p_request ->> 'expected_total_minor') is null
     or (p_request ->> 'expected_total_minor')::bigint <> (v_quote ->> 'total_minor')::bigint then
    perform private.fail('price_changed', 'the total changed; request a new quote');
  end if;

  insert into public.orders (
    order_number, customer_id, user_id, channel, locale, currency,
    subtotal_minor, discount_minor, shipping_minor, total_minor,
    recipient_name, phone, region_id, region_name, municipality_id, municipality_name,
    address_line, landmark, shipping_method_id, shipping_method_code, pickup_point_id,
    customer_note, coupon_code, idempotency_key, request_hash, expires_at
  ) values (
    coalesce(private.setting_text('orders.number_prefix'), 'FC') || '-' || to_char(now(), 'YYYY') || '-'
      || lpad(nextval('public.order_number_seq')::text, 6, '0'),
    v_customer, v_uid, v_channel, v_locale, v_quote ->> 'currency',
    (v_quote ->> 'subtotal_minor')::bigint, (v_quote ->> 'discount_minor')::bigint,
    (v_quote ->> 'shipping_minor')::bigint, (v_quote ->> 'total_minor')::bigint,
    v_name, v_phone, v_region.id, case when v_locale = 'ar' then v_region.name_ar else v_region.name_latin end,
    v_municipality.id, case when v_locale = 'ar' then v_municipality.name_ar else v_municipality.name_latin end,
    trim(p_request #>> '{address,address_line}'), nullif(trim(p_request #>> '{address,landmark}'), ''),
    v_method.id, v_method.code, v_pickup,
    nullif(trim(p_request ->> 'customer_note'), ''),
    case when v_quote #>> '{coupon,status}' = 'applied' then v_quote #>> '{coupon,code}' end,
    v_key, v_hash,
    now() + make_interval(hours => private.setting_int('orders.unconfirmed_expiry_hours'))
  ) returning * into v_order;

  for v_line in select * from jsonb_array_elements(v_quote -> 'lines') loop
    v_line_no := v_line_no + 1;
    insert into public.order_items (
      order_id, line_no, product_id, variant_id, sku, product_name, variant_label, options, image_path,
      unit_price_minor, compare_at_price_minor, quantity, line_subtotal_minor, discount_minor, line_total_minor
    ) values (
      v_order.id, v_line_no, (v_line ->> 'product_id')::uuid, (v_line ->> 'variant_id')::uuid, v_line ->> 'sku',
      v_line ->> 'name', v_line ->> 'variant_label', v_line -> 'options', v_line ->> 'image_path',
      (v_line ->> 'unit_price_minor')::bigint, (v_line ->> 'compare_at_price_minor')::bigint,
      (v_line ->> 'quantity')::integer, (v_line ->> 'line_subtotal_minor')::bigint,
      (v_line ->> 'discount_minor')::bigint, (v_line ->> 'line_total_minor')::bigint
    ) returning id into v_item_id;

    -- Cost at time of sale, for profit reporting (private).
    insert into private.order_item_costs (order_item_id, unit_cost_minor, currency)
    select v_item_id, vc.unit_cost_minor, vc.currency from private.variant_costs vc
    where vc.variant_id = (v_line ->> 'variant_id')::uuid;

    insert into public.stock_reservations (order_id, order_item_id, variant_id, location_id, quantity)
    values (v_order.id, v_item_id, (v_line ->> 'variant_id')::uuid, v_location, (v_line ->> 'quantity')::integer);
    perform private.apply_movement((v_line ->> 'variant_id')::uuid, v_location, 'reserve',
      0, (v_line ->> 'quantity')::integer, 0, 0, 'order placed ' || v_order.order_number, 'order', v_order.id);
  end loop;

  if v_quote #>> '{coupon,status}' = 'applied' then
    insert into public.order_adjustments (order_id, kind, source_id, code, amount_minor)
    values (v_order.id, 'coupon', (v_quote #>> '{coupon,id}')::uuid, v_quote #>> '{coupon,code}', (v_quote ->> 'discount_minor')::bigint);
    insert into public.coupon_redemptions (coupon_id, order_id, customer_id, discount_minor)
    values ((v_quote #>> '{coupon,id}')::uuid, v_order.id, v_customer, (v_quote ->> 'discount_minor')::bigint);
  end if;

  insert into public.payments (order_id, method, amount_minor, currency)
  values (v_order.id, 'cod', v_order.total_minor, v_order.currency);

  insert into public.order_status_history (order_id, from_status, to_status, actor_id, actor_type, reason)
  values (v_order.id, null, 'pending', v_uid, 'customer', 'order placed');

  perform private.emit('order.placed', jsonb_build_object('order_id', v_order.id, 'order_number', v_order.order_number));
  perform private.audit('order.placed', 'public.orders', v_order.id::text,
    jsonb_build_object('order_number', v_order.order_number, 'total_minor', v_order.total_minor, 'channel', v_channel));

  return private.order_summary(v_order, false);
end;
$$;
grant execute on function public.checkout_place_order(jsonb) to authenticated;

-- =============================================================================
-- Status transitions
-- =============================================================================
create or replace function private.transition_order(
  p_order_id uuid, p_to public.order_status, p_reason text, p_actor_type text, p_expired boolean default false
)
returns public.orders language plpgsql security definer set search_path = '' as $$
declare
  v_order public.orders;
  v_rule public.order_status_transitions;
  r public.stock_reservations;
begin
  select * into v_order from public.orders where id = p_order_id for update;
  if v_order.id is null then perform private.fail('not_found', 'order'); end if;

  select * into v_rule from public.order_status_transitions where from_status = v_order.status and to_status = p_to;
  if v_rule.from_status is null then
    perform private.fail('invalid_transition', v_order.status::text || ' -> ' || p_to::text);
  end if;

  if p_actor_type = 'staff' then
    perform private.require_permission(v_rule.required_permission);
  elsif p_actor_type = 'customer' then
    if not v_rule.customer_allowed or v_order.user_id is distinct from auth.uid() then
      perform private.fail('forbidden');
    end if;
  end if;

  for r in select * from public.stock_reservations where order_id = v_order.id order by variant_id for update loop
    if v_rule.inventory_effect = 'release' and r.status = 'active' then
      perform private.apply_movement(r.variant_id, r.location_id,
        case when p_expired then 'release_expired' else 'release' end::public.inventory_movement_type,
        0, -r.quantity, 0, 0, coalesce(p_reason, 'order cancelled') || ' ' || v_order.order_number, 'order', v_order.id);
      update public.stock_reservations set status = case when p_expired then 'expired' else 'released' end where id = r.id;
    elsif v_rule.inventory_effect = 'commit' and r.status = 'active' then
      perform private.apply_movement(r.variant_id, r.location_id, 'sale',
        -r.quantity, -r.quantity, 0, 0, 'shipped ' || v_order.order_number, 'order', v_order.id);
      update public.stock_reservations set status = 'committed' where id = r.id;
    elsif v_rule.inventory_effect = 'return_to_quarantine' and r.status = 'committed' then
      perform private.apply_movement(r.variant_id, r.location_id, 'return_received',
        0, 0, r.quantity, 0, 'returned ' || v_order.order_number, 'order', v_order.id);
      update public.stock_reservations set status = 'returned' where id = r.id;
    end if;
  end loop;

  update public.orders set
    status = p_to,
    expires_at = case when p_to = 'pending' then expires_at else null end,
    confirmed_at = case when p_to = 'confirmed' then now() else confirmed_at end,
    shipped_at = case when p_to = 'shipped' then now() else shipped_at end,
    delivered_at = case when p_to = 'delivered' then now() else delivered_at end,
    cancelled_at = case when p_to = 'cancelled' then now() else cancelled_at end,
    cancel_reason = case when p_to = 'cancelled' then p_reason else cancel_reason end,
    -- COD: the customer pays the courier on delivery; remittance reconciliation is R2 (Q24).
    payment_status = case when p_to = 'delivered' then 'paid'::public.payment_status else payment_status end
  where id = v_order.id
  returning * into v_order;

  if p_to = 'delivered' then
    update public.payments set status = 'paid', confirmed_at = now() where order_id = v_order.id and method = 'cod';
  elsif p_to = 'cancelled' then
    update public.coupon_redemptions set status = 'reversed' where order_id = v_order.id;
    update public.payments set status = 'failed' where order_id = v_order.id and status = 'pending';
  elsif p_to = 'failed_delivery' then
    insert into public.customer_internal (customer_id, failed_delivery_count) values (v_order.customer_id, 1)
    on conflict (customer_id) do update set failed_delivery_count = public.customer_internal.failed_delivery_count + 1,
      updated_at = now();
  end if;

  insert into public.order_status_history (order_id, from_status, to_status, actor_id, actor_type, reason)
  values (v_order.id, v_rule.from_status, p_to, auth.uid(), p_actor_type, p_reason);
  perform private.emit('order.status_changed', jsonb_build_object('order_id', v_order.id, 'order_number', v_order.order_number,
    'from', v_rule.from_status, 'to', p_to));
  perform private.audit('order.transition', 'public.orders', v_order.id::text,
    jsonb_build_object('from', v_rule.from_status, 'to', p_to, 'reason', p_reason));
  return v_order;
end;
$$;

-- Staff transitions (permission per transition) and customer self-cancellation.
create or replace function public.order_transition(p_order_id uuid, p_to_status text, p_reason text default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_order public.orders;
  v_to public.order_status;
begin
  begin
    v_to := p_to_status::public.order_status;
  exception when invalid_text_representation then
    perform private.fail('invalid_transition', 'unknown status');
  end;
  v_order := private.transition_order(p_order_id, v_to, p_reason,
    case when private.is_active_staff() then 'staff' else 'customer' end);
  return private.order_summary(v_order, false);
end;
$$;
grant execute on function public.order_transition(uuid, text, text) to authenticated;

create or replace function public.order_add_note(p_order_id uuid, p_kind text, p_body text, p_call_outcome text default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  perform private.require_permission('orders.update_status');
  if not exists (select 1 from public.orders where id = p_order_id) then perform private.fail('not_found', 'order'); end if;
  insert into public.order_notes (order_id, kind, call_outcome, body, author_id)
  values (p_order_id, p_kind, p_call_outcome, p_body, auth.uid()) returning id into v_id;
  return v_id;
end;
$$;
grant execute on function public.order_add_note(uuid, text, text, text) to authenticated;

-- Unconfirmed orders expire (Q10) and release their stock. Run by pg_cron.
create or replace function private.expire_unconfirmed_orders()
returns integer language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid;
  v_count integer := 0;
begin
  for v_id in
    select id from public.orders where status = 'pending' and expires_at <= now()
    order by expires_at for update skip locked
  loop
    perform private.transition_order(v_id, 'cancelled', 'not confirmed in time', 'system', true);
    v_count := v_count + 1;
  end loop;
  return v_count;
end;
$$;
revoke all on function private.expire_unconfirmed_orders() from public, anon, authenticated;

create extension if not exists pg_cron;
select cron.schedule('expire-unconfirmed-orders', '*/10 * * * *', $$select private.expire_unconfirmed_orders()$$);

-- Order tracking by order number + phone (S-8): minimal data, no address, no name.
create or replace function public.order_track(p_order_number text, p_phone text)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'order_number', o.order_number, 'status', o.status, 'placed_at', o.placed_at,
    'total_minor', o.total_minor, 'currency', o.currency, 'item_count', (select sum(quantity) from public.order_items where order_id = o.id),
    'history', (select jsonb_agg(jsonb_build_object('status', h.to_status, 'at', h.created_at) order by h.created_at)
                from public.order_status_history h where h.order_id = o.id),
    'tracking_numbers', (select jsonb_agg(s.tracking_number) from public.shipments s where s.order_id = o.id and s.tracking_number is not null)
  )
  from public.orders o
  where o.order_number = upper(trim(p_order_number)) and o.phone = p_phone;
$$;
grant execute on function public.order_track(text, text) to anon, authenticated;

-- RLS -----------------------------------------------------------------------------------
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.order_adjustments enable row level security;
alter table public.order_status_transitions enable row level security;
alter table public.order_status_history enable row level security;
alter table public.order_notes enable row level security;
alter table public.payments enable row level security;
alter table public.refunds enable row level security;
alter table public.shipments enable row level security;
alter table public.delivery_tracking_events enable row level security;
alter table public.coupon_redemptions enable row level security;
alter table public.stock_reservations enable row level security;

grant select on public.orders, public.order_items, public.order_adjustments, public.order_status_history,
  public.payments, public.refunds, public.shipments, public.delivery_tracking_events to authenticated;
grant select on public.order_status_transitions to authenticated;
grant select on public.order_notes, public.coupon_redemptions, public.stock_reservations to authenticated;

create policy orders_read on public.orders for select to authenticated
  using (user_id = auth.uid() or private.has_permission('orders.view'));

create or replace function private.can_read_order(p_order_id uuid)
returns boolean language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.orders o where o.id = p_order_id
                     and (o.user_id = auth.uid() or private.has_permission('orders.view'))); $$;
grant execute on function private.can_read_order(uuid) to authenticated;

create policy order_items_read on public.order_items for select to authenticated using (private.can_read_order(order_id));
create policy order_adjustments_read on public.order_adjustments for select to authenticated using (private.can_read_order(order_id));
create policy order_status_history_read on public.order_status_history for select to authenticated using (private.can_read_order(order_id));
create policy payments_read on public.payments for select to authenticated using (private.can_read_order(order_id));
create policy refunds_read on public.refunds for select to authenticated using (private.can_read_order(order_id));
create policy shipments_read on public.shipments for select to authenticated using (private.can_read_order(order_id));
create policy delivery_tracking_events_read on public.delivery_tracking_events for select to authenticated
  using (exists (select 1 from public.shipments s where s.id = shipment_id and private.can_read_order(s.order_id)));
create policy order_status_transitions_read on public.order_status_transitions for select to authenticated using (true);
create policy order_notes_read on public.order_notes for select to authenticated using (private.has_permission('orders.view'));
create policy coupon_redemptions_read on public.coupon_redemptions for select to authenticated using (private.has_permission('marketing.manage'));
create policy stock_reservations_read on public.stock_reservations for select to authenticated using (private.has_permission('inventory.view'));
