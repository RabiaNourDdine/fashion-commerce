# ADR-04: Where business truth lives

- **Status:** Accepted (owner approved the Phase 0 architecture on 2026-12-18)
- **Source:** docs/PHASE_0_DISCOVERY_REPORT.md §3.2

## Decision

**PostgreSQL**: constraints + RLS + a small set of **transactional command functions** for stock, orders, money

## Rationale

Atomicity (no overselling); the same enforcement for every channel, present and future; authorization at the database level as the directive requires; stock and status cannot be changed except through audited functions

## Alternatives considered

Business logic only in a TS server with a privileged DB connection: loses DB-level authorization, and needs care to run "as the user"

## Consequences / follow-up

Revisit if the rationale above stops holding. A superseding ADR must reference this one.
