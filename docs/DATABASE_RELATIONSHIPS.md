# Database Relationships

> **Status:** Implemented (Phase 2) · Source: `supabase/migrations/`

- `products` 1—N `product_variants`; the **variant** is the unit of stock and sale. `products` N—N `categories` (`product_categories`) plus one `primary_category_id`; N—N `collections`.
- `product_options` chooses up to 3 `option_types` per product; each variant has one `option_value` per chosen type (`variant_option_values`, validated by trigger).
- `product_variants` 1—N `inventory_levels` (per `stock_locations`), 1—N `inventory_movements` (ledger), 1—N `stock_reservations`.
- `customers` 1—N `customer_addresses`, `orders`; optional 1—1 to `auth.users` (guests have none); 1—1 `customer_internal`.
- `orders` 1—N `order_items` (snapshots; product/variant FKs become null if ever removed), `order_adjustments`, `order_status_history`, `order_notes`, `stock_reservations` (1 per line), `payments`, `shipments` 1—N `delivery_tracking_events`; 0—1 `coupon_redemptions`.
- Addresses and pickup points reference `municipalities` with a composite key (municipality, wilaya), so a commune cannot be paired with the wrong wilaya.
- Shipping: `shipping_zones` N—N `regions` (each wilaya in at most one zone); `shipping_rates` per zone × method with validity windows.
- Private: `product_variants` 1—1 `variant_costs`, N—N `suppliers` via `supplier_products`; `order_items` 1—1 `order_item_costs`.
- RBAC: `staff_members` N—N `roles` (`staff_roles`), `roles` N—N `permissions` (`role_permissions`).
- Geography: `countries` 1—N `regions` 1—N `municipalities`.
