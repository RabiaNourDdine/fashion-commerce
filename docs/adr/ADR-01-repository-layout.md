# ADR-01: Repository layout

- **Status:** Accepted (owner approved the Phase 0 architecture on 2026-12-18)
- **Source:** docs/PHASE_0_DISCOVERY_REPORT.md §3.2

## Decision

**pnpm workspaces + Turborepo** monorepo

## Rationale

One version of each shared package; cached builds and tests; pnpm already installed

## Alternatives considered

Nx (heavier); separate repos (duplication, version drift)

## Consequences / follow-up

Revisit if the rationale above stops holding. A superseding ADR must reference this one.
