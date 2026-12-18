# QA Test Plan & Report

> **Status:** Phase 1 results recorded · **Finalized in:** living document · Detailed design: [PHASE_0_DISCOVERY_REPORT.md](PHASE_0_DISCOVERY_REPORT.md)

## Test layers

| Layer                                           | Tool                                     | Location                                         | Runs in             |
| ----------------------------------------------- | ---------------------------------------- | ------------------------------------------------ | ------------------- |
| Unit                                            | Vitest 5                                 | `packages/*/src/**/*.test.ts`                    | `pnpm test`, CI     |
| Database (functions, constraints, RLS per role) | pgTAP via `supabase test db`             | `supabase/tests/`                                | `pnpm db:test`, CI  |
| Integration (API + DB)                          | Vitest against local stack               | `tests/integration/`                             | Phase 2             |
| E2E                                             | Playwright (desktop + Pixel 7 viewports) | `tests/e2e/`                                     | `pnpm test:e2e`, CI |
| Security                                        | bundle scan, RLS suites, HTTP suites     | `scripts/`, `supabase/tests/`, `tests/security/` | CI                  |
| Android                                         | debug APK build in CI; emulator matrix   | `.github/workflows/ci.yml`                       | Phase 6             |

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

## Known defects

None open. See [CURRENT_STATUS.md](CURRENT_STATUS.md) for limitations.
