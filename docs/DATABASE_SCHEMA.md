# Database Schema

> **Status:** Implemented for R1 core (Phase 2) · Source of truth: `supabase/migrations/` · Types: `packages/db-types` (`pnpm db:types`)

## Conventions

UUID keys; human order numbers from a sequence (`FC-YYYY-NNNNNN`); `bigint *_minor` + `currency` for money; `created_at/updated_at`; **row-level security on all 62 tables** (verified); append-only ledger and audit tables (update/delete raise an error); catalog entities are archived, not deleted; commercial secrets in the `private` schema, which the API does not expose and client roles cannot read.

## Migrations

| File                                                    | Contents                                                                                                                                                                                                                    |
| ------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `20261218150000_foundation_identity_rbac`               | Extensions, `private` schema, error helper, locales, profiles, staff, roles, 28 permissions, 8 system roles, audit log, permission helpers                                                                                  |
| `20261218150100_reference_data`                         | Currencies (DZD), countries, 58 wilayas, 1,541 communes, store settings (limits, flags), app versions                                                                                                                       |
| `20261218150200_catalog`                                | Brands, categories (+translations), products (+translations, search indexes), options, variants, media, collections; private suppliers and costs                                                                            |
| `20261218150300_inventory_customers_shipping_marketing` | Stock locations, inventory levels + ledger and staff stock commands; customers, addresses, carts; carriers, methods, zones, rates, pickup points; coupons                                                                   |
| `20261218150400_orders_pricing_checkout`                | Orders and lines (snapshots), adjustments, status transitions/history, notes, payments, refunds, shipments, tracking, reservations, coupon redemptions, outbox; pricing engine; checkout; transitions; expiry job; tracking |
| `20261218150500_catalog_read_contract_storage`          | `catalog_v1_*` read functions; `product-media` storage bucket and policies                                                                                                                                                  |

## Tables by area

- **Identity & RBAC:** `locales`, `profiles`, `staff_members`, `roles`, `permissions`, `role_permissions`, `staff_roles`, `audit_logs`.
- **Reference:** `currencies`, `countries`, `regions` (wilayas), `municipalities`, `store_settings`, `app_versions`.
- **Catalog:** `brands`, `categories`, `category_translations`, `products`, `product_translations`, `product_categories`, `option_types`, `option_values`, `product_options`, `product_variants`, `variant_option_values`, `product_media`, `collections`, `collection_translations`, `collection_products`.
- **Inventory:** `stock_locations`, `inventory_levels` (`available = on_hand − reserved`; quarantine and damaged kept apart), `inventory_movements` (ledger), `stock_reservations`.
- **Customers:** `customers`, `customer_internal` (staff notes, failed deliveries, risk), `customer_addresses`, `carts`, `cart_items`.
- **Shipping:** `carriers`, `shipping_methods` (home, stop desk), `shipping_zones`, `shipping_zone_regions`, `shipping_rates` (no overlapping active rates), `pickup_points`.
- **Marketing:** `coupons`, `coupon_targets`, `coupon_redemptions`.
- **Orders:** `orders`, `order_items`, `order_adjustments`, `order_status_transitions`, `order_status_history`, `order_notes`, `payments`, `refunds`, `shipments`, `delivery_tracking_events`.
- **Private:** `suppliers`, `supplier_products`, `variant_costs`, `order_item_costs`, `outbox_messages`.

Key constraints: `orders.total = subtotal − discount + shipping`; line math checked on every order line; stock counts never negative and reserved ≤ on hand; phone numbers must match `+213[567]XXXXXXXX`; one default address per customer; one zone per wilaya.

## Command functions (the only way to change orders and stock)

| Function                                                        | Caller                                    | Purpose                                                      |
| --------------------------------------------------------------- | ----------------------------------------- | ------------------------------------------------------------ |
| `checkout_quote(jsonb)`                                         | anyone                                    | Price a cart (no writes)                                     |
| `checkout_place_order(jsonb)`                                   | signed-in or anonymous session            | Place a COD order (locks stock, reserves, snapshots, outbox) |
| `order_transition(order, status, reason)`                       | staff by permission; customer self-cancel | Move an order through the transition table                   |
| `order_add_note(order, kind, body, outcome)`                    | staff (`orders.update_status`)            | Log confirmation calls and internal notes                    |
| `order_track(number, phone)`                                    | anyone                                    | Minimal tracking data, nothing personal                      |
| `inventory_receive / adjust / inspect_quarantine`               | staff by permission                       | Stock changes with a reason, through the ledger              |
| `catalog_v1_categories / products / product / shipping_options` | anyone                                    | Versioned catalog read contract                              |
| `private.expire_unconfirmed_orders()`                           | pg_cron every 10 minutes                  | Cancel unconfirmed orders after 48 h and release stock       |

## Order lifecycle

| From → To                                                | Permission                                            | Stock effect                          |
| -------------------------------------------------------- | ----------------------------------------------------- | ------------------------------------- |
| pending → confirmed                                      | orders.update_status                                  | —                                     |
| pending / confirmed / preparing → cancelled              | orders.cancel (customer may cancel own pending order) | release reservation                   |
| confirmed → preparing                                    | orders.update_status                                  | —                                     |
| preparing → shipped                                      | orders.update_status                                  | commit: on hand and reserved decrease |
| shipped → out_for_delivery / delivered / failed_delivery | orders.update_status                                  | —                                     |
| out_for_delivery → delivered / failed_delivery           | orders.update_status                                  | —                                     |
| failed_delivery → out_for_delivery                       | orders.update_status                                  | —                                     |
| failed_delivery / delivered → returned                   | orders.update_status                                  | goods go to quarantine for inspection |

Delivered sets the COD payment to paid. Failed delivery increments the customer's failed-delivery counter. Every transition writes history, an outbox event and an audit row.

## Local development

`pnpm db:start` → `pnpm db:reset` → `pnpm db:test` (pgTAP) → `pnpm db:lint` → `pnpm test:integration` → `pnpm db:types`. Production schema is never changed by hand.
