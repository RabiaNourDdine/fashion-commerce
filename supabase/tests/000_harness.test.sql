-- Phase 1 harness check: proves pgTAP runs against the local stack.
-- Phase 2 adds function, constraint and RLS-per-role suites (docs/QA_TEST_PLAN.md).
begin;
create extension if not exists pgtap with schema extensions;
select plan(3);

select ok(current_setting('server_version_num')::int >= 170000, 'Postgres 17 or newer (matches hosted Supabase)');
select has_schema('auth', 'Supabase auth schema is present');
select has_role('authenticated', 'authenticated role exists for RLS policies');

select * from finish();
rollback;
