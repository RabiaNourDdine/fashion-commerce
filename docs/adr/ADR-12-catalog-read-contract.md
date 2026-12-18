# ADR-12: Catalog read contract

- **Status:** Accepted (owner approved the Phase 0 architecture on 2026-12-18)
- **Source:** docs/PHASE_0_DISCOVERY_REPORT.md §3.2

## Decision

Customer channels read through **versioned views/RPCs** (e.g., `catalog_v1_*`) exposing only published, public fields

## Rationale

Old app versions keep working when tables change; cost fields can never appear

## Alternatives considered

Clients querying raw tables

## Consequences / follow-up

Revisit if the rationale above stops holding. A superseding ADR must reference this one.
