# ADR-09: Money

- **Status:** Accepted (owner approved the Phase 0 architecture on 2026-12-18)
- **Source:** docs/PHASE_0_DISCOVERY_REPORT.md §3.2

## Decision

**`bigint` minor units + ISO currency code** on every monetary row; display rounded to whole DZD

## Rationale

Exact arithmetic; ready for multi-currency

## Alternatives considered

`numeric(12,2)` (fine, but needs care in JS); floats (never)

## Consequences / follow-up

Revisit if the rationale above stops holding. A superseding ADR must reference this one.
