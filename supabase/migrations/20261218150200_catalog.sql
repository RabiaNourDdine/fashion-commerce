-- =============================================================================
-- 0003 Catalog: brands, categories, products, translations, options, variants,
-- media, collections. Private commercial data (costs, suppliers) lives in the
-- `private` schema, which the Data API does not expose (ADR-08).
-- Customers never read these tables directly: they use catalog_v1_* functions (ADR-12).
-- =============================================================================

create type public.product_gender as enum ('men', 'women', 'unisex');
create type public.product_ownership as enum ('own_brand', 'sourced_owned', 'consignment', 'dropship');
create type public.product_status as enum ('draft', 'published', 'archived');
create type public.variant_status as enum ('active', 'inactive', 'archived');

create table public.brands (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null,
  is_own_brand boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid references public.categories (id) on delete restrict,
  slug text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  position integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint categories_not_self_parent check (parent_id is distinct from id)
);
create unique index categories_slug_per_parent on public.categories (coalesce(parent_id, '00000000-0000-0000-0000-000000000000'::uuid), slug);

create or replace function private.prevent_category_cycle()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.parent_id is not null and exists (
    with recursive ancestors(id) as (
      select new.parent_id
      union all
      select c.parent_id from public.categories c join ancestors a on c.id = a.id where c.parent_id is not null
    )
    select 1 from ancestors where id = new.id
  ) then
    perform private.fail('invalid_category_parent', 'category hierarchy cannot contain cycles');
  end if;
  return new;
end;
$$;
create trigger categories_no_cycle before insert or update of parent_id on public.categories
  for each row execute function private.prevent_category_cycle();

create table public.category_translations (
  category_id uuid not null references public.categories (id) on delete cascade,
  locale text not null references public.locales (code),
  name text not null check (char_length(name) between 1 and 120),
  description text,
  seo_title text check (char_length(seo_title) <= 70),
  seo_description text check (char_length(seo_description) <= 170),
  primary key (category_id, locale)
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  brand_id uuid references public.brands (id) on delete restrict,
  primary_category_id uuid references public.categories (id) on delete restrict,
  gender public.product_gender not null,
  ownership_type public.product_ownership not null default 'own_brand',
  status public.product_status not null default 'draft',
  currency char(3) not null default 'DZD' references public.currencies (code),
  base_price_minor bigint not null check (base_price_minor >= 0),
  compare_at_price_minor bigint check (compare_at_price_minor is null or compare_at_price_minor > base_price_minor),
  is_featured boolean not null default false,
  is_new_arrival boolean not null default false,
  published_at timestamptz,
  archived_at timestamptz,
  created_by uuid references auth.users (id) on delete set null,
  updated_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint products_published_has_category check (status <> 'published' or primary_category_id is not null)
);
create index products_status_idx on public.products (status, gender);
create index products_category_idx on public.products (primary_category_id);
create index products_brand_idx on public.products (brand_id);

create table public.product_translations (
  product_id uuid not null references public.products (id) on delete cascade,
  locale text not null references public.locales (code),
  name text not null check (char_length(name) between 1 and 160),
  short_description text check (char_length(short_description) <= 300),
  description text check (char_length(description) <= 10000),
  seo_title text check (char_length(seo_title) <= 70),
  seo_description text check (char_length(seo_description) <= 170),
  search_vector tsvector generated always as (
    to_tsvector('simple', coalesce(name, '') || ' ' || coalesce(short_description, ''))
  ) stored,
  primary key (product_id, locale)
);
create index product_translations_search_idx on public.product_translations using gin (search_vector);
create index product_translations_name_trgm on public.product_translations using gin (name extensions.gin_trgm_ops);

create table public.product_categories (
  product_id uuid not null references public.products (id) on delete cascade,
  category_id uuid not null references public.categories (id) on delete cascade,
  primary key (product_id, category_id)
);
create index product_categories_category_idx on public.product_categories (category_id);

-- Options: small global dictionaries (Size, Color). Labels are {locale: text} JSON.
create table public.option_types (
  id uuid primary key default gen_random_uuid(),
  key text not null unique check (key ~ '^[a-z][a-z_]*$'),
  labels jsonb not null check (jsonb_typeof(labels) = 'object' and labels ? 'ar' and labels ? 'en'),
  position integer not null default 0
);

create table public.option_values (
  id uuid primary key default gen_random_uuid(),
  option_type_id uuid not null references public.option_types (id) on delete restrict,
  code text not null check (code ~ '^[a-z0-9][a-z0-9_.-]*$'),
  labels jsonb not null check (jsonb_typeof(labels) = 'object' and labels ? 'ar' and labels ? 'en'),
  size_system text check (size_system in ('letter', 'numeric', 'eu_shoe', 'one_size')),
  swatch_hex text check (swatch_hex ~ '^#[0-9A-Fa-f]{6}$'),
  position integer not null default 0,
  unique (option_type_id, code)
);

insert into public.option_types (key, labels, position) values
  ('size', '{"ar":"المقاس","en":"Size","fr":"Taille"}', 1),
  ('color', '{"ar":"اللون","en":"Color","fr":"Couleur"}', 2);

-- Q7 OPEN: starter size dictionary, editable by staff. Final list per category pending owner.
insert into public.option_values (option_type_id, code, labels, size_system, position)
select t.id, v.code, v.labels::jsonb, v.system, v.pos
from public.option_types t
join (values
  ('xs', '{"ar":"XS","en":"XS"}', 'letter', 1), ('s', '{"ar":"S","en":"S"}', 'letter', 2),
  ('m', '{"ar":"M","en":"M"}', 'letter', 3), ('l', '{"ar":"L","en":"L"}', 'letter', 4),
  ('xl', '{"ar":"XL","en":"XL"}', 'letter', 5), ('xxl', '{"ar":"XXL","en":"XXL"}', 'letter', 6),
  ('one-size', '{"ar":"مقاس واحد","en":"One size"}', 'one_size', 100)
) as v(code, labels, system, pos) on t.key = 'size';

insert into public.option_values (option_type_id, code, labels, size_system, position)
select t.id, 'eu-' || n, jsonb_build_object('ar', n::text, 'en', 'EU ' || n), 'eu_shoe', 200 + n
from public.option_types t, generate_series(35, 46) n where t.key = 'size';

insert into public.option_values (option_type_id, code, labels, swatch_hex, position)
select t.id, v.code, v.labels::jsonb, v.hex, v.pos
from public.option_types t
join (values
  ('black', '{"ar":"أسود","en":"Black"}', '#111111', 1),
  ('white', '{"ar":"أبيض","en":"White"}', '#FFFFFF', 2),
  ('beige', '{"ar":"بيج","en":"Beige"}', '#D8C8AE', 3),
  ('navy', '{"ar":"كحلي","en":"Navy"}', '#1F2A44', 4),
  ('grey', '{"ar":"رمادي","en":"Grey"}', '#8A8A8A', 5)
) as v(code, labels, hex, pos) on t.key = 'color';

create table public.product_options (
  product_id uuid not null references public.products (id) on delete cascade,
  option_type_id uuid not null references public.option_types (id) on delete restrict,
  position smallint not null check (position between 1 and 3),
  primary key (product_id, option_type_id),
  unique (product_id, position)
);

create table public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete restrict,
  sku text not null unique check (sku ~ '^[A-Za-z0-9][A-Za-z0-9._-]{1,63}$'),
  barcode text unique,
  price_override_minor bigint check (price_override_minor >= 0),
  status public.variant_status not null default 'active',
  weight_grams integer check (weight_grams > 0),
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index product_variants_product_idx on public.product_variants (product_id);

create table public.variant_option_values (
  variant_id uuid not null references public.product_variants (id) on delete cascade,
  option_type_id uuid not null references public.option_types (id) on delete restrict,
  option_value_id uuid not null references public.option_values (id) on delete restrict,
  primary key (variant_id, option_type_id)
);

-- The option value must belong to the option type, and the type must be one of the product's options.
create or replace function private.check_variant_option_value()
returns trigger language plpgsql set search_path = '' as $$
begin
  if not exists (
    select 1 from public.option_values ov
    where ov.id = new.option_value_id and ov.option_type_id = new.option_type_id
  ) then
    perform private.fail('invalid_option_value', 'value does not belong to the option type');
  end if;
  if not exists (
    select 1 from public.product_variants v
    join public.product_options po on po.product_id = v.product_id and po.option_type_id = new.option_type_id
    where v.id = new.variant_id
  ) then
    perform private.fail('invalid_option_type', 'option type is not configured on this product');
  end if;
  return new;
end;
$$;
create trigger variant_option_values_check before insert or update on public.variant_option_values
  for each row execute function private.check_variant_option_value();

-- Two variants of one product may not have the same combination of option values.
create or replace function private.check_variant_combination_unique()
returns trigger language plpgsql set search_path = '' as $$
declare
  v_product uuid;
begin
  select product_id into v_product from public.product_variants where id = new.variant_id;
  if exists (
    with sigs as (
      select v.id, string_agg(vov.option_value_id::text, ',' order by vov.option_type_id) sig
      from public.product_variants v
      join public.variant_option_values vov on vov.variant_id = v.id
      where v.product_id = v_product and v.status <> 'archived'
      group by v.id
    )
    select 1 from sigs a join sigs b on a.sig = b.sig and a.id <> b.id
  ) then
    perform private.fail('duplicate_variant', 'another variant already has these option values');
  end if;
  return null;
end;
$$;
create constraint trigger variant_combination_unique after insert or update on public.variant_option_values
  deferrable initially deferred
  for each row execute function private.check_variant_combination_unique();

create table public.product_media (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  variant_id uuid references public.product_variants (id) on delete set null,
  option_value_id uuid references public.option_values (id) on delete set null,
  storage_path text not null check (storage_path ~ '^[A-Za-z0-9/_.-]+$'),
  renditions jsonb not null default '{}'::jsonb,
  alt jsonb not null default '{}'::jsonb,
  width integer check (width > 0),
  height integer check (height > 0),
  position integer not null default 0,
  created_at timestamptz not null default now()
);
create index product_media_product_idx on public.product_media (product_id, position);

create table public.collections (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  is_active boolean not null default true,
  starts_at timestamptz,
  ends_at timestamptz,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint collections_window check (ends_at is null or starts_at is null or ends_at > starts_at)
);

create table public.collection_translations (
  collection_id uuid not null references public.collections (id) on delete cascade,
  locale text not null references public.locales (code),
  name text not null,
  description text,
  primary key (collection_id, locale)
);

create table public.collection_products (
  collection_id uuid not null references public.collections (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete cascade,
  position integer not null default 0,
  primary key (collection_id, product_id)
);
create index collection_products_product_idx on public.collection_products (product_id);

-- Timestamps & audit -------------------------------------------------------------------
create trigger brands_updated_at before update on public.brands for each row execute function private.set_updated_at();
create trigger categories_updated_at before update on public.categories for each row execute function private.set_updated_at();
create trigger products_updated_at before update on public.products for each row execute function private.set_updated_at();
create trigger product_variants_updated_at before update on public.product_variants for each row execute function private.set_updated_at();
create trigger collections_updated_at before update on public.collections for each row execute function private.set_updated_at();

create trigger brands_audit after insert or update or delete on public.brands for each row execute function private.audit_row_change();
create trigger categories_audit after insert or update or delete on public.categories for each row execute function private.audit_row_change();
create trigger products_audit after insert or update or delete on public.products for each row execute function private.audit_row_change();
create trigger product_variants_audit after insert or update or delete on public.product_variants for each row execute function private.audit_row_change();
create trigger collections_audit after insert or update or delete on public.collections for each row execute function private.audit_row_change();

-- Publishing requires catalog.publish; keeps published_at/archived_at consistent.
create or replace function private.guard_product_status()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' or new.status is distinct from old.status then
    if auth.uid() is not null and new.status in ('published', 'archived')
       and not private.has_permission(case new.status when 'published' then 'catalog.publish' else 'catalog.delete' end) then
      perform private.fail('forbidden', 'missing permission to change product status to ' || new.status);
    end if;
    if new.status = 'published' then
      if tg_op = 'INSERT' then
        perform private.fail('publish_after_create', 'create as draft, add translations and variants, then publish');
      end if;
      if not exists (select 1 from public.product_translations t join public.locales l on l.code = t.locale and l.is_default
                     where t.product_id = new.id) then
        perform private.fail('missing_translation', 'a published product needs a name in the default language');
      end if;
      new.published_at := coalesce(new.published_at, now());
      new.archived_at := null;
    elsif new.status = 'archived' then
      new.archived_at := now();
    end if;
  end if;
  if auth.uid() is not null then
    new.updated_by := auth.uid();
    if tg_op = 'INSERT' then new.created_by := auth.uid(); end if;
  end if;
  return new;
end;
$$;
create trigger products_guard_status before insert or update on public.products
  for each row execute function private.guard_product_status();

-- Private commercial data -------------------------------------------------------------
create table private.suppliers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  contact_name text,
  phone text,
  email extensions.citext,
  address text,
  payment_terms text,
  notes text,
  status text not null default 'active' check (status in ('active', 'inactive')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger suppliers_updated_at before update on private.suppliers for each row execute function private.set_updated_at();
create trigger suppliers_audit after insert or update or delete on private.suppliers for each row execute function private.audit_row_change();

create table private.supplier_products (
  supplier_id uuid not null references private.suppliers (id) on delete restrict,
  variant_id uuid not null references public.product_variants (id) on delete cascade,
  supplier_sku text,
  cost_minor bigint not null check (cost_minor >= 0),
  currency char(3) not null default 'DZD' references public.currencies (code),
  lead_time_days integer check (lead_time_days >= 0),
  is_preferred boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (supplier_id, variant_id)
);
create unique index supplier_products_one_preferred on private.supplier_products (variant_id) where is_preferred;

-- Current unit cost per variant (Q6: weighted average, updated on stock receipt).
create table private.variant_costs (
  variant_id uuid primary key references public.product_variants (id) on delete cascade,
  unit_cost_minor bigint not null check (unit_cost_minor >= 0),
  currency char(3) not null default 'DZD' references public.currencies (code),
  updated_at timestamptz not null default now()
);
create trigger variant_costs_audit after insert or update or delete on private.variant_costs for each row execute function private.audit_row_change();

-- RLS: staff-only access to catalog tables (customers use catalog_v1_* functions) ------
do $$
declare t text;
begin
  foreach t in array array['brands','categories','category_translations','products','product_translations',
    'product_categories','option_types','option_values','product_options','product_variants',
    'variant_option_values','product_media','collections','collection_translations','collection_products']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('create policy %I on public.%I for select to authenticated using (private.has_permission(''catalog.view''))', t || '_staff_read', t);
    execute format('create policy %I on public.%I for insert to authenticated with check (private.has_permission(''catalog.create''))', t || '_staff_insert', t);
    execute format('create policy %I on public.%I for update to authenticated using (private.has_permission(''catalog.edit'')) with check (private.has_permission(''catalog.edit''))', t || '_staff_update', t);
    execute format('create policy %I on public.%I for delete to authenticated using (private.has_permission(''catalog.delete''))', t || '_staff_delete', t);
  end loop;
end;
$$;
-- Products and variants are archived, never deleted (order history references them).
revoke delete on public.products, public.product_variants from authenticated;

alter table private.suppliers enable row level security;
alter table private.supplier_products enable row level security;
alter table private.variant_costs enable row level security;
