# ADR-16: Runtime baseline

- **Status:** Accepted (owner approved the Phase 0 architecture on 2026-12-18)
- **Source:** docs/PHASE_0_DISCOVERY_REPORT.md §3.2

## Decision

**Node 24 LTS** pinned; exact dependency versions pinned; TS version = the one Next.js supports

## Rationale

Capacitor 9 needs Node ≥ 24; the latest majors (TS 7, Vitest 5) must be verified, not assumed

## Alternatives considered

Node 22 + Capacitor 8 (works now, earlier end of life)

## Consequences / follow-up

Revisit if the rationale above stops holding. A superseding ADR must reference this one.
