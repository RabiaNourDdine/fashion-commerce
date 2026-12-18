# ADR-13: Media

- **Status:** Accepted (owner approved the Phase 0 architecture on 2026-12-18)
- **Source:** docs/PHASE_0_DISCOVERY_REPORT.md §3.2

## Decision

Upload to Supabase Storage via the admin server; **generate fixed image renditions at upload** (e.g., 320/640/1080/1600 px WebP/AVIF), served from CDN

## Rationale

Same images for web and app; predictable cost (no per-request transformation billing); fast on Algerian mobile networks

## Alternatives considered

On-the-fly transformation (plan- or usage-billed)

## Consequences / follow-up

Revisit if the rationale above stops holding. A superseding ADR must reference this one.
