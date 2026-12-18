# ADR-10: Rules as data

- **Status:** Accepted (owner approved the Phase 0 architecture on 2026-12-18)
- **Source:** docs/PHASE_0_DISCOVERY_REPORT.md §3.2

## Decision

Order status transitions, delivery rates, coupons, promotions, settings and permissions are **table-driven**

## Rationale

Admin can change rules without code changes; UI and database read the same rule source, so nothing is duplicated

## Alternatives considered

Hard-coded enums and switch statements in several apps

## Consequences / follow-up

Revisit if the rationale above stops holding. A superseding ADR must reference this one.
