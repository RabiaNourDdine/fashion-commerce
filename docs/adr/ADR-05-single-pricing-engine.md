# ADR-05: Single pricing engine

- **Status:** Accepted (owner approved the Phase 0 architecture on 2026-12-18)
- **Source:** docs/PHASE_0_DISCOVERY_REPORT.md §3.2

## Decision

Totals computed **only** by `pricing.quote()` in SQL, used by both the `quote` and `place_order` functions

## Rationale

One implementation, so channels can never disagree. Clients display server quotes. If the price changed between quote and submit, the order is **rejected with the new quote** (HTTP 409), never silently changed.

## Alternatives considered

Duplicate TS + SQL implementations (drift risk)

## Consequences / follow-up

Revisit if the rationale above stops holding. A superseding ADR must reference this one.
