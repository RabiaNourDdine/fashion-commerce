# System Architecture

> **Status:** Approved (Phase 0); foundation implemented (Phase 1) · **Finalized in:** living document · Detailed design: [PHASE_0_DISCOVERY_REPORT.md](PHASE_0_DISCOVERY_REPORT.md)

## Context

See the system context diagram in the report §3.1 and the separation table in §3.3.

## Repository layout (implemented in Phase 1)

```
apps/storefront      Next.js 16 — public site; mounts the Commerce API at /api/v1
apps/admin           Next.js 16 — private dashboard (separate deployment, noindex, frame-deny)
apps/mobile          Vite 8 + React 19 + Capacitor 9 — bundled Android app (android/ committed)
packages/domain      pure rules & vocabularies (money, permissions, statuses) — no I/O
packages/validation  zod contracts (phone, idempotency, API shapes)
packages/i18n        locales, direction, ICU messages (ar, en)
packages/db-types    generated database types (Phase 2)
packages/api-client  typed /api/v1 client (web client code + Android)
packages/server      server-only code (env/secrets, API handlers); guarded by `server-only` + lint rule
packages/design-system tokens (Tailwind v4 @theme), temporary brand config
packages/storefront-ui customer screens shared by web and Android
packages/config      tsconfig + ESLint presets
supabase/            config, migrations, seeds, pgTAP tests
tests/               e2e (Playwright), integration, security
```

## Dependency rules

- Apps depend on packages; packages never depend on apps.
- `domain` depends on nothing. `validation` → zod. `server` → validation, domain.
- Client bundles (`apps/mobile`, `storefront-ui`, `design-system`, `api-client`) **may not import `@fc/server`** (ESLint `no-restricted-imports`; the `server-only` package also breaks such a build).
- Shared TS packages are consumed as source (`exports: ./src/index.ts`); Next.js transpiles them (`transpilePackages`), Vite compiles them directly.

## Runtime baseline (ADR-16)

Node 24 LTS (`.nvmrc`, `engines`), pnpm 10.28, TypeScript 6.0.3 (Next.js ESLint config supports < 6.1), Next.js 16.5.3, React 19.3.1, Tailwind 4.3.5, Vite 8.4.4, Capacitor 9.2.0, Vitest 5.1.2, Playwright 1.66.1, Supabase CLI 3.7.0, Turborepo 2.11.17, ESLint 9.39.5.

## Request flows

Checkout, admin status change and catalog propagation: report §3.4.
