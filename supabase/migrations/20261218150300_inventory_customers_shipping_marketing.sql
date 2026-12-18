-- =============================================================================
-- 0004 Inventory (levels, append-only ledger, reservations), customers, addresses,
-- carts, shipping configuration, coupons.
-- Stock is changed ONLY by private.apply_movement(), which always writes the ledger.
-- =============================================================================

-- Inventory ------------------------------------------------------------------------
create table public.stock_locations (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[a-z0-9-]+$'),
  name text not null,
  is_active boolean not null default true,
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);
create unique index stock_locations_single_default on public.stock_locations (is_default) where is_default;
insert into public.stock_locations (code, name, is_default) values ('main', 'Main warehouse', true); -- Q5: one location

create table public.inventory_levels (
  variant_id uuid not null references public.product_variants (id) on delete restrict,
  location_id uuid not null references public.stock_locations (id) on delete restrict,
  on_hand integer not null default 0,
  reserved integer not null default 0,
  quarantine integer not null default 0,
  damaged integer not null default 0,
  available integer generated always as (on_hand - reserved) stored,
  low_stock_threshold integer not null default 2 check (low_stock_threshold >= 0),
  updated_at timestamptz not null default now(),
  primary key (variant_id, location_id),
  constraint inventory_non_negative check (on_hand >= 0 and reserved >= 0 and quarantine >= 0 and damaged >= 0),
  constraint inventory_reserved_le_on_hand check (reserved <= on_hand)
);

create type public.inventory_movement_type as enum (
  'receipt', 'adjustment', 'reserve', 'release', 'release_expired', 'sale',
  'return_received', 'restock', 'write_off_damaged'
);

create table public.inventory_movements (
  id bigint generated always as identity primary key,
  occurred_at timestamptz not null default now(),
  variant_id uuid not null references public.product_variants (id) on delete restrict,
  location_id uuid not null references public.stock_locations (id) on delete restrict,
  movement_type public.inventory_movement_type not null,
  on_hand_delta integer not null default 0,
  reserved_delta integer not null default 0,
  quarantine_delta integer not null default 0,
  damaged_delta integer not null default 0,
  reason text not null check (char_length(reason) between 3 and 500),
  reference_type text check (reference_type in ('order', 'adjustment', 'receipt', 'inspection', 'return')),
  reference_id uuid,
  unit_cost_minor bigint check (unit_cost_minor >= 0),
  actor_id uuid,
  constraint movement_changes_something check (
    on_hand_delta <> 0 or reserved_delta <> 0 or quarantine_delta <> 0 or damaged_delta <> 0
  )
);
create index inventory_movements_variant_idx on public.inventory_movements (variant_id, occurred_at desc);
create index inventory_movements_reference_idx on public.inventory_movements (reference_type, reference_id);
create trigger inventory_movements_append_only before update or delete on public.inventory_movements
  for each row execute function private.prevent_mutation();

create or replace function private.default_location()
returns uuid language sql stable security definer set search_path = ''
as $$ select id from public.stock_locations where is_default and is_active; $$;

-- The single gateway for stock changes. Locks the level row, applies deltas, writes the ledger.
create or replace function private.apply_movement(
  p_variant uuid, p_location uuid, p_type public.inventory_movement_type,
  p_on_hand integer, p_reserved integer, p_quarantine integer, p_damaged integer,
  p_reason text, p_reference_type text, p_reference_id uuid, p_unit_cost bigint default null
)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_level public.inventory_levels;
begin
  insert into public.inventory_levels (variant_id, location_id) values (p_variant, p_location)
  on conflict do nothing;
  select * into v_level from public.inventory_levels
  where variant_id = p_variant and location_id = p_location for update;

  if v_level.on_hand + p_on_hand < 0 or v_level.reserved + p_reserved < 0
     or v_level.quarantine + p_quarantine < 0 or v_level.damaged + p_damaged < 0
     or v_level.reserved + p_reserved > v_level.on_hand + p_on_hand then
    perform private.fail('insufficient_stock', 'variant ' || p_variant::text);
  end if;

  update public.inventory_levels set
    on_hand = on_hand + p_on_hand, reserved = reserved + p_reserved,
    quarantine = quarantine + p_quarantine, damaged = damaged + p_damaged, updated_at = now()
  where variant_id = p_variant and location_id = p_location;

  insert into public.inventory_movements (
    variant_id, location_id, movement_type, on_hand_delta, reserved_delta, quarantine_delta,
    damaged_delta, reason, reference_type, reference_id, unit_cost_minor, actor_id
  ) values (
    p_variant, p_location, p_type, p_on_hand, p_reserved, p_quarantine, p_damaged,
    p_reason, p_reference_type, p_reference_id, p_unit_cost, auth.uid()
  );
end;
$$;

-- Staff commands ----------------------------------------------------------------------
create or replace function public.inventory_receive(
  p_variant_id uuid, p_quantity integer, p_unit_cost_minor bigint, p_reason text,
  p_location_id uuid default null
)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_location uuid := coalesce(p_location_id, private.default_location());
  v_on_hand integer;
  v_old_cost bigint;
begin
  perform private.require_permission('inventory.receive');
  if p_quantity is null or p_quantity <= 0 then perform private.fail('invalid_quantity'); end if;
  if p_unit_cost_minor is null or p_unit_cost_minor < 0 then perform private.fail('invalid_cost'); end if;

  select coalesce(sum(on_hand), 0) into v_on_hand from public.inventory_levels where variant_id = p_variant_id;
  select unit_cost_minor into v_old_cost from private.variant_costs where variant_id = p_variant_id for update;

  perform private.apply_movement(p_variant_id, v_location, 'receipt', p_quantity, 0, 0, 0,
    p_reason, 'receipt', null, p_unit_cost_minor);

  -- Weighted average cost (Q6), rounded half-up to the minor unit.
  insert into private.variant_costs (variant_id, unit_cost_minor) values (
    p_variant_id,
    case when v_old_cost is null or v_on_hand = 0 then p_unit_cost_minor
         else round((v_on_hand::numeric * v_old_cost + p_quantity::numeric * p_unit_cost_minor) / (v_on_hand + p_quantity))::bigint end
  )
  on conflict (variant_id) do update set unit_cost_minor = excluded.unit_cost_minor, updated_at = now();
end;
$$;

create or replace function public.inventory_adjust(
  p_variant_id uuid, p_on_hand_delta integer, p_damaged_delta integer, p_reason text,
  p_location_id uuid default null
)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform private.require_permission('inventory.adjust');
  if coalesce(p_on_hand_delta, 0) = 0 and coalesce(p_damaged_delta, 0) = 0 then
    perform private.fail('invalid_adjustment', 'nothing to change');
  end if;
  perform private.apply_movement(p_variant_id, coalesce(p_location_id, private.default_location()), 'adjustment',
    coalesce(p_on_hand_delta, 0), 0, 0, coalesce(p_damaged_delta, 0), p_reason, 'adjustment', null);
end;
$$;

-- Returned goods are inspected: resellable units go back on sale, the rest are written off.
create or replace function public.inventory_inspect_quarantine(
  p_variant_id uuid, p_restock integer, p_damaged integer, p_reason text, p_location_id uuid default null
)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_location uuid := coalesce(p_location_id, private.default_location());
begin
  perform private.require_permission('inventory.adjust');
  if coalesce(p_restock, 0) < 0 or coalesce(p_damaged, 0) < 0 or coalesce(p_restock, 0) + coalesce(p_damaged, 0) = 0 then
    perform private.fail('invalid_quantity');
  end if;
  if p_restock > 0 then
    perform private.apply_movement(p_variant_id, v_location, 'restock', p_restock, 0, -p_restock, 0, p_reason, 'inspection', null);
  end if;
  if p_damaged > 0 then
    perform private.apply_movement(p_variant_id, v_location, 'write_off_damaged', 0, 0, -p_damaged, p_damaged, p_reason, 'inspection', null);
  end if;
end;
$$;

grant execute on function public.inventory_receive(uuid, integer, bigint, text, uuid) to authenticated;
grant execute on function public.inventory_adjust(uuid, integer, integer, text, uuid) to authenticated;
grant execute on function public.inventory_inspect_quarantine(uuid, integer, integer, text, uuid) to authenticated;

-- Customers ---------------------------------------------------------------------------
-- Phones are stored in E.164. The API normalizes input (@fc/validation); the DB enforces the format.
create domain public.dz_mobile as text check (value ~ '^\+213[567][0-9]{8}$');

create table public.customers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references auth.users (id) on delete set null,
  full_name text not null check (char_length(full_name) between 2 and 120),
  phone public.dz_mobile not null unique,
  email extensions.citext,
  status text not null default 'active' check (status in ('active', 'blocked')),
  marketing_opt_in boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger customers_updated_at before update on public.customers for each row execute function private.set_updated_at();

-- Staff-only information about a customer (kept out of the customer-readable row).
create table public.customer_internal (
  customer_id uuid primary key references public.customers (id) on delete cascade,
  notes text,
  failed_delivery_count integer not null default 0 check (failed_delivery_count >= 0),
  risk_level text not null default 'normal' check (risk_level in ('normal', 'watch', 'high')),
  updated_at timestamptz not null default now()
);

create table public.customer_addresses (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers (id) on delete cascade,
  label text check (char_length(label) <= 40),
  recipient_name text not null check (char_length(recipient_name) between 2 and 120),
  phone public.dz_mobile not null,
  region_id smallint not null,
  municipality_id integer not null,
  address_line text not null check (char_length(address_line) between 3 and 300),
  landmark text check (char_length(landmark) <= 200),
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (municipality_id, region_id) references public.municipalities (id, region_id)
);
create index customer_addresses_customer_idx on public.customer_addresses (customer_id);
create unique index customer_addresses_one_default on public.customer_addresses (customer_id) where is_default;
create trigger customer_addresses_updated_at before update on public.customer_addresses for each row execute function private.set_updated_at();

create or replace function private.my_customer_id()
returns uuid language sql stable security definer set search_path = ''
as $$ select id from public.customers where user_id = auth.uid(); $$;
grant execute on function private.my_customer_id() to authenticated;

-- Carts (server-side, per signed-in or anonymous user) -----------------------------------
create table public.carts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.cart_items (
  cart_id uuid not null references public.carts (id) on delete cascade,
  variant_id uuid not null references public.product_variants (id) on delete cascade,
  quantity integer not null check (quantity between 1 and 99),
  added_at timestamptz not null default now(),
  primary key (cart_id, variant_id)
);
create trigger carts_updated_at before update on public.carts for each row execute function private.set_updated_at();

-- Shipping configuration -------------------------------------------------------------
create table public.carriers (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[a-z0-9-]+$'),
  name text not null,
  tracking_url_template text,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.shipping_methods (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[a-z_]+$'),
  labels jsonb not null check (labels ? 'ar' and labels ? 'en'),
  requires_pickup_point boolean not null default false,
  is_active boolean not null default true,
  position integer not null default 0
);
insert into public.shipping_methods (code, labels, requires_pickup_point, position) values
  ('home', '{"ar":"التوصيل إلى المنزل","en":"Home delivery","fr":"Livraison à domicile"}', false, 1),
  ('stop_desk', '{"ar":"الاستلام من مكتب التوصيل","en":"Pick up at delivery office (stop desk)","fr":"Stop desk"}', true, 2);

create table public.shipping_zones (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[a-z0-9-]+$'),
  name text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.shipping_zone_regions (
  zone_id uuid not null references public.shipping_zones (id) on delete cascade,
  region_id smallint not null unique references public.regions (id),
  primary key (zone_id, region_id)
);

-- Customer-facing delivery prices per zone × method. No hard-coded fees anywhere (Q18 data).
create table public.shipping_rates (
  id uuid primary key default gen_random_uuid(),
  zone_id uuid not null references public.shipping_zones (id) on delete cascade,
  method_id uuid not null references public.shipping_methods (id) on delete restrict,
  carrier_id uuid references public.carriers (id) on delete set null,
  currency char(3) not null default 'DZD' references public.currencies (code),
  price_minor bigint not null check (price_minor >= 0),
  free_over_minor bigint check (free_over_minor > 0),
  est_days_min smallint check (est_days_min >= 0),
  est_days_max smallint check (est_days_max >= est_days_min),
  valid_from timestamptz not null default now(),
  valid_to timestamptz,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  constraint shipping_rates_window check (valid_to is null or valid_to > valid_from),
  constraint shipping_rates_no_overlap exclude using gist (
    zone_id with =, method_id with =,
    tstzrange(valid_from, coalesce(valid_to, 'infinity'::timestamptz)) with &&
  ) where (is_active)
);

create table public.pickup_points (
  id uuid primary key default gen_random_uuid(),
  carrier_id uuid references public.carriers (id) on delete set null,
  region_id smallint not null,
  municipality_id integer not null,
  name text not null,
  address text not null,
  is_active boolean not null default true,
  foreign key (municipality_id, region_id) references public.municipalities (id, region_id)
);
create index pickup_points_region_idx on public.pickup_points (region_id) where is_active;

create trigger shipping_rates_audit after insert or update or delete on public.shipping_rates for each row execute function private.audit_row_change();
create trigger shipping_zones_audit after insert or update or delete on public.shipping_zones for each row execute function private.audit_row_change();
create trigger carriers_audit after insert or update or delete on public.carriers for each row execute function private.audit_row_change();

-- Coupons -------------------------------------------------------------------------------
create table public.coupons (
  id uuid primary key default gen_random_uuid(),
  code extensions.citext not null unique check (code ~ '^[A-Za-z0-9_-]{3,32}$'),
  kind text not null check (kind in ('percentage', 'fixed')),
  percent_bps integer check (percent_bps between 1 and 10000),
  amount_minor bigint check (amount_minor > 0),
  currency char(3) not null default 'DZD' references public.currencies (code),
  min_order_minor bigint not null default 0 check (min_order_minor >= 0),
  max_discount_minor bigint check (max_discount_minor > 0),
  starts_at timestamptz,
  ends_at timestamptz,
  usage_limit integer check (usage_limit > 0),
  per_customer_limit integer check (per_customer_limit > 0),
  applies_to_sale_items boolean not null default false,
  scope text not null default 'all' check (scope in ('all', 'products', 'categories', 'collections')),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint coupons_kind_value check (
    (kind = 'percentage' and percent_bps is not null and amount_minor is null)
    or (kind = 'fixed' and amount_minor is not null and percent_bps is null)
  ),
  constraint coupons_window check (ends_at is null or starts_at is null or ends_at > starts_at)
);
create trigger coupons_updated_at before update on public.coupons for each row execute function private.set_updated_at();
create trigger coupons_audit after insert or update or delete on public.coupons for each row execute function private.audit_row_change();

create table public.coupon_targets (
  coupon_id uuid not null references public.coupons (id) on delete cascade,
  product_id uuid references public.products (id) on delete cascade,
  category_id uuid references public.categories (id) on delete cascade,
  collection_id uuid references public.collections (id) on delete cascade,
  constraint coupon_targets_exactly_one check (num_nonnulls(product_id, category_id, collection_id) = 1)
);
create index coupon_targets_coupon_idx on public.coupon_targets (coupon_id);

-- RLS ---------------------------------------------------------------------------------------
alter table public.stock_locations enable row level security;
alter table public.inventory_levels enable row level security;
alter table public.inventory_movements enable row level security;
alter table public.customers enable row level security;
alter table public.customer_internal enable row level security;
alter table public.customer_addresses enable row level security;
alter table public.carts enable row level security;
alter table public.cart_items enable row level security;
alter table public.carriers enable row level security;
alter table public.shipping_methods enable row level security;
alter table public.shipping_zones enable row level security;
alter table public.shipping_zone_regions enable row level security;
alter table public.shipping_rates enable row level security;
alter table public.pickup_points enable row level security;
alter table public.coupons enable row level security;
alter table public.coupon_targets enable row level security;

-- Inventory: staff read only; writes only through the functions above.
grant select on public.stock_locations, public.inventory_levels, public.inventory_movements to authenticated;
create policy stock_locations_read on public.stock_locations for select to authenticated using (private.has_permission('inventory.view'));
create policy inventory_levels_read on public.inventory_levels for select to authenticated using (private.has_permission('inventory.view'));
create policy inventory_movements_read on public.inventory_movements for select to authenticated using (private.has_permission('inventory.view'));

-- Customers: own row; staff with PII permission.
grant select, update (full_name, email, marketing_opt_in) on public.customers to authenticated;
create policy customers_read on public.customers for select to authenticated
  using (user_id = auth.uid() or private.has_permission('customers.view_pii'));
create policy customers_update_own on public.customers for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy customers_update_staff on public.customers for update to authenticated
  using (private.has_permission('customers.edit')) with check (private.has_permission('customers.edit'));

grant select, insert, update on public.customer_internal to authenticated;
create policy customer_internal_read on public.customer_internal for select to authenticated using (private.has_permission('customers.view'));
create policy customer_internal_insert on public.customer_internal for insert to authenticated with check (private.has_permission('customers.edit'));
create policy customer_internal_update on public.customer_internal for update to authenticated
  using (private.has_permission('customers.edit')) with check (private.has_permission('customers.edit'));

grant select, insert, update, delete on public.customer_addresses to authenticated;
create policy customer_addresses_own on public.customer_addresses for all to authenticated
  using (customer_id = private.my_customer_id()) with check (customer_id = private.my_customer_id());
create policy customer_addresses_staff_read on public.customer_addresses for select to authenticated
  using (private.has_permission('customers.view_pii'));

grant select, insert, delete on public.carts to authenticated;
create policy carts_own on public.carts for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
grant select, insert, update, delete on public.cart_items to authenticated;
create policy cart_items_own on public.cart_items for all to authenticated
  using (exists (select 1 from public.carts c where c.id = cart_id and c.user_id = auth.uid()))
  with check (exists (select 1 from public.carts c where c.id = cart_id and c.user_id = auth.uid()));

-- Shipping configuration is public (needed to show delivery options); staff manage it.
do $$
declare t text;
begin
  foreach t in array array['carriers','shipping_methods','shipping_zones','shipping_zone_regions','shipping_rates','pickup_points']
  loop
    execute format('grant select on public.%I to anon, authenticated', t);
    execute format('grant insert, update, delete on public.%I to authenticated', t);
    execute format('create policy %I on public.%I for select to anon, authenticated using (true)', t || '_read', t);
    execute format('create policy %I on public.%I for insert to authenticated with check (private.has_permission(''shipping.manage''))', t || '_insert', t);
    execute format('create policy %I on public.%I for update to authenticated using (private.has_permission(''shipping.manage'')) with check (private.has_permission(''shipping.manage''))', t || '_update', t);
    execute format('create policy %I on public.%I for delete to authenticated using (private.has_permission(''shipping.manage''))', t || '_delete', t);
  end loop;
end;
$$;

-- Coupons are never listable by customers (prevents code enumeration).
grant select, insert, update, delete on public.coupons, public.coupon_targets to authenticated;
create policy coupons_staff on public.coupons for all to authenticated
  using (private.has_permission('marketing.manage')) with check (private.has_permission('marketing.manage'));
create policy coupon_targets_staff on public.coupon_targets for all to authenticated
  using (private.has_permission('marketing.manage')) with check (private.has_permission('marketing.manage'));
