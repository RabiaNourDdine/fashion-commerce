# ADR-14: Search

- **Status:** Accepted (owner approved the Phase 0 architecture on 2026-12-18)
- **Source:** docs/PHASE_0_DISCOVERY_REPORT.md §3.2

## Decision

PostgreSQL full-text + `pg_trgm`, with Arabic letter normalization (أ/إ/آ→ا, ة/ه, ى/ي)

## Rationale

No extra service at launch

## Alternatives considered

Meilisearch/Typesense/Algolia later if catalog size requires

## Consequences / follow-up

Revisit if the rationale above stops holding. A superseding ADR must reference this one.
