# API Documentation

> **Status:** Commerce API v1 checkout endpoints implemented (Phase 2) · Contracts: `@fc/validation` · Client: `@fc/api-client`

## Commerce API v1

Base path: `/api/v1` on the storefront deployment. JSON only; responses carry `Cache-Control: no-store`.

### Conventions

- **Authentication:** `Authorization: Bearer <Supabase access token>` of the customer or an anonymous guest session. Clients obtain it with Supabase Auth (anonymous sign-in for guests).
- **Errors:** `{ "error": { "code", "message", "correlationId", "details"? } }`, header `X-Correlation-Id`.
- **Idempotency:** `POST /orders` requires `Idempotency-Key: <uuid>`. Generate one per checkout attempt and reuse it for every retry: the same order comes back with `200` and `Idempotent-Replayed: true`. The same key with a different body → `422 idempotency_conflict`.
- **Money:** integers in minor units (`*_minor`), currency `DZD`. 100 minor units = 1 DZD.
- No endpoint returns costs, supplier data, stock counts or other customers' data.

### Endpoints

| Method | Path                     | Auth     | Description                                                                 |
| ------ | ------------------------ | -------- | --------------------------------------------------------------------------- |
| GET    | `/api/v1/health`         | none     | `{status:"ok", service, version, time}`                                     |
| POST   | `/api/v1/checkout/quote` | optional | Server-computed prices, discount, delivery fee and total; 60/min per client |
| POST   | `/api/v1/orders`         | required | Place a cash-on-delivery order; 10/min per client                           |
| GET    | `/api/v1/orders/track`   | none     | `?order_number=FC-2026-000001&phone=0551234567`; 10/min per client          |

**Quote request**

```json
{
  "locale": "ar",
  "items": [{ "variant_id": "uuid", "quantity": 2 }],
  "address": { "region_id": 16 },
  "shipping_method": "home",
  "coupon_code": "TEN"
}
```

The response has `lines`, `subtotal_minor`, `discount_minor`, `shipping_minor`, `total_minor`, `coupon` (`applied` or `rejected` with a reason), `shipping`, and `errors` / `warnings` (for example `insufficient_stock`, `quantity_limit`, `shipping_unavailable`, `low_stock`). Problems in the cart are reported in `errors` with HTTP 200.

**Order request** — the quote fields plus:

```json
{
  "channel": "web",
  "contact": { "full_name": "…", "phone": "0551234567" },
  "address": { "region_id": 16, "municipality_id": 1601, "address_line": "…", "landmark": "…" },
  "pickup_point_id": "uuid (stop desk only)",
  "customer_note": "…",
  "expected_total_minor": 950000
}
```

`expected_total_minor` is the total from the last quote. Response `201`: `{ order_id, order_number, status, total_minor, currency, placed_at, replayed }`.

**Error codes**

| HTTP | Codes                                                                                                                                            |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| 400  | `invalid_request` (with `details.fields`), `invalid_json`, `payload_too_large`, `invalid_phone`, `invalid_address`, `invalid_name`, `empty_cart` |
| 401  | `auth_required`, `account_required`                                                                                                              |
| 403  | `forbidden`, `customer_blocked`                                                                                                                  |
| 404  | `not_found` (tracking: unknown or malformed pair, same answer)                                                                                   |
| 409  | `price_changed` (ask for a new quote), `insufficient_stock`, `unavailable_product`                                                               |
| 422  | `idempotency_conflict`, `coupon_rejected`, `shipping_unavailable`, `pickup_point_required`, `quantity_limit`, `order_quantity_limit`             |
| 429  | `rate_limited` (header `Retry-After`), including the 3-orders-per-phone-per-day rule                                                             |
| 502  | `upstream_error` — unexpected database error (details are logged, not returned)                                                                  |
| 503  | `not_configured` — backend variables missing                                                                                                     |

## Catalog read contract (`catalog_v1_*`)

Called directly through Supabase (PostgREST RPC) with the public anon key, by web and Android:

| Function                                                                                       | Returns                                                                                                                   |
| ---------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `catalog_v1_categories(p_locale)`                                                              | Flat list `{id, parent_id, slug, position, name}`                                                                         |
| `catalog_v1_products(p_locale, p_category_slug, p_gender, p_query, p_sort, p_limit, p_offset)` | `{items, total, limit, offset, locale}`; sort `newest`, `price_asc`, `price_desc`, `relevance`; max 60 per page           |
| `catalog_v1_product(p_slug, p_locale)`                                                         | Detail with options, variants (`stock_state`: `in_stock`, `low_stock`, `out_of_stock`) and media; `null` if not published |
| `catalog_v1_shipping_options(p_region_id, p_locale)`                                           | Delivery methods, fees, delays and pickup points for a wilaya                                                             |

Unknown locales fall back to Arabic. A breaking change ships as `catalog_v2_*`, keeping v1 for older app versions.
