# Changelog

All notable changes to this project. Format: [Keep a Changelog](https://keepachangelog.com/); versions follow phases until the first release.

## [Phase 3 — Design system] — 2026-12-18

### Decided

- The owner chose the **Casbah** direction. Karakou tokens, frame rules, fonts (Amiri, Cormorant Garamond, Readex Pro) and tests were removed; unit tests 74, E2E 36 after removal.

### Added

- Two proposed visual directions, "Casbah" (light) and "Karakou" (dark), as token sets in `directions.css`, each with one signature image frame.
- Self-hosted Arabic + Latin fonts (all OFL): Reem Kufi, Jost, IBM Plex Sans (+ Arabic), Amiri, Cormorant Garamond, Readex Pro.
- Components: buttons, form fields, choice groups, alerts, badges, skeleton, empty state, disclosure, data table, icons; commerce components: price, product card, size/colour/quantity pickers, header, footer, checkout steps, order summary, tracking timeline.
- Sample pages: store preview and style guide (`/[locale]/preview/[direction]`, `/[locale]/design/[direction]`), admin orders sample (`/design/[direction]`), and a preview in the Android app.
- Shop copy in Arabic and English; `interpolate()` in `@fc/i18n`.
- Tests: colour contrast (42), axe accessibility and RTL/LTR checks (E2E now 46). Dev dependency `@axe-core/playwright`.

## [Phase 2 — Database & backend] — 2026-12-18

### Added

- Six Supabase migrations: identity and RBAC (28 permissions, 8 roles, MFA-gated staff), audit log, reference data (DZD, 58 wilayas, 1,541 communes, settings), catalog, inventory ledger, customers, carts, shipping zones and rates, coupons, orders, payments (COD), shipments, returns tables, notification outbox, product-media storage.
- Single SQL pricing engine; idempotent order placement with stock reservation; order status transition table with stock effects; 48 h expiry of unconfirmed orders (pg_cron); tracking by order number + phone.
- Catalog read contract `catalog_v1_*` (categories, product list with search/filters/sort, product detail, delivery options).
- Commerce API v1: `POST /api/v1/checkout/quote`, `POST /api/v1/orders`, `GET /api/v1/orders/track`; shared zod contracts; typed client methods; rate-limiter interface.
- Generated database types (`pnpm db:types`).
- Tests: 82 pgTAP, 4 integration (concurrency, idempotency, API end-to-end, RLS via PostgREST), 52 unit tests.

### Changed

- Anonymous sign-ins enabled for guest checkout (owner decision Q8).
- `db:lint` also checks the `private` schema; CI runs the integration tests.

### Added

- pnpm + Turborepo monorepo with Node 24 baseline and pinned toolchain.
- Apps: `storefront` (Next.js 16, `/ar` RTL + `/en` LTR, `/api/v1/health`), `admin` (Next.js 16, hardened, noindex), `mobile` (Vite + React + Capacitor 9) with committed Android Studio project.
- Packages: `domain` (money in minor units, permission codes, status vocabularies), `validation` (Algerian mobile normalization, API contracts), `i18n` (ar/en catalogues, direction), `api-client`, `server` (server-only), `design-system` (tokens, temporary brand), `storefront-ui` (screen shared by web and Android), `db-types`, `config`.
- Supabase local configuration (Postgres 17, MFA enabled, stronger password policy) and pgTAP harness.
- Tests: 34 unit tests, 18 Playwright E2E tests (desktop + phone), pgTAP harness, bundle credential gate.
- CI workflow: quality + e2e, database, Android debug APK.
- Documentation: 17 required documents, 17 ADRs, Phase 0 discovery report.

## [Phase 0 — Discovery] — 2026-12-18

### Added

- Discovery and architecture report (approved by the owner).
