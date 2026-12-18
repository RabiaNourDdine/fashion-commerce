# Design System

> **Status:** Phase 3. Two visual directions are built and tested. **Waiting for the owner to choose one.** The brand name "Maison Placeholder" is temporary (Q1).

## Where to look

| What                               | Where                                                                    |
| ---------------------------------- | ------------------------------------------------------------------------ |
| Store sample page (both languages) | storefront `/ar/preview/casbah`, `/ar/preview/karakou`, `/en/preview/…`  |
| Style guide (all components)       | storefront `/ar/design/casbah`, `/en/design/karakou`, index at `/design` |
| Admin sample (orders screen)       | admin `/design/casbah`, `/design/karakou`                                |
| Android app                        | "Design preview" buttons under the placeholder screen                    |

Every sample page shows a banner saying products, prices and fees are examples.

## The two directions

Both use the same components and layout. Only the tokens and one signature element change.

### A. Casbah (light)

Algiers, "the white city": limewashed plaster, Mediterranean blue, arched doorways.

| Token  | Value     | Name        |
| ------ | --------- | ----------- |
| canvas | `#F4F5F1` | plaster     |
| ink    | `#17213D` | indigo ink  |
| accent | `#2341A0` | Bahdja blue |
| line   | `#D6D9D0` | limestone   |
| sale   | `#8B2E3A` | fig         |

- Success uses zellige green `#0E6A5C`.
- Type: Reem Kufi (Arabic) and Jost (Latin) for display, IBM Plex Sans Arabic and IBM Plex Sans for body.
- Corners are 2 px.
- Signature: the product image is framed as an arched doorway.

### B. Karakou (dark)

The Algerian karakou jacket: garnet velvet with gold fetla embroidery.

| Token  | Value     | Name         |
| ------ | --------- | ------------ |
| canvas | `#2A0F1A` | garnet night |
| raised | `#3D1829` | velvet       |
| ink    | `#F3E6E2` | silk rose    |
| accent | `#CBA552` | fetla gold   |
| line   | `#5B2F42` | seam         |

- Type: Amiri (Arabic) and Cormorant Garamond (Latin) for display, Readex Pro for body (Arabic and Latin).
- Corners are square.
- Signature: the product image has a gold double frame: one solid line and one dashed "stitch" line.

## Tokens

- Source files:
  - `packages/design-system/src/directions.css` holds the values (`--fc-*`) per direction.
  - `tokens.css` maps them into Tailwind v4 `@theme`.
- Colour tokens: `canvas`, `surface`, `raised`, `ink`, `ink-muted`, `line`, `line-strong`, `accent`, `accent-ink`, `accent-soft`, `success(-soft)`, `danger(-soft)`, `warning(-soft)`, `sale`, `focus`.
- Font tokens: `--font-display` and `--font-sans`.
- Radius tokens: `control` and `panel`.
- Type scale: ratio 1.25.
- Line height: 1.75 for Arabic text (`:lang(ar)`).
- Contrast: `contrast.test.ts` reads `directions.css` and checks 21 text/background pairs per direction against WCAG AA (4.5:1 for text, 3:1 for large text and borders). This gives 42 checks, all passing.

## Fonts and licences

All fonts are self-hosted through `@fontsource` packages, version 5.3.1, so no request goes to Google. Only the subsets needed are loaded (Arabic and Latin).

| Font                | Licence | Used by         |
| ------------------- | ------- | --------------- |
| Reem Kufi           | OFL 1.1 | Casbah display  |
| Jost                | OFL 1.1 | Casbah display  |
| IBM Plex Sans       | OFL 1.1 | Casbah body     |
| IBM Plex Sans Arab. | OFL 1.1 | Casbah body     |
| Amiri               | OFL 1.1 | Karakou display |
| Cormorant Garamond  | OFL 1.1 | Karakou display |
| Readex Pro          | OFL 1.1 | Karakou body    |

## Components

**`@fc/design-system`** (generic):

- `Button`: primary, secondary, ghost, danger; sizes; a loading state that keeps its label for screen readers.
- Form fields: `TextField`, `TextAreaField`, `SelectField`, `Checkbox`, `ChoiceGroup`. Each has a label, hint and error, wired with `aria-describedby` and `aria-invalid`.
- `Badge`, `Alert` (`role="alert"` or `role="status"`), `Skeleton`, `EmptyState`, `VisuallyHidden`.
- `Disclosure`, built on native `details`/`summary`.
- `DataTable`, with a caption, numeric columns aligned to the end, and the currency in the header.
- `Icon`: inline SVG; arrows and chevrons mirror in RTL.

**`@fc/storefront-ui`** (commerce, shared by web and Android):

- `Price`: uses `formatMoney`; supports a compare-at price.
- `ProductCard`.
- `SizePicker`: a radio group; sold-out sizes stay visible, are announced as sold out and cannot be chosen.
- `ColourPicker` and `QuantityStepper`.
- `SiteHeader` and `SiteFooter`.
- `CheckoutSteps`, `OrderSummary`, `TrackingTimeline`.
- `GarmentArt`: placeholder drawings until real photos exist.

## Rules

- Components use tokens, never raw colours or fonts, so a rebrand is a token change.
- Layout uses logical utilities only (`ms-`, `me-`, `ps-`, `pe-`, `start-`, `end-`, `text-start`), so RTL works by structure. Phone numbers and order numbers are shown `dir="ltr"`.
- Prices go through `formatMoney`: Latin digits in `ar-DZ`, whole dinars. The display style ("DZD 8,900" or "8 900 DA") is an owner question.
- Keyboard focus is always visible (`:focus-visible` outline in the `focus` token).
- Motion is turned off under `prefers-reduced-motion`.
- Touch targets are at least 44 px.
- No all-caps labels and no decorative numbering.
- Decorative images are `aria-hidden`. Named images have `role="img"` and a label.

## Accessibility checks (executed)

`tests/e2e/design-system.spec.ts` runs axe-core with WCAG 2.0/2.1 A and AA rules. It covers both directions, Arabic and English, desktop and phone, on:

- the store sample;
- the style guide;
- the admin sample.

It also checks the following behaviour:

- `dir` is set correctly.
- The display font loaded.
- The size picker works with the keyboard, and a missing size is reported.
- Phone-number validation works.
- Each direction's signature frame is applied.
- The Android bundle opens the preview.

Results are in [QA_TEST_PLAN.md](QA_TEST_PLAN.md).

## After the owner chooses

1. Delete the other direction's block and its frame rules from `directions.css`.
2. Remove the other direction's font packages from `packages/design-system/package.json` and `fonts.css`.
3. Remove its entry from `DIRECTIONS` and update the contrast and e2e tests.
4. Keep the preview routes as the living style guide, or remove them before launch (Phase 8).
