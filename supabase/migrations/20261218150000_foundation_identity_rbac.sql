-- =============================================================================
-- 0001 Foundation: privileges, schemas, helpers, identity, RBAC, audit log.
-- See docs/DATABASE_SCHEMA.md and docs/SECURITY_MODEL.md.
-- =============================================================================

-- Extensions --------------------------------------------------------------------
create extension if not exists citext with schema extensions;
create extension if not exists btree_gist with schema extensions;
create extension if not exists pg_trgm with schema extensions;

-- Deny by default ------------------------------------------------------------------
-- Supabase grants table/function privileges to anon/authenticated by default.
-- We revoke those defaults: every table and function below is granted explicitly.
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
alter default privileges in schema public revoke all on functions from anon, authenticated, public;
alter default privileges revoke execute on functions from public;

-- Private schema: never exposed through the Data API (not in api.schemas).
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
-- Policies call private helper functions, which requires USAGE (not table access).
grant usage on schema private to anon, authenticated;
alter default privileges in schema private revoke all on tables from anon, authenticated, public;
alter default privileges in schema private revoke all on functions from anon, authenticated, public;

-- Generic helpers ------------------------------------------------------------------
create or replace function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create or replace function private.prevent_mutation()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'Table %.% is append-only (% not allowed)', tg_table_schema, tg_table_name, tg_op
    using errcode = 'P0001';
end;
$$;

-- Business errors use SQLSTATE P0001 with a stable machine code in DETAIL-free MESSAGE
-- form 'code: human text' so the Commerce API can map them.
create or replace function private.fail(p_code text, p_message text default null)
returns void
language plpgsql
set search_path = ''
as $$
begin
  raise exception '%', p_code || coalesce(': ' || p_message, '') using errcode = 'P0001';
end;
$$;

-- Identity ---------------------------------------------------------------------------
create table public.locales (
  code text primary key check (code ~ '^[a-z]{2}(-[A-Z]{2})?$'),
  name text not null,
  direction text not null check (direction in ('ltr', 'rtl')),
  is_enabled boolean not null default true,
  is_default boolean not null default false,
  position smallint not null default 0
);
create unique index locales_single_default on public.locales (is_default) where is_default;

insert into public.locales (code, name, direction, is_enabled, is_default, position) values
  ('ar', 'العربية', 'rtl', true, true, 1),
  ('en', 'English', 'ltr', true, false, 2),
  ('fr', 'Français', 'ltr', false, false, 3);

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text check (char_length(display_name) <= 120),
  preferred_locale text references public.locales (code),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger profiles_updated_at before update on public.profiles
  for each row execute function private.set_updated_at();

-- Staff & RBAC -----------------------------------------------------------------------
create table public.staff_members (
  user_id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null check (char_length(full_name) between 1 and 120),
  status text not null default 'active' check (status in ('active', 'suspended')),
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger staff_members_updated_at before update on public.staff_members
  for each row execute function private.set_updated_at();

create table public.roles (
  id uuid primary key default gen_random_uuid(),
  key text not null unique check (key ~ '^[a-z][a-z_]{1,40}$'),
  name text not null,
  description text,
  is_system boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger roles_updated_at before update on public.roles
  for each row execute function private.set_updated_at();

create table public.permissions (
  code text primary key check (code ~ '^[a-z]+\.[a-z_]+$'),
  description text not null
);

create table public.role_permissions (
  role_id uuid not null references public.roles (id) on delete cascade,
  permission_code text not null references public.permissions (code) on delete cascade,
  primary key (role_id, permission_code)
);

create table public.staff_roles (
  user_id uuid not null references public.staff_members (user_id) on delete cascade,
  role_id uuid not null references public.roles (id) on delete restrict,
  granted_by uuid references auth.users (id) on delete set null,
  granted_at timestamptz not null default now(),
  primary key (user_id, role_id)
);
create index staff_roles_role_idx on public.staff_roles (role_id);

-- Authorization helpers ------------------------------------------------------------
-- Staff access requires: an active staff row AND a session at assurance level aal2 (MFA).
create or replace function private.is_active_staff(p_user uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.staff_members s
    where s.user_id = p_user and s.status = 'active'
  )
  and coalesce(auth.jwt() ->> 'aal', '') = 'aal2';
$$;

create or replace function private.has_permission(p_code text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.is_active_staff(auth.uid()) and exists (
    select 1
    from public.staff_roles sr
    join public.role_permissions rp on rp.role_id = sr.role_id
    where sr.user_id = auth.uid() and rp.permission_code = p_code
  );
$$;

create or replace function private.require_permission(p_code text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.has_permission(p_code) then
    perform private.fail('forbidden', 'missing permission ' || p_code);
  end if;
end;
$$;

grant execute on function private.is_active_staff(uuid) to anon, authenticated;
grant execute on function private.has_permission(text) to anon, authenticated;

-- Public RPC so the admin UI can decide what to show (UX only; the DB re-checks).
create or replace function public.has_permission(p_code text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$ select private.has_permission(p_code); $$;
grant execute on function public.has_permission(text) to authenticated;

create or replace function public.my_permissions()
returns setof text
language sql
stable
security definer
set search_path = ''
as $$
  select distinct rp.permission_code
  from public.staff_roles sr
  join public.role_permissions rp on rp.role_id = sr.role_id
  where sr.user_id = auth.uid() and private.is_active_staff(auth.uid())
  order by 1;
$$;
grant execute on function public.my_permissions() to authenticated;

-- Audit log (append-only) -------------------------------------------------------------
create table public.audit_logs (
  id bigint generated always as identity primary key,
  occurred_at timestamptz not null default now(),
  actor_id uuid,
  actor_type text not null check (actor_type in ('staff', 'customer', 'system')),
  action text not null,
  entity_type text not null,
  entity_id text,
  data jsonb not null default '{}'::jsonb
);
create index audit_logs_entity_idx on public.audit_logs (entity_type, entity_id, occurred_at desc);
create index audit_logs_actor_idx on public.audit_logs (actor_id, occurred_at desc);
create trigger audit_logs_append_only before update or delete on public.audit_logs
  for each row execute function private.prevent_mutation();

create or replace function private.audit(
  p_action text, p_entity_type text, p_entity_id text, p_data jsonb default '{}'::jsonb
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.audit_logs (actor_id, actor_type, action, entity_type, entity_id, data)
  values (
    auth.uid(),
    case
      when auth.uid() is null then 'system'
      when private.is_active_staff(auth.uid()) then 'staff'
      else 'customer'
    end,
    p_action, p_entity_type, p_entity_id, coalesce(p_data, '{}'::jsonb)
  );
end;
$$;

-- Generic row-change audit trigger for staff-edited configuration/catalog tables.
create or replace function private.audit_row_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_old jsonb := case when tg_op in ('UPDATE', 'DELETE') then to_jsonb(old) end;
  v_new jsonb := case when tg_op in ('INSERT', 'UPDATE') then to_jsonb(new) end;
  v_id text := coalesce(v_new ->> 'id', v_old ->> 'id', v_new ->> 'key', v_old ->> 'key',
                        v_new ->> 'user_id', v_old ->> 'user_id', v_new ->> 'variant_id', v_old ->> 'variant_id');
  v_changes jsonb;
begin
  if tg_op = 'UPDATE' then
    select coalesce(jsonb_object_agg(n.key, jsonb_build_object('from', v_old -> n.key, 'to', n.value)), '{}'::jsonb)
      into v_changes
    from jsonb_each(v_new) n
    where n.key not in ('updated_at') and (v_old -> n.key) is distinct from n.value;
    if v_changes = '{}'::jsonb then
      return new;
    end if;
  end if;
  perform private.audit(
    lower(tg_op), tg_table_schema || '.' || tg_table_name, v_id,
    case tg_op when 'UPDATE' then jsonb_build_object('changes', v_changes)
               when 'INSERT' then jsonb_build_object('new', v_new)
               else jsonb_build_object('old', v_old) end
  );
  return coalesce(new, old);
end;
$$;

create trigger staff_members_audit after insert or update or delete on public.staff_members
  for each row execute function private.audit_row_change();
create trigger roles_audit after insert or update or delete on public.roles
  for each row execute function private.audit_row_change();
create trigger role_permissions_audit after insert or update or delete on public.role_permissions
  for each row execute function private.audit_row_change();
create trigger staff_roles_audit after insert or update or delete on public.staff_roles
  for each row execute function private.audit_row_change();

-- Privilege escalation guard: a staff member may only grant roles whose permissions
-- they hold themselves, and only an owner may grant the owner role.
create or replace function private.guard_role_grant()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_role_key text;
begin
  if auth.uid() is null then
    return new; -- migrations / service maintenance
  end if;
  select key into v_role_key from public.roles where id = new.role_id;
  if v_role_key = 'owner' and not exists (
    select 1 from public.staff_roles sr join public.roles r on r.id = sr.role_id
    where sr.user_id = auth.uid() and r.key = 'owner'
  ) then
    perform private.fail('forbidden', 'only an owner can grant the owner role');
  end if;
  if exists (
    select 1 from public.role_permissions rp
    where rp.role_id = new.role_id and not private.has_permission(rp.permission_code)
  ) then
    perform private.fail('forbidden', 'cannot grant a role with permissions you do not hold');
  end if;
  return new;
end;
$$;
create trigger staff_roles_guard before insert or update on public.staff_roles
  for each row execute function private.guard_role_grant();

create or replace function private.guard_role_permission_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    return coalesce(new, old);
  end if;
  if exists (select 1 from public.roles r where r.id = coalesce(new.role_id, old.role_id) and r.is_system) then
    perform private.fail('forbidden', 'system roles are managed by migrations');
  end if;
  if tg_op in ('INSERT', 'UPDATE') and not private.has_permission(new.permission_code) then
    perform private.fail('forbidden', 'cannot add a permission you do not hold');
  end if;
  return coalesce(new, old);
end;
$$;
create trigger role_permissions_guard before insert or update or delete on public.role_permissions
  for each row execute function private.guard_role_permission_change();

-- Seed: permissions (vocabulary mirrors packages/domain/src/permissions.ts) -----------
insert into public.permissions (code, description) values
  ('catalog.view', 'View products, categories, collections in the admin'),
  ('catalog.create', 'Create products and catalog entities'),
  ('catalog.edit', 'Edit products and catalog entities'),
  ('catalog.publish', 'Publish or unpublish products'),
  ('catalog.delete', 'Archive products and catalog entities'),
  ('costs.view', 'View purchase costs and margins'),
  ('inventory.view', 'View stock levels and movements'),
  ('inventory.adjust', 'Adjust stock with a reason'),
  ('inventory.receive', 'Receive stock'),
  ('orders.view', 'View orders'),
  ('orders.update_status', 'Move orders through the lifecycle'),
  ('orders.cancel', 'Cancel orders'),
  ('orders.edit', 'Edit order details'),
  ('orders.refund', 'Record refunds'),
  ('customers.view', 'View customers (masked contact data)'),
  ('customers.view_pii', 'View full customer contact data'),
  ('customers.edit', 'Edit customers'),
  ('suppliers.view', 'View suppliers'),
  ('suppliers.manage', 'Manage suppliers and supplier products'),
  ('purchasing.manage', 'Manage purchase orders'),
  ('marketing.manage', 'Manage coupons, promotions, campaigns'),
  ('shipping.manage', 'Manage carriers, zones and rates'),
  ('content.manage', 'Manage storefront content'),
  ('analytics.view', 'View operational analytics'),
  ('analytics.view_financials', 'View revenue, costs and profit'),
  ('staff.manage', 'Manage staff accounts and roles'),
  ('settings.manage', 'Change store settings'),
  ('audit.view', 'Read the audit log');

-- Seed: proposed system roles (report §8 / directive module 12). Custom roles can be added.
insert into public.roles (key, name, description, is_system) values
  ('owner', 'Owner / Super Admin', 'Full access, including staff and settings', true),
  ('administrator', 'Administrator', 'Full operational access except owner-only actions', true),
  ('product_manager', 'Product Manager', 'Catalog management', true),
  ('inventory_manager', 'Inventory Manager', 'Stock and suppliers', true),
  ('order_manager', 'Order Manager', 'Order processing and shipping', true),
  ('customer_support', 'Customer Support', 'Orders and customers, no costs', true),
  ('marketing_manager', 'Marketing Manager', 'Promotions and content', true),
  ('analyst', 'Analyst', 'Read-only analytics', true);

insert into public.role_permissions (role_id, permission_code)
select r.id, p.code from public.roles r cross join public.permissions p where r.key = 'owner';

insert into public.role_permissions (role_id, permission_code)
select r.id, p.code from public.roles r cross join public.permissions p
where r.key = 'administrator' and p.code <> 'staff.manage';

insert into public.role_permissions (role_id, permission_code)
select r.id, x.code from public.roles r
join (values
  ('product_manager', 'catalog.view'), ('product_manager', 'catalog.create'), ('product_manager', 'catalog.edit'),
  ('product_manager', 'catalog.publish'), ('product_manager', 'catalog.delete'), ('product_manager', 'inventory.view'),
  ('product_manager', 'content.manage'),
  ('inventory_manager', 'catalog.view'), ('inventory_manager', 'inventory.view'), ('inventory_manager', 'inventory.adjust'),
  ('inventory_manager', 'inventory.receive'), ('inventory_manager', 'costs.view'), ('inventory_manager', 'suppliers.view'),
  ('inventory_manager', 'suppliers.manage'), ('inventory_manager', 'purchasing.manage'),
  ('order_manager', 'orders.view'), ('order_manager', 'orders.update_status'), ('order_manager', 'orders.cancel'),
  ('order_manager', 'orders.edit'), ('order_manager', 'customers.view'), ('order_manager', 'customers.view_pii'),
  ('order_manager', 'inventory.view'), ('order_manager', 'catalog.view'),
  ('customer_support', 'orders.view'), ('customer_support', 'orders.update_status'), ('customer_support', 'customers.view'),
  ('customer_support', 'customers.view_pii'), ('customer_support', 'catalog.view'),
  ('marketing_manager', 'marketing.manage'), ('marketing_manager', 'content.manage'), ('marketing_manager', 'catalog.view'),
  ('marketing_manager', 'analytics.view'),
  ('analyst', 'analytics.view'), ('analyst', 'catalog.view'), ('analyst', 'orders.view'), ('analyst', 'inventory.view')
) as x(role_key, code) on x.role_key = r.key;

-- Owner bootstrap (run once by an operator with database access; never exposed via API).
create or replace function private.bootstrap_owner(p_user_id uuid, p_full_name text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.staff_members (user_id, full_name) values (p_user_id, p_full_name)
  on conflict (user_id) do update set status = 'active';
  insert into public.staff_roles (user_id, role_id)
  select p_user_id, id from public.roles where key = 'owner'
  on conflict do nothing;
end;
$$;
revoke all on function private.bootstrap_owner(uuid, text) from public, anon, authenticated;

-- RLS ----------------------------------------------------------------------------------
alter table public.locales enable row level security;
alter table public.profiles enable row level security;
alter table public.staff_members enable row level security;
alter table public.roles enable row level security;
alter table public.permissions enable row level security;
alter table public.role_permissions enable row level security;
alter table public.staff_roles enable row level security;
alter table public.audit_logs enable row level security;

grant select on public.locales to anon, authenticated;
create policy locales_read on public.locales for select to anon, authenticated using (is_enabled or private.is_active_staff());

grant select, update on public.profiles to authenticated;
grant insert on public.profiles to authenticated;
create policy profiles_own_select on public.profiles for select to authenticated
  using (id = auth.uid() or private.has_permission('customers.view'));
create policy profiles_own_insert on public.profiles for insert to authenticated with check (id = auth.uid());
create policy profiles_own_update on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

grant select, insert, update on public.staff_members to authenticated;
create policy staff_members_read on public.staff_members for select to authenticated
  using (user_id = auth.uid() or private.has_permission('staff.manage'));
create policy staff_members_write on public.staff_members for insert to authenticated
  with check (private.has_permission('staff.manage'));
create policy staff_members_update on public.staff_members for update to authenticated
  using (private.has_permission('staff.manage') and user_id <> auth.uid())
  with check (private.has_permission('staff.manage'));

grant select, insert, update on public.roles to authenticated;
create policy roles_read on public.roles for select to authenticated using (private.is_active_staff());
create policy roles_insert on public.roles for insert to authenticated
  with check (private.has_permission('staff.manage') and not is_system);
create policy roles_update on public.roles for update to authenticated
  using (private.has_permission('staff.manage') and not is_system)
  with check (private.has_permission('staff.manage') and not is_system);

grant select on public.permissions to authenticated;
create policy permissions_read on public.permissions for select to authenticated using (private.is_active_staff());

grant select, insert, delete on public.role_permissions to authenticated;
create policy role_permissions_read on public.role_permissions for select to authenticated using (private.is_active_staff());
create policy role_permissions_insert on public.role_permissions for insert to authenticated
  with check (private.has_permission('staff.manage'));
create policy role_permissions_delete on public.role_permissions for delete to authenticated
  using (private.has_permission('staff.manage'));

grant select, insert, delete on public.staff_roles to authenticated;
create policy staff_roles_read on public.staff_roles for select to authenticated
  using (user_id = auth.uid() or private.has_permission('staff.manage'));
create policy staff_roles_insert on public.staff_roles for insert to authenticated
  with check (private.has_permission('staff.manage') and user_id <> auth.uid());
create policy staff_roles_delete on public.staff_roles for delete to authenticated
  using (private.has_permission('staff.manage') and user_id <> auth.uid());

grant select on public.audit_logs to authenticated;
create policy audit_logs_read on public.audit_logs for select to authenticated using (private.has_permission('audit.view'));
