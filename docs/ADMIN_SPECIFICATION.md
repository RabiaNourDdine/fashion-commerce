# Admin Dashboard Specification

> **Status:** Foundation shell implemented · **Finalized in:** Phase 5 · Detailed design: [PHASE_0_DISCOVERY_REPORT.md](PHASE_0_DISCOVERY_REPORT.md)

## Implemented (Phase 1)

Separate Next.js app (port 3001 locally, separate deployment/domain in production); hardened headers; `robots.txt` disallow; placeholder page.

## Planned (Phase 5)

Staff sign-in with mandatory TOTP MFA · overview · products/variants/media · inventory (levels, ledger, adjustments, alerts) · orders (confirmation flow, status transitions, notes, returns/refunds) · customers (PII masked without permission) · suppliers · coupons · shipping carriers/zones/rates · content · staff & roles · settings · audit log · core analytics.

Permission codes: `packages/domain/src/permissions.ts`; default role→permission mapping is seeded in Phase 2 and editable by owners.
Every module gets permission tests per role.
