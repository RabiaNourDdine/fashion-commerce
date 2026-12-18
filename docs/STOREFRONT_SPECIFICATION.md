# Storefront Specification

> **Status:** Foundation shell implemented · **Finalized in:** Phase 4 · Detailed design: [PHASE_0_DISCOVERY_REPORT.md](PHASE_0_DISCOVERY_REPORT.md)

## Implemented (Phase 1)

- Locale-prefixed routes `/ar` (RTL) and `/en` (LTR), statically generated; `/` redirects to the default locale (Arabic, pending Q3); unknown locales return 404.
- `<html lang dir>` set per locale; `hreflang` alternates; language switch link.
- Shared placeholder screen from `@fc/storefront-ui` (same component as the Android app).
- `GET /api/v1/health` (Commerce API, `no-store`), contract-validated.
- Security headers; `noindex` until launch.

## Planned (Phase 4)

Home, navigation, Men/Women sections, categories, collections, listing with search/filters/sorting, product page (gallery, variant picker, size chart), cart, checkout (COD), account, order tracking (order number + phone), informational pages, SEO (metadata, sitemap, robots, structured data, canonical).
Every step with loading, validation, success and failure states; E2E in ar + en on phone and desktop viewports.
