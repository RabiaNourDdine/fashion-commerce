# ADR-11: Localization

- **Status:** Accepted (owner approved the Phase 0 architecture on 2026-12-18)
- **Source:** docs/PHASE_0_DISCOVERY_REPORT.md §3.2

## Decision

Shared ICU message catalogs (`packages/i18n`); `next-intl` in the Next.js apps, `use-intl` in mobile; CSS **logical properties only**; `dir` set per locale; translation tables for catalog/content; locale-prefixed URLs (`/ar/...`, `/en/...`) with `hreflang`

## Rationale

Correct RTL structure, not just translated words; SEO per language

## Alternatives considered

Translating strings only (RTL breaks); JSONB per-field translations (harder to index/search)

## Consequences / follow-up

Revisit if the rationale above stops holding. A superseding ADR must reference this one.
