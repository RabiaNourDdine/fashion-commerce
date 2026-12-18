# ADR-03: Android approach

- **Status:** Accepted (owner approved the Phase 0 architecture on 2026-12-18)
- **Source:** docs/PHASE_0_DISCOVERY_REPORT.md §3.2

## Decision

**Capacitor + Vite React SPA bundled into the APK**, with customer screens shared via `packages/storefront-ui`

## Rationale

A real app: works without loading a website, has offline/loading states, native config, deep links. Next.js server features (SSR, server actions) cannot run inside Capacitor.

## Alternatives considered

(a) Capacitor pointed at the live website URL — **rejected**: the directive forbids it and it carries Play "minimum functionality" policy risk. (b) Next.js `output: export` for mobile — fragile dual-mode code that forbids server features in shared pages. (c) React Native — a second UI stack, outside the directive's direction.

## Consequences / follow-up

Revisit if the rationale above stops holding. A superseding ADR must reference this one.
