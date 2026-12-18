# ADR-02: Storefront vs. admin

- **Status:** Accepted (owner approved the Phase 0 architecture on 2026-12-18)
- **Source:** docs/PHASE_0_DISCOVERY_REPORT.md §3.2

## Decision

**Two separate Next.js apps**, separate deployments and domains

## Rationale

Admin code never ships in customer bundles; separate cookies and session scope; can sit behind extra protection (IP allowlist, deployment protection); independent releases

## Alternatives considered

One app with an `/admin` route group (smaller attack-surface separation, shared bundle risk)

## Consequences / follow-up

Revisit if the rationale above stops holding. A superseding ADR must reference this one.
