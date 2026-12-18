# Current Status

_Last updated: 2026-12-18_

## Current phase

**Phase 3 — Design system: complete, waiting for the owner to choose a visual direction (Casbah or Karakou).** Next: Phase 4 (storefront and Android customer screens) after the choice.

## Completed

- Phase 0 discovery and architecture — approved.
- Phase 1 foundation — approved.
- Phase 2 database and backend — approved.
- Phase 3 design system: two directions, components, sample pages for store, admin and Android (see [DESIGN_SYSTEM](DESIGN_SYSTEM.md), [QA report](QA_TEST_PLAN.md)).

## Working now (verified locally on 2026-12-18)

- Full database schema for R1 core with row-level security on every table and MFA-gated staff permissions.
- Pricing, coupons, delivery fees, order placement (guest or signed in), retries without duplicates, stock reservation without overselling (tested with 12 concurrent buyers), status changes with stock effects, auto-expiry, tracking.
- Catalog read functions for web and Android.
- Commerce API endpoints: quote, place order, track.
- Design tokens for two directions, self-hosted fonts, component library, sample pages (examples only, not real products).
- All gates green: unit 95, pgTAP 82 (Phase 2), integration 4 (Phase 2), E2E 46 with axe accessibility checks, lint, typecheck, builds, bundle credential scan.

## Incomplete / not started

- No real customer or admin screens yet: catalog pages, cart, checkout, account (Phase 4); admin dashboard (Phase 5). The sample pages use example data and are not connected to the API.
- Returns and refunds flow (tables exist; flow in Phase 5, after Q13).
- Automatic promotions (only coupons today).
- Notification sending: events are written to the outbox; no SMS/email provider is connected (needs an owner choice).
- Staff invitation flow and owner bootstrap (`private.bootstrap_owner` exists; admin screens in Phase 5).
- Staging/production Supabase projects and Vercel (Phase 8). Everything so far runs on the local stack only.
- Android icons, branding, release signing (Phase 6).

## Known issues / limitations

- **Wilayas:** the data has the 58 wilayas. Algeria moved to 69 wilayas in 2026 (Official Journal no. 25, 5 April 2026, transition until 31 Dec 2026). The official list of new wilayas and their communes is needed from the owner or an official source; the 58-wilaya data is marked TO BE VERIFIED.
- API rate limiting is per server instance (in memory); a shared store is needed before high traffic.
- ESLint 9 (maintenance) and TypeScript 6.0.3 pins remain (see Phase 1 notes).
- Android application ID and app name are temporary placeholders.
- The repository is **public**: keep secrets, customer data and supplier pricing out of it.

## Decisions required from the owner

- **Q13 returns:** return window (days), who pays return shipping, exchanges allowed? (Needed before Phase 5.)
- **Q14 VAT:** are prices tax-inclusive and is the business VAT-registered? Ask the accountant. (Needed before launch.)
- **Q7 sizes:** confirm the size list for men's/women's clothing and shoes.
- **69 wilayas:** provide the official list, or approve launching with the 58 until the official data is available.
- **Visual direction:** Casbah or Karakou (Phase 3 gate).
- **Q1 brand:** final name and logo. **Q2:** French needed? **Q3:** Arabic as default with `/ar` and `/en` URLs? **Q31:** brands or shops you like visually.
- **Price display:** "DZD 8,900" or "8 900 DA".
- Delivery: which carriers, zones and fees (needed in Phase 4 to show real delivery prices).
- Whether the repository should stay public.

## Next recommended action

Owner chooses the visual direction and answers Q1–Q3 → Phase 4 (storefront and Android customer screens).
