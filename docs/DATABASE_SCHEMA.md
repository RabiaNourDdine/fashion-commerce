# Database Schema

> **Status:** Proposal (Phase 0) — no migrations yet · **Finalized in:** Phase 2 · Detailed design: [PHASE_0_DISCOVERY_REPORT.md](PHASE_0_DISCOVERY_REPORT.md)

## Conventions

UUID keys; human numbers from sequences; `bigint *_minor` + `currency` for money; `created_at/updated_at` everywhere; RLS enabled on **every** table (CI-enforced); append-only ledger/audit tables; soft-delete (`archived_at`) for catalog entities; private commercial data in a non-exposed `private` schema.

## Tables

The full table catalogue by domain (identity & RBAC, reference data, catalog, private commercial data, inventory, customers & carts, orders/payments/returns, shipping, marketing & content, system) is in the report §5.2, with R1/R2/R3 tags.

For every table Phase 2 will document here: purpose · PK · FKs · constraints · indexes · important fields · access policies · retention.

## Prerequisite owner decisions

Q4 ownership types · Q6 costing method · Q8 guest checkout · Q9 confirmation step · Q10 reservation expiry · Q14 VAT · Q15 stacking · Q16 rounding · Q22 login method · Q24 revenue recognition.

## Local development

`pnpm db:start` (Docker) → `pnpm db:test` (pgTAP) → `pnpm db:lint`. Migrations live in `supabase/migrations/` as `<timestamp>_name.sql`; production schema is never changed by hand.
