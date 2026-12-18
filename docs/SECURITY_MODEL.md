# Security Model

> **Status:** Approved (Phase 0); Phase 1 and Phase 2 controls implemented · **Finalized in:** Phases 2, 5, 8 · Detailed design: [PHASE_0_DISCOVERY_REPORT.md](PHASE_0_DISCOVERY_REPORT.md)

## Principles

Defence in depth (UI guard → server check → database policy/function), least privilege, secrets only on servers, everything sensitive audited.

## Credentials

| Credential                               | Where it may exist                                   | Never                                                       |
| ---------------------------------------- | ---------------------------------------------------- | ----------------------------------------------------------- |
| Supabase anon/publishable key            | Browser, APK (public by design; RLS protects data)   | —                                                           |
| Supabase service-role / `sb_secret_` key | Admin server (staff invitations), background workers | Browser bundles, APK, `NEXT_PUBLIC_*`, `VITE_*`, git        |
| Android release keystore                 | Owner's secure storage + CI secret                   | Git (ignored: `*.jks`, `*.keystore`, `keystore.properties`) |

## Controls implemented in Phase 1

- `scripts/check-bundles-for-secrets.mjs` — fails CI if a service-role JWT (decoded), an `sb_secret_` key or the service-role variable name appears in storefront/admin static bundles, the mobile bundle or the Android assets. Verified by planting a fake key (it failed as expected).
- `@fc/server` imports `server-only`; ESLint forbids importing it from client packages.
- Server env parsing reports **names**, never values, of invalid variables (unit-tested).
- Storefront headers: `nosniff`, `strict-origin-when-cross-origin`, `SAMEORIGIN`, restrictive `Permissions-Policy`, no `X-Powered-By`; placeholder site is `noindex`.
- Admin headers: `X-Frame-Options: DENY`, `X-Robots-Tag: noindex`, `Cache-Control: private, no-store`, `Referrer-Policy: no-referrer`; `robots.txt` disallows all. (E2E-tested.)
- Android: no `server.url`, `allowMixedContent: false`, WebView debugging disabled, CSP in `index.html`, only `INTERNET` permission (verified with apkanalyzer).
- Local Supabase auth config: TOTP MFA enroll/verify enabled, minimum password length 10 with letters+digits. Anonymous sign-ins are **on** for guest checkout (Q8, decided 2026-12-18).
- `.gitignore` excludes every `.env*` except `.env.example`.

## Controls implemented in Phase 2 (database and API)

- **Deny by default:** default privileges revoked from `anon`, `authenticated` and `public`; every table has row-level security (62/62, checked). Anonymous visitors can call exactly six functions: the four `catalog_v1_*` reads, `checkout_quote` and `order_track`. They cannot read any table except public reference data (currencies, countries, wilayas, communes, settings, shipping options).
- **Staff need MFA:** a staff permission only counts when the session is `aal2` (second factor verified). A staff member signed in with a password alone is treated as a customer (pgTAP-tested).
- **Least privilege:** 28 permissions, 8 system roles; system roles cannot be edited; only an owner can grant the owner role; nobody can grant a permission they do not hold (triggers).
- **Commands, not table writes:** orders and stock change only through `security definer` functions with a fixed `search_path`; each checks permission, validates input, locks rows in a fixed order and writes the ledger, history and audit log.
- **Server-side prices:** the client never sends a price. The pricing engine runs in SQL; an order whose total differs from what the customer saw is refused.
- **Private commercial data:** costs, suppliers and the outbox live in the `private` schema with no grants to client roles, even staff (pgTAP-tested). The catalog contract returns stock _states_, never counts (tested).
- **Customer data isolation:** customers see only orders where `user_id = auth.uid()`; a second customer and a second guest see nothing (pgTAP and PostgREST integration tests). A phone number that matches an existing customer is **not** linked to a new account automatically, since phones are not verified.
- **Tracking:** order number + phone returns status, dates, total and tracking numbers only; a wrong or malformed pair answers the same 404; limited to 10 requests per minute per client address.
- **Commerce API:** forwards the caller's JWT with the public anon key, so the database enforces everything; the service-role key is not used by the storefront. Only our own error codes (SQLSTATE P0001) reach the client; any other database error becomes a generic `502` with a correlation id. Bodies above 32 KB are refused.
- **Rate limiting:** in-memory and per server instance (first line of defence). The database limits (3 orders per phone per day, quantity caps) are authoritative. A shared store (e.g. Redis) is needed before high traffic — Phase 8.
- **Storage:** `product-media` bucket is public-read; only staff with `catalog.edit` can upload, `catalog.delete` to delete; 10 MB and image types only.

## Threat register

S-1 … S-17: report §6. Each threat lists its control and its test. Phase 2 covers S-2 … S-9 with the pgTAP suites in `supabase/tests/` and the integration tests in `tests/integration/`.

## Note on repository visibility

The repository is **public**. Never commit secrets, customer data, supplier prices, or real production configuration. Business documents in `docs/` are visible to anyone.
