# FASHION-COMMERCE

A premium hybrid fashion commerce ecosystem: a **customer website**, an **Android app** and a **private administration dashboard**, all running on **one central backend** (Supabase / PostgreSQL). Algeria first (Arabic RTL, English, DZD, Cash on Delivery), built for international expansion.

> **Status:** Phase 1 (Foundation) complete. Pages are placeholders; the brand identity is temporary. See [docs/CURRENT_STATUS.md](docs/CURRENT_STATUS.md).

## Structure

| Path              | What                                                                                                   |
| ----------------- | ------------------------------------------------------------------------------------------------------ |
| `apps/storefront` | Public website (Next.js) + Commerce API at `/api/v1`                                                   |
| `apps/admin`      | Private staff dashboard (Next.js, separate deployment)                                                 |
| `apps/mobile`     | Android app (Vite + React bundled in Capacitor); Android Studio project in `apps/mobile/android`       |
| `packages/*`      | Shared domain rules, validation, i18n, API client, server-only code, design system, shared customer UI |
| `supabase/`       | Database config, migrations, seeds, pgTAP tests                                                        |
| `tests/`          | End-to-end, integration and security suites                                                            |
| `docs/`           | Specifications, ADRs, status                                                                           |

## Requirements

- Node.js 24 (`.nvmrc`) and pnpm 10 (`corepack enable`)
- Docker (only for the local database)
- JDK 21 + Android SDK platform 37 (only for Android builds)

## Commands

```bash
pnpm install
pnpm dev            # storefront :3000 · admin :3001 · mobile web :5173
pnpm lint && pnpm typecheck && pnpm test
pnpm build && pnpm check:bundles
pnpm test:e2e       # after pnpm build
pnpm db:start && pnpm db:test && pnpm db:lint
```

Android debug APK:

```bash
pnpm --filter @fc/mobile android:debug
```

## Security rules (short version)

- Never commit secrets. Only `.env.example` files are tracked. **This repository is public.**
- `NEXT_PUBLIC_*` and `VITE_*` values are public. The Supabase service-role key is server-only; CI fails if it appears in any shipped bundle.
- Prices, totals, stock and order status are decided by the server and database, never by a client.

## Documentation

[Master blueprint](docs/MASTER_BLUEPRINT.md) · [Product requirements](docs/PRODUCT_REQUIREMENTS.md) · [System architecture](docs/SYSTEM_ARCHITECTURE.md) · [Database schema](docs/DATABASE_SCHEMA.md) · [Relationships](docs/DATABASE_RELATIONSHIPS.md) · [Security model](docs/SECURITY_MODEL.md) · [Business rules](docs/BUSINESS_RULES.md) · [Storefront](docs/STOREFRONT_SPECIFICATION.md) · [Admin](docs/ADMIN_SPECIFICATION.md) · [Android](docs/ANDROID_SPECIFICATION.md) · [Design system](docs/DESIGN_SYSTEM.md) · [API](docs/API_DOCUMENTATION.md) · [QA plan](docs/QA_TEST_PLAN.md) · [Deployment](docs/DEPLOYMENT_GUIDE.md) · [Google Play](docs/GOOGLE_PLAY_RELEASE_GUIDE.md) · [Changelog](docs/CHANGELOG.md) · [Current status](docs/CURRENT_STATUS.md) · [ADRs](docs/adr/README.md) · [Phase 0 report](docs/PHASE_0_DISCOVERY_REPORT.md)
