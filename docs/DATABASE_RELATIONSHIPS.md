# Database Relationships

> **Status:** Proposal (Phase 0) · **Finalized in:** Phase 2 · Detailed design: [PHASE_0_DISCOVERY_REPORT.md](PHASE_0_DISCOVERY_REPORT.md)

The ER overview (Mermaid) is in the report §5.3. Key relationships:

- `products` 1—N `product_variants`; the **variant** is the unit of stock and sale.
- `product_variants` 1—N `inventory_levels` (per `stock_locations`), 1—N `inventory_movements` (ledger).
- `orders` 1—N `order_items` (snapshots; variant FK nullable after archive), 1—N `order_status_history`, `stock_reservations`, `payments`, `shipments`.
- `customers` 1—N `customer_addresses`, `orders`; optional 1—1 to `auth.users`.
- Private: `product_variants` 1—1 `variant_costs`, N—N `suppliers` via `supplier_products`; `order_items` 1—1 `order_item_costs`.
- RBAC: `staff_members` N—N `roles` (`staff_roles`), `roles` N—N `permissions` (`role_permissions`).
- Geography: `countries` 1—N `regions` (wilayas) 1—N `municipalities`; shipping zones group regions.

Inventory effects per order event: report §5.4.
