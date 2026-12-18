# ADR-06: Customer write path

- **Status:** Accepted (owner approved the Phase 0 architecture on 2026-12-18)
- **Source:** docs/PHASE_0_DISCOVERY_REPORT.md §3.2

## Decision

**HTTP Commerce API `/api/v1`** (TypeScript, in `packages/server`, mounted in the storefront deployment)

## Rationale

Rate limiting and bot protection against fake COD orders; idempotency; a place for future payment webhooks and provider secrets; a stable contract for old app versions. Code lives in a package, so it can move to its own service later without a rewrite.

## Alternatives considered

Clients calling database RPCs directly (no rate limiting); Supabase Edge Functions (Deno runtime makes sharing monorepo packages harder — kept as an option for background workers)

## Consequences / follow-up

Revisit if the rationale above stops holding. A superseding ADR must reference this one.
