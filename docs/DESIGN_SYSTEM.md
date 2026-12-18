# Design System

> **Status:** Token foundation only — visual direction NOT yet proposed · **Finalized in:** Phase 3 (owner approval required) · Detailed design: [PHASE_0_DISCOVERY_REPORT.md](PHASE_0_DISCOVERY_REPORT.md)

## Implemented

- `packages/design-system/src/tokens.css`: Tailwind v4 `@theme` tokens (canvas, surface, ink, ink-muted, line, accent, danger, success; display/sans font stacks; control radius). **Temporary values.**
- `packages/design-system/src/brand.ts`: single source of the brand name (flagged `isPlaceholder: true`).

## Rules

- Components use tokens, never raw colours/fonts → rebrand = token change.
- Layout uses logical utilities only (`ms-`, `me-`, `ps-`, `pe-`, `start-`, `end-`, `text-start`) so RTL works structurally.
- Prices are displayed with `formatMoney` (Latin digits in `ar-DZ`, whole dinars).

## Phase 3 deliverables

Two visual directions (editorial, minimal, premium) as mock pages in ar + en; Arabic + Latin type pairing (self-hosted, licence-checked); spacing/typography scales; components (buttons, fields, selects, dialogs, tables, navigation, product card, gallery); accessibility checks; RTL screenshot tests. **Owner approves the direction before screens are built.**
