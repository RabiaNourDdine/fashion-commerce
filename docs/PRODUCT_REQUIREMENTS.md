# Product Requirements

> **Status:** Draft from the owner directive + Phase 0 analysis · **Finalized in:** Phases 2–5 (after owner decisions §8) · Detailed design: [PHASE_0_DISCOVERY_REPORT.md](PHASE_0_DISCOVERY_REPORT.md)

## Scope source

The owner's Master Project Directive (modules 1–12) is the requirement baseline. Implied requirements identified in Phase 0 (report §2.2) are part of scope unless the owner removes them:
translatable product content · phone confirmation of COD orders · COD remittance reconciliation · home vs stop-desk delivery · account deletion (Google Play) · size charts · exchanges · forced app update · legal compliance · transactional notifications · customer risk signals · optional French locale.

## Release mapping (pending owner confirmation, Q30 — approved with Phase 1 start)

| Module                                                    | R1                         | R2                              | R3                                  |
| --------------------------------------------------------- | -------------------------- | ------------------------------- | ----------------------------------- |
| Products & variants, translations, media                  | ✔                          | size charts                     |                                     |
| Inventory (single location, ledger, reservations, alerts) | ✔                          | purchase receiving              | multi-location                      |
| Orders (lifecycle, confirmation, history, basic returns)  | ✔                          | exchanges depth                 |                                     |
| Customers & accounts, tracking                            | ✔                          | segments                        |                                     |
| Cart & checkout (COD, guest)                              | ✔                          |                                 |                                     |
| Payments                                                  | COD                        |                                 | gateways (after merchant agreement) |
| Shipping (rates by wilaya/method, manual tracking)        | ✔                          | remittances                     | carrier APIs, international         |
| Marketing                                                 | coupons                    | automatic promotions, campaigns |                                     |
| Analytics                                                 | core KPIs, stock valuation | gross/net profit, cohorts       |                                     |
| Suppliers & procurement                                   | minimal profiles + costs   | purchase orders, performance    |                                     |
| Content management                                        | ✔                          |                                 |                                     |
| Staff & permissions, audit                                | ✔                          |                                 |                                     |
| Wishlists, reviews, push                                  |                            | ✔                               |                                     |

## Open owner decisions

Q1–Q31 in the report §8. Answers are recorded in [BUSINESS_RULES.md](BUSINESS_RULES.md) as they arrive.
