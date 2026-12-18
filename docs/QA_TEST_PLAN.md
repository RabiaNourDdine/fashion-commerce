# QA Test Plan & Report

> **Status:** Phase 1 and Phase 2 results recorded · **Finalized in:** living document · Detailed design: [PHASE_0_DISCOVERY_REPORT.md](PHASE_0_DISCOVERY_REPORT.md)

## Test layers

| Layer                                           | Tool                                     | Location                                         | Runs in                     |
| ----------------------------------------------- | ---------------------------------------- | ------------------------------------------------ | --------------------------- |
| Unit                                            | Vitest 5                                 | `packages/*/src/**/*.test.ts`                    | `pnpm test`, CI             |
| Database (functions, constraints, RLS per role) | pgTAP via `supabase test db`             | `supabase/tests/`                                | `pnpm db:test`, CI          |
| Integration (API + DB)                          | Vitest against local stack               | `tests/integration/`                             | `pnpm test:integration`, CI |
| E2E                                             | Playwright (desktop + Pixel 7 viewports) | `tests/e2e/`                                     | `pnpm test:e2e`, CI         |
| Security                                        | bundle scan, RLS suites, HTTP suites     | `scripts/`, `supabase/tests/`, `tests/security/` | CI                          |
| Android                                         | debug APK build in CI; emulator matrix   | `.github/workflows/ci.yml`                       | Phase 6                     |

Severity levels: Critical · Major · Minor · Cosmetic. A test is reported as passed only if it was executed.

## Phase 1 execution report (2026-12-18, local container)

| Test                                                               | Expected          | Actual                                                 | Result | Evidence                                        |
| ------------------------------------------------------------------ | ----------------- | ------------------------------------------------------ | ------ | ----------------------------------------------- |
| Unit — domain (money, permissions, statuses)                       | pass              | 8/8                                                    | PASS   | `pnpm test`                                     |
| Unit — validation (Algerian mobiles, contracts)                    | pass              | 16/16                                                  | PASS   | `pnpm test`                                     |
| Unit — i18n (direction, catalogue key parity)                      | pass              | 3/3                                                    | PASS   | `pnpm test`                                     |
| Unit — api-client (contract, errors, network)                      | pass              | 4/4                                                    | PASS   | `pnpm test`                                     |
| Unit — server (health contract, secret-safe env errors)            | pass              | 2/2                                                    | PASS   | `pnpm test`                                     |
| Unit — design-system (placeholder flag)                            | pass              | 1/1                                                    | PASS   | `pnpm test`                                     |
| Lint (11 packages)                                                 | 0 errors/warnings | 0                                                      | PASS   | `pnpm lint`                                     |
| Typecheck (11 packages)                                            | 0 errors          | 0                                                      | PASS   | `pnpm typecheck`                                |
| Production builds (storefront, admin, mobile)                      | succeed           | succeed                                                | PASS   | `pnpm build`                                    |
| Bundle credential gate (clean output)                              | no findings       | 0 findings (30 files incl. APK assets)                 | PASS   | `pnpm check:bundles`                            |
| Bundle credential gate (planted service-role JWT)                  | must fail         | failed, exit 1                                         | PASS   | manual negative test                            |
| E2E storefront/admin/mobile-web (9 tests × 2 viewports)            | pass              | 18/18                                                  | PASS   | `pnpm test:e2e`                                 |
| pgTAP harness on local Supabase (Postgres 17)                      | pass              | 3/3                                                    | PASS   | `pnpm db:test`                                  |
| DB lint (public schema)                                            | no errors         | none                                                   | PASS   | `pnpm db:lint`                                  |
| Android debug APK                                                  | builds            | `app-debug.apk` 4.9 MB, appId/SDK/permissions verified | PASS   | `./gradlew assembleDebug`, apkanalyzer          |
| CI pipeline on GitHub (3 jobs: quality+e2e, database, Android APK) | green             | all 3 jobs succeeded                                   | PASS   | GitHub Actions run 50317224860 (commit a57200a) |

## Phase 2 execution report (2026-12-18, local container, local Supabase stack)

| Test                                                                                            | Expected     | Actual                                                  | Result | Evidence                      |
| ----------------------------------------------------------------------------------------------- | ------------ | ------------------------------------------------------- | ------ | ----------------------------- |
| Unit — all packages (domain 8, validation 19, i18n 3, api-client 6, server 15, design 1)        | pass         | 52/52                                                   | PASS   | `pnpm test`                   |
| Lint and typecheck (11 packages)                                                                | 0 errors     | 0                                                       | PASS   | `pnpm lint`, `pnpm typecheck` |
| Production builds (storefront with 4 API routes, admin, mobile)                                 | succeed      | succeed                                                 | PASS   | `pnpm build`                  |
| Bundle credential gate                                                                          | clean        | 30 files, clean                                         | PASS   | `pnpm check:bundles`          |
| Migrations apply from scratch                                                                   | succeed      | 6/6                                                     | PASS   | `pnpm db:reset`               |
| pgTAP — checkout, pricing, coupons, limits, idempotency, transitions, COD, history (010)        | pass         | 42/42                                                   | PASS   | `pnpm db:test`                |
| pgTAP — cancel, expiry, overselling, phone limit, private data, tracking privacy (020)          | pass         | 19/19                                                   | PASS   | `pnpm db:test`                |
| pgTAP — catalog contract: published only, filters, search ar/en, no counts/costs, storage (030) | pass         | 18/18                                                   | PASS   | `pnpm db:test`                |
| pgTAP — harness (000)                                                                           | pass         | 3/3                                                     | PASS   | `pnpm db:test`                |
| DB lint (`public` and `private`)                                                                | no issues    | none                                                    | PASS   | `pnpm db:lint`                |
| Integration — 12 buyers race for 3 units                                                        | 3 orders     | 3 orders, 9 refused `insufficient_stock`, 3 ledger rows | PASS   | `pnpm test:integration`       |
| Integration — 8 parallel retries with one idempotency key                                       | 1 order      | 1 order                                                 | PASS   | `pnpm test:integration`       |
| Integration — API: guest sign-in → quote → order → replay → stale total 409 → tracking 200/404  | as described | as described                                            | PASS   | `pnpm test:integration`       |
| Integration — RLS through PostgREST: other guest sees no orders; anon refused                   | as described | as described                                            | PASS   | `pnpm test:integration`       |
| E2E (9 tests × 2 viewports)                                                                     | pass         | 18/18                                                   | PASS   | `pnpm test:e2e`               |
| pgTAP re-run after integration data exists                                                      | pass         | 82/82                                                   | PASS   | `pnpm db:test`                |

CI on GitHub: run 50323288600 (commit dd3e9fa) — all 3 jobs green: quality + E2E, database (pgTAP 82/82, DB lint, integration 4/4), Android debug APK. The APK was built in CI, not locally. No screens use the new endpoints yet (Phase 3), so there are no E2E checkout tests yet.

## Phase 3 execution report (2026-12-18, local container)

| Test                                                                                             | Expected     | Actual          | Result | Evidence                                           |
| ------------------------------------------------------------------------------------------------ | ------------ | --------------- | ------ | -------------------------------------------------- |
| Unit — all packages (domain 8, validation 19, i18n 4, api-client 6, server 15, design-system 43) | pass         | 95/95           | PASS   | `pnpm test`                                        |
| Colour contrast, both directions (21 WCAG AA pairs each)                                         | pass         | 42/42           | PASS   | `contrast.test.ts`                                 |
| Format, lint and typecheck (11 packages)                                                         | 0 errors     | 0               | PASS   | `pnpm format:check`, `pnpm lint`, `pnpm typecheck` |
| Production builds (storefront with design/preview pages, admin with design pages, mobile)        | succeed      | succeed         | PASS   | `pnpm build`                                       |
| Bundle credential gate                                                                           | clean        | 31 files, clean | PASS   | `pnpm check:bundles`                               |
| axe WCAG 2.1 A/AA — store sample, 2 directions × ar/en × desktop/phone                           | 0 violations | 0               | PASS   | `pnpm test:e2e`                                    |
| axe WCAG 2.1 A/AA — style guide, 2 directions × ar/en × desktop/phone                            | 0 violations | 0               | PASS   | `pnpm test:e2e`                                    |
| axe WCAG 2.1 A/AA — admin sample, 2 directions × desktop/phone                                   | 0 violations | 0               | PASS   | `pnpm test:e2e`                                    |
| RTL/LTR: `dir` attribute and display font per direction                                          | as set       | as set          | PASS   | `pnpm test:e2e`                                    |
| Size picker by keyboard, missing size reported; phone validation; signature frames               | as described | as described    | PASS   | `pnpm test:e2e`                                    |
| Android bundle opens the design preview and returns                                              | as described | as described    | PASS   | `pnpm test:e2e`                                    |
| E2E total (23 tests × 2 viewports, includes the 18 earlier ones)                                 | pass         | 46/46           | PASS   | `pnpm test:e2e`                                    |

First axe run found 3 real problems (fixed before this report): unlabelled decorative garment drawings, and `aria-label` on a plain `div` for the loading skeleton. Database tests were not re-run in this phase because no migration changed; CI runs them on every push. Screenshots (RTL and LTR, desktop and phone, device scale 2) were sent to the owner for the direction choice.

**After the owner chose Casbah** (Karakou removed), the full gate was run again: format, lint and typecheck 0 errors; unit 74/74 (design-system contrast 21/21); builds succeed; bundle gate 31 files clean; E2E 36/36 (18 tests × 2 viewports, axe 0 violations).

## Known defects

None open. See [CURRENT_STATUS.md](CURRENT_STATUS.md) for limitations.
