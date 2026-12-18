# ADR-07: Identity

- **Status:** Accepted (owner approved the Phase 0 architecture on 2026-12-18)
- **Source:** docs/PHASE_0_DISCOVERY_REPORT.md §3.2

## Decision

**Supabase Auth for everyone.** Guests get an **anonymous session**, which can later become a full account. Staff are separate users listed in `staff_members`, and **TOTP MFA is required** (RLS checks the session's assurance level).

## Rationale

Uniform RLS for web and app; a guest cart survives across visits and can follow the user to the app after sign-in; no separate admin identity system

## Alternatives considered

Custom guest tokens (more code, weaker policies)

## Consequences / follow-up

Revisit if the rationale above stops holding. A superseding ADR must reference this one.
