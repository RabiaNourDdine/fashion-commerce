# Changelog

All notable changes to this project. Format: [Keep a Changelog](https://keepachangelog.com/); versions follow phases until the first release.

## [Phase 1 — Foundation] — 2026-12-18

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
