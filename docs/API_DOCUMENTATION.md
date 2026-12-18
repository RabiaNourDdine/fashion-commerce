# API Documentation

> **Status:** v1 foundation · **Finalized in:** Phase 2 onward · Detailed design: [PHASE_0_DISCOVERY_REPORT.md](PHASE_0_DISCOVERY_REPORT.md)

## Commerce API v1

Base path: `/api/v1` on the storefront deployment. JSON only. Contracts are zod schemas in `@fc/validation`; the typed client is `@fc/api-client` (used by web client code and Android).

### Conventions

- Errors: `{ "error": { "code": string, "message": string, "correlationId"?: string } }` with an appropriate HTTP status.
- Write requests require an `Idempotency-Key` header (UUID) — Phase 2.
- Authentication: the caller's Supabase session JWT (customer or anonymous guest) — Phase 2.
- No endpoint ever returns costs, supplier data or other customers' data.

### Endpoints

| Method | Path                     | Status            | Description                                                        |
| ------ | ------------------------ | ----------------- | ------------------------------------------------------------------ |
| GET    | `/api/v1/health`         | **Implemented**   | `{status:"ok", service, version, time}`; `Cache-Control: no-store` |
| POST   | `/api/v1/checkout/quote` | Planned (Phase 2) | Server-computed quote                                              |
| POST   | `/api/v1/orders`         | Planned (Phase 2) | Place order (idempotent)                                           |
| GET    | `/api/v1/orders/track`   | Planned (Phase 2) | Order number + phone                                               |

Catalog reads use versioned read contracts (`catalog_v1_*` views/RPC, ADR-12) — Phase 2.
