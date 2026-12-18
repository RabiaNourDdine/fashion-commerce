# Master Blueprint — FASHION-COMMERCE

> **Status:** Approved architecture (Phase 0) · **Finalized in:** living document · Detailed design: [PHASE_0_DISCOVERY_REPORT.md](PHASE_0_DISCOVERY_REPORT.md)

## Vision

A premium hybrid fashion commerce ecosystem for men and women — own-brand and curated supplier products — launching in Algeria (Cash on Delivery) and designed for international expansion.

## The ecosystem

| Experience       | Code                                                                     | Audience                  |
| ---------------- | ------------------------------------------------------------------------ | ------------------------- |
| Customer website | `apps/storefront` (Next.js)                                              | Public, customers, guests |
| Android app      | `apps/mobile` (Capacitor + React, bundled)                               | Customers, guests         |
| Admin dashboard  | `apps/admin` (Next.js, separate deployment)                              | Authorized staff only     |
| Central backend  | `supabase/` (Postgres, Auth, Storage) + `packages/server` (Commerce API) | —                         |

The backend is the single source of truth for products, prices, inventory, orders, customers, promotions, shipping, payments, permissions and financial records.

## Non-negotiable principles

1. Prices, discounts, delivery fees and totals are computed **only on the server** (ADR-05).
2. Stock and order status change **only through audited, transactional database functions** (ADR-04).
3. The service-role key **never** reaches a browser or the APK — enforced by `scripts/check-bundles-for-secrets.mjs` in CI.
4. Authorization is enforced at the **server and database** level; hidden buttons are not security.
5. Every inventory change writes a ledger row; order history is never lost (snapshots).
6. Arabic RTL is first-class, not a translation afterthought.
7. No phase is passed without its gate being executed and reported.

## Map of documents

See [README](../README.md#documentation). Decisions: [adr/](adr/README.md). Current state: [CURRENT_STATUS.md](CURRENT_STATUS.md).

## Release plan

R1 Launch (Algeria, COD) · R2 Operate & grow · R3 Expand — see report §10.2.
