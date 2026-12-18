# ADR-08: Protecting private columns

- **Status:** Accepted (owner approved the Phase 0 architecture on 2026-12-18)
- **Source:** docs/PHASE_0_DISCOVERY_REPORT.md §3.2

## Decision

Costs, supplier terms and margins live in **separate tables in a non-exposed `private` schema**, read only through permission-checked functions or views

## Rationale

RLS filters **rows, not columns** — one `select *` on a mixed table would leak costs

## Alternatives considered

Column grants on mixed tables (easy to get wrong)

## Consequences / follow-up

Revisit if the rationale above stops holding. A superseding ADR must reference this one.
