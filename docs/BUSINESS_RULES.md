# Business Rules

> **Status:** Proposals awaiting owner decisions · **Finalized in:** Phase 2 (core rules) · Detailed design: [PHASE_0_DISCOVERY_REPORT.md](PHASE_0_DISCOVERY_REPORT.md)

Rules marked **PROPOSED** are recommendations from Phase 0 and are **not** implemented until the owner decides. Decision IDs refer to the report §8.

| Area             | Rule                                                                                                                      | State                              |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------- | ---------------------------------- |
| Money            | Integer minor units + ISO currency; storefront displays whole DZD                                                         | **Decided (technical, ADR-09)**    |
| Pricing          | Order of operations: line price → ≤1 automatic promotion per line → subtotal → ≤1 coupon per order → delivery fee → total | PROPOSED (Q15)                     |
| Rounding         | Whole dinars, half-up, per line                                                                                           | PROPOSED (Q16)                     |
| VAT              | Prices tax-inclusive? VAT registration?                                                                                   | OPEN (Q14)                         |
| Checkout         | Guest checkout with name + phone + address                                                                                | PROPOSED (Q8)                      |
| Price change     | If the server total differs from the quoted total, reject with the new quote (never silently change)                      | **Decided (technical, ADR-05)**    |
| Duplicate orders | One order per idempotency key                                                                                             | **Decided (technical)**            |
| Confirmation     | `pending` = awaiting phone confirmation; call attempts logged                                                             | PROPOSED (Q9)                      |
| Reservation      | Stock reserved at order placement; released on cancel; auto-cancel unconfirmed after 48 h                                 | PROPOSED (Q10)                     |
| Self-cancel      | Customer may cancel until `confirmed`                                                                                     | PROPOSED (Q12)                     |
| Stock            | Never negative; every change writes a ledger row                                                                          | **Decided (directive)**            |
| Costing          | Weighted average cost                                                                                                     | PROPOSED (Q6)                      |
| Ownership        | own_brand + sourced_owned at launch; consignment/dropship modelled for later                                              | PROPOSED (Q4)                      |
| Returns          | Window, return-shipping payer, exchanges                                                                                  | OPEN (Q13)                         |
| Revenue          | Recognized at `delivered`; reconciled at COD remittance (R2)                                                              | PROPOSED (Q24)                     |
| Phone            | Algerian mobiles normalized to E.164 `+213[5-7]XXXXXXXX`                                                                  | **Implemented** (`@fc/validation`) |

Order lifecycle and inventory effects: report §5.4.
