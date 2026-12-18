# ADR-17: Testing

- **Status:** Accepted (owner approved the Phase 0 architecture on 2026-12-18)
- **Source:** docs/PHASE_0_DISCOVERY_REPORT.md §3.2

## Decision

Vitest (units: pure domain + API) · **SQL tests (pgTAP) for functions and RLS per role** · Vitest integration against a real database · Playwright E2E (ar + en, mobile viewports) · Android: Capacitor app smoke tests on an emulator + manual test matrix

## Rationale

Money, stock and access rules are tested where they are enforced

## Alternatives considered

Mock-heavy tests that never touch real RLS

## Consequences / follow-up

Revisit if the rationale above stops holding. A superseding ADR must reference this one.
