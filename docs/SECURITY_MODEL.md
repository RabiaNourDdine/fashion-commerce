# Security Model

> **Status:** Approved (Phase 0); Phase 1 controls implemented · **Finalized in:** Phases 2, 5, 8 · Detailed design: [PHASE_0_DISCOVERY_REPORT.md](PHASE_0_DISCOVERY_REPORT.md)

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
- Local Supabase auth config: TOTP MFA enroll/verify enabled, minimum password length 10 with letters+digits. Anonymous sign-ins stay **off** until Q8 is decided.
- `.gitignore` excludes every `.env*` except `.env.example`.

## Threat register

S-1 … S-17: report §6. Each threat lists its control and its test; Phase 2 implements S-2 … S-9 with pgTAP RLS suites per role.

## Note on repository visibility

The repository is **public**. Never commit secrets, customer data, supplier prices, or real production configuration. Business documents in `docs/` are visible to anyone.
