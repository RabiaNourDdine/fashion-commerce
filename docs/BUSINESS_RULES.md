# Business Rules

> **Status:** Core rules decided and implemented (Phase 2) · Detailed design: [PHASE_0_DISCOVERY_REPORT.md](PHASE_0_DISCOVERY_REPORT.md)

On 2026-12-18 the owner accepted the Phase 0 recommendations for Q4–Q6, Q8–Q12, Q15, Q16, Q22 and Q24. On the same day the owner chose the **Casbah** visual direction (Phase 3 gate; see [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md)). Numeric limits live in `public.store_settings` and can be changed without a code release.

| Area             | Rule                                                                                                                        | State                                                                |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| Money            | Integer minor units + ISO currency; storefront displays whole DZD                                                           | **Implemented** (ADR-09)                                             |
| Pricing          | Line price → subtotal → at most one coupon per order → delivery fee → total. Computed only by `private.compute_quote` (SQL) | **Implemented** (Q15). Automatic promotions: tables in a later phase |
| Coupons on sale  | Coupons skip sale items (compare-at price above price) unless the coupon allows them                                        | **Implemented** (Q15)                                                |
| Rounding         | Whole dinars, half-up; a coupon discount is spread over eligible lines in whole dinars (largest remainder)                  | **Implemented** (Q16)                                                |
| VAT              | `pricing.prices_include_tax = true` is a placeholder; no tax lines are computed                                             | **OPEN (Q14)** — needs the accountant                                |
| Checkout         | Guest checkout (anonymous session) with name + phone + address; signed-in customers too                                     | **Implemented** (Q8)                                                 |
| Price change     | If the server total differs from the total the customer saw, the order is refused (`409 price_changed`), never charged      | **Implemented** (ADR-05)                                             |
| Duplicate orders | One order per idempotency key; a retry returns the same order                                                               | **Implemented** (tested with 8 parallel retries)                     |
| Limits           | 10 per line, 20 per order, 3 orders per phone per 24 h (cancelled orders count)                                             | **Implemented** (Q11), configurable                                  |
| Confirmation     | `pending` = awaiting the phone call; call outcomes are logged as order notes                                                | **Implemented** (Q9)                                                 |
| Reservation      | Stock reserved at placement; released on cancel; unconfirmed orders auto-cancel after 48 h (checked every 10 min, pg_cron)  | **Implemented** (Q10)                                                |
| Self-cancel      | Customer may cancel their own order while `pending`                                                                         | **Implemented** (Q12)                                                |
| Status flow      | Only transitions listed in `order_status_transitions`, each with its permission and stock effect                            | **Implemented**                                                      |
| Stock            | Never negative; every change writes a ledger row; shipping commits the sale; returns go to quarantine for inspection        | **Implemented** (directive)                                          |
| Costing          | Weighted average cost, updated at each receipt; cost copied to each order line at sale time (private)                       | **Implemented** (Q6)                                                 |
| Ownership        | own_brand + sourced_owned at launch; consignment/dropship modelled for later                                                | **Implemented** in the schema (Q4)                                   |
| Payment          | Cash on delivery only; marked paid at `delivered`                                                                           | **Implemented** (Q24)                                                |
| Revenue          | Recognized at `delivered`; reconciliation with courier remittances in R2                                                    | Decided (Q24); reports in Phase 5                                    |
| Login            | Email + password at launch; phone OTP later                                                                                 | Decided (Q22); screens in Phase 3                                    |
| Locations        | One stock location (`main`)                                                                                                 | **Implemented** (Q5)                                                 |
| Returns          | Window, who pays return shipping, exchanges                                                                                 | **OPEN (Q13)** — tables exist, flow in Phase 5                       |
| Sizes            | A starter size dictionary is seeded (XS–XXL, one size, EU 35–46) and is editable                                            | **OPEN (Q7)** — confirm the real size list                           |
| Phone            | Algerian mobiles normalized to E.164 `+213[5-7]XXXXXXXX`                                                                    | **Implemented** (`@fc/validation` and a DB domain)                   |
| Geography        | 58 wilayas / 1,541 communes seeded from a public dataset (marked TO BE VERIFIED)                                            | **Needs owner input**: Algeria now has 69 wilayas (2026 law)         |

Order lifecycle and inventory effects: [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md#order-lifecycle).
