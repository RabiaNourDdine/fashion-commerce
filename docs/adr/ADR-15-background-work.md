# ADR-15: Background work

- **Status:** Accepted (owner approved the Phase 0 architecture on 2026-12-18)
- **Source:** docs/PHASE_0_DISCOVERY_REPORT.md §3.2

## Decision

`pg_cron` for in-database jobs (reservation expiry, report refresh). **Outbox table** + worker for email/SMS/push.

## Rationale

Notifications are never lost, never sent for rolled-back orders

## Alternatives considered

Sending email inside the request (lost on failure)

## Consequences / follow-up

Revisit if the rationale above stops holding. A superseding ADR must reference this one.
