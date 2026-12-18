# FASHION-COMMERCE — Phase 0 Discovery & Architecture Report

|            |                                                                                                                              |
| ---------- | ---------------------------------------------------------------------------------------------------------------------------- |
| **Date**   | 2026-12-18                                                                                                                   |
| **Phase**  | 0 — Discovery and Architecture                                                                                               |
| **Status** | **Awaiting owner approval.** No application code written, no dependencies installed, no migrations run, no services created. |
| **Author** | Engineering (acting as architecture, backend, frontend, mobile, security, QA and DevOps leads)                               |

---

## 0. Executive summary

**Where we start.** The project folder is empty and is not a Git repository. The container has Node 22, pnpm, Java 21, Gradle, PostgreSQL 16 binaries and Playwright with Chromium. It has **no Android SDK** and **no running Docker daemon**. Access to `dl.google.com`, `supabase.com` and `api.supabase.com` was blocked and has now been allowed; `vercel.com` stays blocked (not needed yet). Your Supabase account is connected and holds **one paused project** (eu-west-1, Postgres 17).

**What I recommend building.**

1. **One pnpm + Turborepo monorepo** with three apps — `storefront` (Next.js), `admin` (Next.js, a separate deployment on its own domain), `mobile` (Capacitor Android) — sharing domain, validation, UI and API-client packages.
2. **The Android app is a real bundled app.** It runs a React single-page app packaged inside Capacitor. It does not load the website from a URL, and it is not a Next.js static export. Customer screens are shared with the website through a `storefront-ui` package, so they are not built twice.
3. **PostgreSQL (Supabase) is the single source of business truth.** Stock, order status and money are changed only by transactional database functions that check permissions, write the inventory ledger and the audit log, and enforce invariants in the same transaction. **Prices, discounts, delivery fees and totals are computed in one place** (the database pricing function). Web, Android and admin display server quotes; they never compute totals themselves.
4. **Customer write operations go through a versioned HTTP Commerce API (`/api/v1`).** This layer adds rate limiting, bot protection and idempotency in front of the database. Catalog reads use a versioned read contract, so installed Android versions keep working when internal tables change.
5. **One identity system with two strictly separated populations.** Customers include guests, who get an anonymous session. Staff need mandatory two-factor login, permission-based roles, database-enforced authorization and an append-only audit log. The service-role key never leaves server-side code.
6. **Algeria-first, not Algeria-only.** Arabic (RTL) and English (LTR) from day one, with French strongly suggested. DZD is stored as integer minor units. Wilayas, communes, carriers and delivery rates are all data, not code.

**What I need from you.** Section 8 lists 31 business decisions. Three still block Phase 1 (§8.0); the fourth, network access, is already approved. About fifteen more (§8.1) must be settled before the database is built in Phase 2.

---

## 1. Discovery findings

### 1.1 Project directory

| Check             | Result                                                                          |
| ----------------- | ------------------------------------------------------------------------------- |
| Working directory | `/home/user`                                                                    |
| Contents          | **Empty** (no files, no hidden files)                                           |
| Git               | **Not a Git repository**                                                        |
| Action taken      | None. Only this report was written. Nothing was initialized, per the directive. |

> ⚠️ **This container is temporary.** Anything not pushed to a Git remote is lost when the session ends. A GitHub repository is a Phase 1 prerequisite (decision Q29).

### 1.2 Installed toolchain (verified by running each tool)

| Tool                           | Version                                                             | Relevance / note                                                                                                               |
| ------------------------------ | ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| OS                             | Ubuntu 24.04.5 LTS, x86_64, 4 vCPU, 15 GiB RAM, ~60 GB free         | Sufficient                                                                                                                     |
| Node.js                        | **22.23.5**                                                         | Next.js 16 OK (needs ≥ 20.9). **Too old for Capacitor 9 (needs ≥ 24).**                                                        |
| npm / pnpm / yarn / bun        | 10.9.9 / **10.28.0** / 1.22.22 / 1.4.4                              | pnpm is the recommended package manager                                                                                        |
| TypeScript (global)            | 6.0.2                                                               | Project will pin its own version                                                                                               |
| ESLint / Prettier (global)     | 10.1.0 / 3.8.1                                                      | Project will pin its own                                                                                                       |
| Playwright (global) + Chromium | 1.63.0, chromium-1243                                               | E2E possible. If the project pins a different Playwright version, use the pre-installed browser path.                          |
| Java (OpenJDK) / javac         | **21.0.13**                                                         | Suitable for modern Android Gradle builds                                                                                      |
| Gradle                         | 8.14.3 (Kotlin 2.0.21)                                              | The Android project will use its own Gradle wrapper                                                                            |
| Android SDK / adb / sdkmanager | **Not installed**                                                   | Required to build an APK/AAB                                                                                                   |
| Docker CLI / dockerd binary    | 29.9.3 / present                                                    | **Daemon not running.** The local Supabase stack (`supabase start`) needs it. Starting it is untested.                         |
| PostgreSQL                     | **16.15** client + server binaries (`initdb`, `pg_ctl`, `postgres`) | A throwaway local Postgres is possible for SQL tests. Supabase runs **Postgres 17**, so final tests must also run on Supabase. |
| Supabase CLI / Vercel CLI      | Not installed                                                       | Phase 1–2 decision (dev dependency via npm)                                                                                    |
| git / gh                       | 2.43.0 / 2.89.0                                                     | Available                                                                                                                      |
| Python                         | 3.13.18                                                             | Scripts only (e.g., reference-data conversion)                                                                                 |

### 1.3 Network reachability from this container

| Host                                                         | Reachable                                       | Needed for                                                                              |
| ------------------------------------------------------------ | ----------------------------------------------- | --------------------------------------------------------------------------------------- |
| registry.npmjs.org, nodejs.org, maven.google.com, github.com | ✅                                              | Packages, Node 24 download, Android Gradle dependencies, source control                 |
| **dl.google.com**                                            | ✅ allowed by owner on 2026-12-18 (was blocked) | **Android SDK command-line tools and platforms**                                        |
| **supabase.com / api.supabase.com**                          | ✅ allowed by owner on 2026-12-18 (was blocked) | Supabase CLI login/link to hosted projects (the Supabase connector works independently) |
| **vercel.com**                                               | ❌ blocked                                      | Vercel CLI deployments (deployment via GitHub integration does not need it)             |
| play.google.com                                              | ❌ blocked                                      | Not needed from the container — Play Console is used by the owner in a browser          |

### 1.4 Connected accounts found (read-only inspection)

| Service                                                    | Finding                                                                                                                                    | Implication                                                                                                                                                                                  |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Supabase** (via connector)                               | 1 organization. 1 project created 2026-08-12, region **eu-west-1 (Ireland)**, Postgres **17**, status **INACTIVE (paused)**. Not modified. | Decide whether to reuse it or create dedicated **staging** and **production** projects (Q25). Paused status is typical of free-plan inactivity; production needs a plan that does not pause. |
| GitHub                                                     | `gh` CLI present; no repository for this project                                                                                           | Repository needed (Q29)                                                                                                                                                                      |
| Vercel, Google Play, domain registrar, email/SMS providers | Not found / not connected                                                                                                                  | Listed in §9                                                                                                                                                                                 |

### 1.5 Current published versions (for reference — pinned in Phase 1 after compatibility checks)

| Package                               | Latest                              | Note                                                                                                    |
| ------------------------------------- | ----------------------------------- | ------------------------------------------------------------------------------------------------------- |
| next                                  | 16.5.3                              | Node ≥ 20.9; peer React 18/19                                                                           |
| react / react-dom                     | 19.3.1                              |                                                                                                         |
| tailwindcss                           | 4.3.5                               | Native logical properties (`ms-`, `pe-`, `start-`) help RTL                                             |
| typescript                            | 7.1.2                               | **New major (native compiler).** Pin the version Next.js officially supports; evaluate TS 7 separately. |
| @supabase/supabase-js / @supabase/ssr | 2.120.1 / 0.12.7                    |                                                                                                         |
| supabase (CLI via npm)                | 3.7.0                               |                                                                                                         |
| @capacitor/core, cli, android         | 9.2.0                               | **CLI 9 requires Node ≥ 24** (CLI 8 needs ≥ 22, CLI 7 ≥ 20)                                             |
| vitest                                | 5.1.2                               |                                                                                                         |
| @playwright/test                      | 1.66.1                              | Container browser matches 1.63 → use `executablePath` or pin to match                                   |
| turbo                                 | 2.11.17                             |                                                                                                         |
| zod                                   | 4.6.7                               |                                                                                                         |
| next-intl                             | 4.17.4                              | Its core (`use-intl`) also works in the non-Next mobile app                                             |
| Node.js LTS lines                     | 24.24.0 (LTS), 26.15.1 (active LTS) | **Recommendation: pin Node 24 LTS** in `.nvmrc`/`engines`, and confirm hosting support in Phase 1       |

**Locale formatting check (Node ICU):** `ar-DZ` formats `12345.5 DZD` as `12.345,50 د.ج.‏` with **Latin digits**. `fr-DZ` gives `12 345,50 DA`. ISO 4217 gives DZD 2 decimal places. Recommendation: **display whole dinars**, store minor units.

---

## 2. Directive analysis

### 2.1 Architectural dependency chain (what must exist before what)

```
Identity & RBAC (auth, staff, roles, permissions, audit)
   └─► Reference data (countries, wilayas, communes, locales, currency, settings)
         └─► Catalog (categories, brands, products, translations, options, variants, media)
               ├─► Private costs & suppliers (supplier_products, variant_costs, purchase orders)
               └─► Inventory (locations, levels, movement ledger, reservations)
                     └─► Pricing engine (promotions, coupons, shipping rates) ◄── Shipping config
                           └─► Cart → Checkout → Orders (snapshots, status machine, history)
                                 ├─► Payments / refunds (COD first, provider abstraction)
                                 ├─► Shipments / tracking / returns
                                 ├─► Notifications (outbox)
                                 └─► Analytics (revenue, margins, stock valuation)
Cross-cutting: i18n/RTL · design system · security (RLS) · observability · test harness
```

The pricing engine and the inventory reservation logic are the **critical path**. Checkout, orders, Android and analytics all depend on them being correct.

### 2.2 Requirements the directive implies but does not state explicitly

| #    | Implied requirement                                                              | Why it matters                                                                                                                             |
| ---- | -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| I-1  | **Product content must be translatable** (name, description, SEO per locale)     | Arabic + English storefront; the directive's product list has single-language fields                                                       |
| I-2  | **Order confirmation by phone** before "Confirmed"                               | Standard COD practice in Algeria to cut fake orders and failed deliveries. Determines what "Pending → Confirmed" means operationally (Q9). |
| I-3  | **COD cash remittance reconciliation** with delivery companies                   | For COD, the money arrives later from the carrier, minus fees. Revenue/profit reporting depends on it (Q24).                               |
| I-4  | **Home delivery vs. stop-desk (pickup point)** pricing                           | Common Algerian delivery model; affects shipping schema                                                                                    |
| I-5  | **Account deletion** (in-app and web)                                            | Google Play requires apps that let users create accounts to offer account deletion. Orders must be kept → pseudonymize, not delete.        |
| I-6  | **Size charts / size systems** per category (letter, numeric, EU shoe)           | Fashion returns are driven by fit; needed for variant UX                                                                                   |
| I-7  | **Exchanges** (size swap), not only returns                                      | Very common in fashion; affects the return/inventory flow (Q13)                                                                            |
| I-8  | **Minimum supported app version / forced-update screen**                         | Installed Android apps cannot be updated server-side; API changes must not break them                                                      |
| I-9  | **Personal-data and e-commerce legal compliance** in Algeria                     | Could constrain hosting location and domain choice (Q26)                                                                                   |
| I-10 | **Transactional notifications** (order received/confirmed/shipped) via email/SMS | Needs providers (§9) and a reliable outbox                                                                                                 |
| I-11 | **Customer risk signals** (repeated refusals per phone number)                   | Protects COD margins; must be lawful and transparent                                                                                       |
| I-12 | **Third locale (French)**                                                        | Widely used in Algerian commerce; architecture must support N locales anyway (Q2)                                                          |

---

## 3. Proposed architecture

### 3.1 System context

```
              PUBLIC INTERNET                                         PRIVATE (staff only)
 ┌───────────────────────────┐   ┌───────────────────────────┐   ┌──────────────────────────────┐
 │ CUSTOMER WEBSITE          │   │ ANDROID APP               │   │ ADMIN DASHBOARD              │
 │ apps/storefront (Next.js) │   │ apps/mobile               │   │ apps/admin (Next.js)         │
 │ SSR/ISR pages, SEO        │   │ React SPA bundled in      │   │ separate domain & deployment │
 │ hosts Commerce API /api/v1│   │ Capacitor (no remote URL) │   │ staff login + mandatory MFA  │
 └──────┬───────────┬────────┘   └──────┬──────────┬─────────┘   └──────────────┬───────────────┘
        │ reads     │ writes            │ reads    │ writes                      │ server-side only
        │ (catalog  │ (cart, checkout,  │          │ (HTTPS to /api/v1)          │ (server actions,
        │ contract) │ account, track)   │          │                             │  staff JWT)
        ▼           ▼                   ▼          ▼                             ▼
 ┌─────────────────────────────────────────────────────────────────────────────────────────────┐
 │ COMMERCE API (packages/server, mounted at /api/v1 in the storefront deployment)            │
 │ zod validation · rate limiting · bot protection · Idempotency-Key · forwards the user's JWT│
 │ (No service-role key on customer paths)                                                     │
 └───────────────────────────────────────────┬─────────────────────────────────────────────────┘
                                             ▼
 ┌─────────────────────────────────────────────────────────────────────────────────────────────┐
 │ SUPABASE  —  the central backend and source of truth                                        │
 │  PostgreSQL 17: tables + constraints + RLS on every table                                    │
 │    • read contracts: versioned catalog views/RPC (public, published data only)               │
 │    • command functions (transactional): quote, place_order, transition_order, adjust_stock,  │
 │      receive_purchase_order, redeem_coupon … — check permissions, write ledger + audit       │
 │    • private schema for costs / supplier terms (not exposed through the Data API)           │
 │    • pg_cron: reservation expiry, report refresh   • outbox table for notifications          │
 │  Auth (customers incl. anonymous guests; staff with TOTP MFA) · Storage (media, private docs)│
 └─────────────────────────────────────────────────────────────────────────────────────────────┘
        ▲ service-role key ONLY in: admin server (staff invitations) and background workers
```

### 3.2 Architecture decision records (technical decisions I am resolving — please challenge any)

| ID     | Decision                   | Recommendation                                                                                                                                                                                                                                                   | Why                                                                                                                                                                                                                                                          | Alternatives considered                                                                                                                                                                                                                                                                                                                 |
| ------ | -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ADR-01 | Repository layout          | **pnpm workspaces + Turborepo** monorepo                                                                                                                                                                                                                         | One version of each shared package; cached builds and tests; pnpm already installed                                                                                                                                                                          | Nx (heavier); separate repos (duplication, version drift)                                                                                                                                                                                                                                                                               |
| ADR-02 | Storefront vs. admin       | **Two separate Next.js apps**, separate deployments and domains                                                                                                                                                                                                  | Admin code never ships in customer bundles; separate cookies and session scope; can sit behind extra protection (IP allowlist, deployment protection); independent releases                                                                                  | One app with an `/admin` route group (smaller attack-surface separation, shared bundle risk)                                                                                                                                                                                                                                            |
| ADR-03 | Android approach           | **Capacitor + Vite React SPA bundled into the APK**, with customer screens shared via `packages/storefront-ui`                                                                                                                                                   | A real app: works without loading a website, has offline/loading states, native config, deep links. Next.js server features (SSR, server actions) cannot run inside Capacitor.                                                                               | (a) Capacitor pointed at the live website URL — **rejected**: the directive forbids it and it carries Play "minimum functionality" policy risk. (b) Next.js `output: export` for mobile — fragile dual-mode code that forbids server features in shared pages. (c) React Native — a second UI stack, outside the directive's direction. |
| ADR-04 | Where business truth lives | **PostgreSQL**: constraints + RLS + a small set of **transactional command functions** for stock, orders, money                                                                                                                                                  | Atomicity (no overselling); the same enforcement for every channel, present and future; authorization at the database level as the directive requires; stock and status cannot be changed except through audited functions                                   | Business logic only in a TS server with a privileged DB connection: loses DB-level authorization, and needs care to run "as the user"                                                                                                                                                                                                   |
| ADR-05 | Single pricing engine      | Totals computed **only** by `pricing.quote()` in SQL, used by both the `quote` and `place_order` functions                                                                                                                                                       | One implementation, so channels can never disagree. Clients display server quotes. If the price changed between quote and submit, the order is **rejected with the new quote** (HTTP 409), never silently changed.                                           | Duplicate TS + SQL implementations (drift risk)                                                                                                                                                                                                                                                                                         |
| ADR-06 | Customer write path        | **HTTP Commerce API `/api/v1`** (TypeScript, in `packages/server`, mounted in the storefront deployment)                                                                                                                                                         | Rate limiting and bot protection against fake COD orders; idempotency; a place for future payment webhooks and provider secrets; a stable contract for old app versions. Code lives in a package, so it can move to its own service later without a rewrite. | Clients calling database RPCs directly (no rate limiting); Supabase Edge Functions (Deno runtime makes sharing monorepo packages harder — kept as an option for background workers)                                                                                                                                                     |
| ADR-07 | Identity                   | **Supabase Auth for everyone.** Guests get an **anonymous session**, which can later become a full account. Staff are separate users listed in `staff_members`, and **TOTP MFA is required** (RLS checks the session's assurance level).                         | Uniform RLS for web and app; a guest cart survives across visits and can follow the user to the app after sign-in; no separate admin identity system                                                                                                         | Custom guest tokens (more code, weaker policies)                                                                                                                                                                                                                                                                                        |
| ADR-08 | Protecting private columns | Costs, supplier terms and margins live in **separate tables in a non-exposed `private` schema**, read only through permission-checked functions or views                                                                                                         | RLS filters **rows, not columns** — one `select *` on a mixed table would leak costs                                                                                                                                                                         | Column grants on mixed tables (easy to get wrong)                                                                                                                                                                                                                                                                                       |
| ADR-09 | Money                      | **`bigint` minor units + ISO currency code** on every monetary row; display rounded to whole DZD                                                                                                                                                                 | Exact arithmetic; ready for multi-currency                                                                                                                                                                                                                   | `numeric(12,2)` (fine, but needs care in JS); floats (never)                                                                                                                                                                                                                                                                            |
| ADR-10 | Rules as data              | Order status transitions, delivery rates, coupons, promotions, settings and permissions are **table-driven**                                                                                                                                                     | Admin can change rules without code changes; UI and database read the same rule source, so nothing is duplicated                                                                                                                                             | Hard-coded enums and switch statements in several apps                                                                                                                                                                                                                                                                                  |
| ADR-11 | Localization               | Shared ICU message catalogs (`packages/i18n`); `next-intl` in the Next.js apps, `use-intl` in mobile; CSS **logical properties only**; `dir` set per locale; translation tables for catalog/content; locale-prefixed URLs (`/ar/...`, `/en/...`) with `hreflang` | Correct RTL structure, not just translated words; SEO per language                                                                                                                                                                                           | Translating strings only (RTL breaks); JSONB per-field translations (harder to index/search)                                                                                                                                                                                                                                            |
| ADR-12 | Catalog read contract      | Customer channels read through **versioned views/RPCs** (e.g., `catalog_v1_*`) exposing only published, public fields                                                                                                                                            | Old app versions keep working when tables change; cost fields can never appear                                                                                                                                                                               | Clients querying raw tables                                                                                                                                                                                                                                                                                                             |
| ADR-13 | Media                      | Upload to Supabase Storage via the admin server; **generate fixed image renditions at upload** (e.g., 320/640/1080/1600 px WebP/AVIF), served from CDN                                                                                                           | Same images for web and app; predictable cost (no per-request transformation billing); fast on Algerian mobile networks                                                                                                                                      | On-the-fly transformation (plan- or usage-billed)                                                                                                                                                                                                                                                                                       |
| ADR-14 | Search                     | PostgreSQL full-text + `pg_trgm`, with Arabic letter normalization (أ/إ/آ→ا, ة/ه, ى/ي)                                                                                                                                                                           | No extra service at launch                                                                                                                                                                                                                                   | Meilisearch/Typesense/Algolia later if catalog size requires                                                                                                                                                                                                                                                                            |
| ADR-15 | Background work            | `pg_cron` for in-database jobs (reservation expiry, report refresh). **Outbox table** + worker for email/SMS/push.                                                                                                                                               | Notifications are never lost, never sent for rolled-back orders                                                                                                                                                                                              | Sending email inside the request (lost on failure)                                                                                                                                                                                                                                                                                      |
| ADR-16 | Runtime baseline           | **Node 24 LTS** pinned; exact dependency versions pinned; TS version = the one Next.js supports                                                                                                                                                                  | Capacitor 9 needs Node ≥ 24; the latest majors (TS 7, Vitest 5) must be verified, not assumed                                                                                                                                                                | Node 22 + Capacitor 8 (works now, earlier end of life)                                                                                                                                                                                                                                                                                  |
| ADR-17 | Testing                    | Vitest (units: pure domain + API) · **SQL tests (pgTAP) for functions and RLS per role** · Vitest integration against a real database · Playwright E2E (ar + en, mobile viewports) · Android: Capacitor app smoke tests on an emulator + manual test matrix      | Money, stock and access rules are tested where they are enforced                                                                                                                                                                                             | Mock-heavy tests that never touch real RLS                                                                                                                                                                                                                                                                                              |

### 3.3 How the four parts are separated

|                    | Customer website                                           | Android app                                                   | Admin dashboard                                          | Central backend                  |
| ------------------ | ---------------------------------------------------------- | ------------------------------------------------------------- | -------------------------------------------------------- | -------------------------------- |
| **Users**          | Public, customers, guests                                  | Customers, guests                                             | Authorized staff only                                    | —                                |
| **Code**           | `apps/storefront`                                          | `apps/mobile` (+ `android/`)                                  | `apps/admin`                                             | `supabase/` + `packages/server`  |
| **Rendering**      | SSR/ISR (SEO)                                              | Client SPA in a native WebView, bundled offline-capable shell | Server-rendered, auth-gated                              | —                                |
| **Auth**           | Customer / anonymous session                               | Same accounts as website                                      | Staff session, **MFA required**, separate cookie domain  | Supabase Auth                    |
| **Reads**          | Catalog contract + own data (RLS)                          | Same                                                          | Admin views/functions, permission-checked                | RLS everywhere                   |
| **Writes**         | `/api/v1`                                                  | `/api/v1` (same endpoints)                                    | Server actions → command functions with the staff JWT    | Command functions only           |
| **Holds secrets?** | Server side: rate-limit/captcha keys only                  | **No secrets** (only the public anon key and the API URL)     | Server side: service-role key for staff invitations only | Database                         |
| **Must never see** | Costs, margins, supplier data, other customers, staff data | Same                                                          | Data outside the staff member's permissions              | —                                |
| **Deployment**     | Web host (e.g., Vercel) — `www.` domain                    | Google Play (AAB)                                             | Separate project — `admin.` (or unlisted) domain         | Supabase project per environment |

### 3.4 Key flows

**Checkout (COD) — identical for web and Android**

1. Cart lines are stored server-side under the customer's (possibly anonymous) user, so the cart follows them across devices after sign-in.
2. `POST /api/v1/checkout/quote` → validate (zod) → `pricing.quote()` → returns lines, promotions, coupon effect, delivery options and fees, total, and warnings such as "only 1 left".
3. `POST /api/v1/orders` with an `Idempotency-Key` header and the quoted total → `place_order()`. **In one database transaction** it:
   - locks the variant rows (in a fixed order, to avoid deadlocks);
   - recomputes the quote and rejects with 409 plus the new quote if it differs;
   - validates the coupon and its limits;
   - reserves stock with a conditional update (`available ≥ qty`, otherwise out of stock);
   - inserts the order, item snapshots, adjustments, status history, reservation, ledger rows, coupon redemption, audit entry and outbox message;
   - stores the idempotency result and commits.
4. A retry with the same key returns the **same** order (safe on network failure or a double tap).
5. The outbox worker sends the confirmation (SMS/email/push).

**Admin order status change.** A server action checks the permission (UX guard), then calls `transition_order()`. That function re-checks the permission in the database, checks that the transition is allowed by the transitions table, applies the inventory effects (§5.4), and writes history and audit. All of it happens in one transaction.

**Catalog change propagation.** An admin edit commits, then triggers cache revalidation for the affected storefront pages (on-demand ISR tag). The app fetches fresh data through the same read contract.

---

## 4. Proposed monorepo structure (refined)

```
fashion-commerce/
├─ apps/
│  ├─ storefront/            Next.js — public website; mounts Commerce API at /api/v1
│  ├─ admin/                 Next.js — private dashboard (separate deploy + domain)
│  └─ mobile/                Vite + React SPA + Capacitor
│     └─ android/            Android Studio project (generated once, then committed)
├─ packages/
│  ├─ domain/                Pure TS, no I/O: types, enums, money & formatting, status-machine
│  │                         metadata, permission codes (the directive's "commerce-core")
│  ├─ validation/            zod schemas = request/response contracts (web, app, API, admin)
│  ├─ db-types/              Generated Supabase types (the directive's "shared-types")
│  ├─ api-client/            Typed client for /api/v1 + catalog contract (web client + mobile)
│  ├─ server/                Server-only: API handlers, auth guards, rate limit, outbox client
│  ├─ design-system/         Tokens, brand config, RTL-aware primitives (Button, Field, Dialog, Table…)
│  ├─ storefront-ui/         Shared customer screens/components used by web AND mobile
│  ├─ i18n/                  ICU catalogs (ar, en, [fr]), locale config, formatters
│  ├─ config/                tsconfig, eslint, prettier, tailwind preset
│  └─ utils/                 Small shared helpers (no business rules)
├─ supabase/
│  ├─ config.toml
│  ├─ migrations/            Every schema change, timestamped, reviewed
│  ├─ seed/reference/        Wilayas, communes, permissions, roles, transitions (all envs)
│  ├─ seed/dev/              Demo catalog (local/staging only — never production)
│  ├─ functions/             Edge functions (outbox worker), if chosen
│  └─ tests/                 pgTAP: functions, constraints, RLS per role
├─ tests/
│  ├─ integration/           API + DB together
│  ├─ e2e/                   Playwright journeys (storefront, admin), ar + en, mobile viewports
│  └─ security/              Access-boundary suites (cross-customer, privilege escalation, cost leaks)
├─ docs/                     The 17 required documents + docs/adr/ (one file per ADR above)
├─ scripts/                  Reference-data import, release helpers
├─ .github/workflows/        CI: lint · typecheck · unit · SQL tests · e2e · build · Android assemble
├─ .env.example              + per-app .env.example (no secrets, ever)
├─ .nvmrc · package.json · pnpm-workspace.yaml · turbo.json
└─ README.md
```

**Differences from the suggested structure, and why:**

- `apps/web/customer-storefront` and `apps/web/admin-dashboard` → `apps/storefront` and `apps/admin`. Same separation, simpler paths and tooling.
- `mobile/android-app` → `apps/mobile` with `android/` inside it. Capacitor's expected layout.
- **Added `packages/storefront-ui`.** Without it, every customer screen would be written twice (Next.js and mobile), which breaks the "no duplicated logic" rule.
- **Added `packages/server`.** A server-only package keeps privileged code out of client bundles and is enforced with the `server-only` import guard and lint rules.
- `shared-types` → split into `db-types` (generated) and `domain` (handwritten), so generated files are never hand-edited.
- Unit tests sit next to the code they test. Cross-app integration, E2E and security suites live in `/tests`.
- Folder name in lowercase (`fashion-commerce`) for tool compatibility. The display name remains FASHION-COMMERCE.

---

## 5. Database design (proposal)

### 5.1 Conventions

- Primary keys: `uuid` (`gen_random_uuid()`). Human-facing numbers come from sequences (e.g., order `FC-2026-000123`; the prefix is configurable).
- Every table has `created_at` and `updated_at` (`timestamptz`), plus `created_by`/`updated_by` where staff edit it.
- Money: `bigint *_minor` + `currency char(3)`. Quantities: `integer` with `CHECK (>= 0)` where applicable.
- Soft delete (`archived_at`) for catalog entities referenced by history. **Hard delete is never allowed** on orders, ledger or audit tables.
- **RLS enabled on every table** (CI check fails the build otherwise). `SECURITY DEFINER` functions pin `search_path` and check permissions explicitly.
- Status values use lookup tables or Postgres enums, chosen per case and documented in DATABASE_SCHEMA.md.
- The ledger and audit tables are **append-only**: no UPDATE/DELETE grants to any client role.

### 5.2 Tables by domain

Legend: **R1** = needed for launch · **R2/R3** = designed now, created later (see §10.2).

#### Identity, staff & permissions

| Table              | Purpose                                                                                                                                                                                               | Key columns / constraints                                | Rel. |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- | ---- |
| `profiles`         | 1:1 with `auth.users`: display name, preferred locale, kind (customer/staff)                                                                                                                          | PK = `auth.users.id`                                     | R1   |
| `staff_members`    | Who is staff; status (active/suspended); MFA enforced by policy                                                                                                                                       | `user_id` unique FK                                      | R1   |
| `roles`            | Owner, Administrator, Product Mgr, Inventory Mgr, Order Mgr, Support, Marketing, Analyst (editable)                                                                                                   | `key` unique; `is_system`                                | R1   |
| `permissions`      | Fine-grained codes, e.g. `catalog.edit`, `costs.view`, `inventory.adjust`, `orders.update_status`, `customers.view_pii`, `analytics.view_financials`, `staff.manage`, `settings.manage`, `audit.view` | `code` unique                                            | R1   |
| `role_permissions` | Many-to-many                                                                                                                                                                                          | PK (role, permission)                                    | R1   |
| `staff_roles`      | Staff ↔ roles (the directive's `user_roles`)                                                                                                                                                          | PK (staff, role); owner role is protected                | R1   |
| `audit_logs`       | Who did what, when, from where, before/after (sensitive fields redacted)                                                                                                                              | append-only; indexed by (entity, entity_id), actor, time | R1   |

#### Reference data & settings

| `countries`, `regions` (wilayas), `municipalities` (communes) | Generic geography names → international-ready. Codes are stored as data. | `regions.code` unique per country; FK chain | R1 |
| `locales`, `currencies` | Enabled languages/currencies | | R1 |
| `store_settings` | Typed key/value with a public/private flag (public subset exposed via view) | `key` unique | R1 |

#### Catalog

| `brands` | Own brand(s) and third-party brands | `is_own_brand` | R1 |
| `categories` | Tree (`parent_id`), translatable | slug unique per parent; no cycles | R1 |
| `category_translations` | name, description, SEO per locale | PK (category, locale) | R1 |
| `products` | Core product: slug, gender (`men/women/unisex`, extensible), brand, primary category, **ownership_type**, base price, compare-at price, status (draft/published/archived), featured/new flags, SEO defaults | slug unique; `CHECK compare_at > price` | R1 |
| `product_translations` | name, short/long description, SEO title/description per locale | PK (product, locale) | R1 |
| `product_categories` | Extra category placements | PK (product, category) | R1 |
| `collections`, `collection_translations`, `collection_products` | Seasonal / featured / promotional collections, manual or rule-based, ordered | position | R1 |
| `option_types`, `option_values` | Global dictionaries: Size (with size system), Color (with swatch hex) | | R1 |
| `product_options` | Which option types a product uses, ordered (max 3) | | R1 |
| `product_variants` | SKU, barcode, price override, status, weight; **the unit of stock** | SKU unique; barcode unique when set | R1 |
| `variant_option_values` | Variant ↔ its option values | unique combination per product | R1 |
| `product_media` | Images (renditions, alt text per locale, position), optionally linked to a colour/variant | position; FK to product (+ variant) | R1 |
| `size_charts` (+ translations) | Size tables per category/brand | | R2 |

#### Private commercial data (`private` schema — never exposed through the Data API)

| `suppliers` | Profile, contacts, payment terms, notes, status | | R1 (minimal) |
| `supplier_products` | Supplier ↔ variant: supplier SKU, purchase cost, lead time, preferred flag | unique (supplier, variant) | R1 (minimal) |
| `variant_costs` | Current unit cost (weighted average by default — Q6) | 1:1 variant | R1 |
| `purchase_orders`, `purchase_order_items` | Procurement: ordered/received qty, unit cost, supplier invoice reference | received ≤ ordered | R2 |
| `order_item_costs` | Unit cost captured **at sale time** (for profit) | 1:1 order item | R1 |
| `expenses`, `expense_categories` | Operating costs for net-profit reporting | | R2 |

#### Inventory

| `stock_locations` | Warehouses / stores (one at launch) | | R1 |
| `inventory_levels` | Per variant × location: `on_hand`, `reserved`, `quarantine` (returned, awaiting inspection), `damaged`; `available = on_hand − reserved` (generated) | **`CHECK on_hand ≥ 0, reserved ≥ 0, reserved ≤ on_hand`**; PK (variant, location) | R1 |
| `inventory_movements` | **Ledger**: movement type, bucket deltas, reason, reference (order/PO/return/adjustment), actor | append-only; **every** level change writes one row in the same transaction | R1 |
| `stock_reservations` | Per order line: qty, status (active/committed/released/expired), `expires_at` | | R1 |
| _Incoming stock_ | Derived from open purchase-order lines (no duplicated column) | | R2 |
| Low/out-of-stock alerts | `low_stock_threshold` per variant/location + notification rule | | R1 |

#### Customers, carts

| `customers` | Commerce identity: name, **normalized E.164 phone**, email, optional `user_id` (null for phone orders taken by staff), status, notes, risk flags; totals come from views | phone indexed; `user_id` unique | R1 |
| `customer_addresses` | Region, municipality, address lines, landmark, phone, default flag | FK to region/municipality | R1 |
| `carts`, `cart_items` | Server cart per (anonymous or full) user; items reference variants | unique (cart, variant) | R1 |
| `wishlists`, `wishlist_items` | | | R2 |
| `reviews` | Moderated, verified-purchase flag | one per (customer, product) | R2 |

#### Orders, payments, returns

| `orders` | Number, customer, **address snapshot**, channel (web/android/admin), locale, currency, subtotal/discount/shipping/total (minor units), `status`, `payment_status`, `fulfillment_status`, customer note, idempotency key | number unique; (customer, idempotency_key) unique; totals CHECK consistency | R1 |
| `order_items` | **Snapshot**: product/variant IDs (nullable on archive), SKU, localized name, option labels, image, unit price, discount allocation, qty, line total | qty > 0 | R1 |
| `order_adjustments` | Promotion/coupon/manual adjustments with source and amount | | R1 |
| `order_status_history` | from → to, actor, reason, timestamp | append-only | R1 |
| `order_status_transitions` | **Allowed** transitions + required permission + inventory effect code | PK (from, to) | R1 |
| `order_notes` | Internal notes and confirmation-call log (attempt, outcome) | | R1 |
| `payments` | Method (cod, future providers), amount, status, provider reference, confirmed_at. **No card data, ever.** | | R1 |
| `refunds` | Amount, reason, method, linked payment/return | amount ≤ paid | R1 |
| `returns`, `return_items` | Returns/exchanges, partial at line level, inspection outcome | returned qty ≤ shipped qty | R1 (basic) |
| `payment_provider_events` | Raw webhook log for future gateways (idempotent by event ID) | | R3 |
| `cod_remittances`, `cod_remittance_items` | Carrier cash settlements and fees vs. delivered orders | | R2 |

#### Shipping

| `carriers` | Delivery companies (manual at launch; API integration later) | | R1 |
| `shipping_methods` | Home delivery, stop-desk, store pickup… | | R1 |
| `shipping_zones`, `shipping_zone_regions` | Group wilayas (or municipalities) into priced zones | | R1 |
| `shipping_rates` | Zone × method × carrier → price, estimated days, free-over threshold, validity dates | no overlapping active rates (exclusion constraint) | R1 |
| `pickup_points` | Stop-desk locations per carrier/municipality | | R1 |
| `shipments`, `shipment_items` | Tracking number, carrier, status, failure reason; partial shipments possible | | R1 |
| `delivery_tracking_events` | Status timeline (manual now, carrier API later) | append-only | R1 |

#### Marketing & content

| `coupons` | Code (case-insensitive unique), % or fixed, min order, max discount, validity window, global and per-customer limits, scope, stackability flag | | R1 |
| `coupon_redemptions` | Per order; enforces limits inside the transaction | unique (coupon, order) | R1 |
| `promotions`, `promotion_targets` | Automatic discounts scoped to products/categories/collections | | R2 |
| `campaigns` | Groups promotions, coupons, banners; performance via views | | R2 |
| `content_sections` (+ translations) | Homepage blocks/banners with scheduling | | R1 |
| `content_pages` (+ translations) | About, contact, FAQ, shipping/returns policy, terms, privacy | slug unique | R1 |
| `navigation_menus`, `navigation_items` | Editable header/footer menus | | R1 |

#### System

| `idempotency_keys` | Stored responses for safe retries | unique (scope, key) | R1 |
| `outbox_messages` | Pending notifications/events, delivery attempts | | R1 |
| `notifications` | Staff in-app alerts (low stock, new orders) and customer notifications | | R1 |
| `app_versions` | Minimum supported Android version / forced-update flag | | R1 |

**About 85 tables in total, ~70 of them in R1** (counting translation and join tables). The directive's list maps as follows. **Kept:** most entities. **Renamed:** `inventory_items` → `inventory_levels`, `user_roles` → `staff_roles`. **Added:** translations, options, ledger detail, private costs, transitions, idempotency, outbox, app versions. **Deferred to R2:** `wishlists`, `reviews`, `promotions` (automatic), `expenses`.

### 5.3 Core relationships (ER overview)

```mermaid
erDiagram
  categories ||--o{ categories : "parent of"
  categories ||--o{ products : "primary for"
  brands ||--o{ products : "brands"
  products ||--o{ product_translations : "localized as"
  products ||--o{ product_media : "shown by"
  products ||--o{ product_options : "uses"
  products ||--o{ product_variants : "sold as"
  product_variants ||--o{ variant_option_values : "defined by"
  product_variants ||--|| variant_costs : "costed by (private)"
  product_variants ||--o{ supplier_products : "sourced via (private)"
  suppliers ||--o{ supplier_products : "offers"
  suppliers ||--o{ purchase_orders : "fulfils"
  purchase_orders ||--o{ purchase_order_items : "contains"
  stock_locations ||--o{ inventory_levels : "holds"
  product_variants ||--o{ inventory_levels : "stocked as"
  product_variants ||--o{ inventory_movements : "ledgered in"
  customers ||--o{ customer_addresses : "has"
  customers ||--o{ orders : "places"
  orders ||--o{ order_items : "contains"
  order_items ||--o| order_item_costs : "costed (private)"
  orders ||--o{ order_status_history : "tracked by"
  orders ||--o{ stock_reservations : "reserves"
  orders ||--o{ payments : "paid by"
  payments ||--o{ refunds : "refunded by"
  orders ||--o{ shipments : "shipped as"
  shipments ||--o{ delivery_tracking_events : "tracked by"
  carriers ||--o{ shipments : "carries"
  regions ||--o{ municipalities : "contains"
  shipping_zones ||--o{ shipping_rates : "priced by"
  shipping_methods ||--o{ shipping_rates : "priced by"
  coupons ||--o{ coupon_redemptions : "redeemed in"
  orders ||--o{ coupon_redemptions : "uses"
  staff_members ||--o{ staff_roles : "holds"
  roles ||--o{ staff_roles : "granted as"
  roles ||--o{ role_permissions : "includes"
  permissions ||--o{ role_permissions : "part of"
```

### 5.4 Order lifecycle and inventory effects (proposal — business choices marked)

```
pending ──► confirmed ──► preparing ──► shipped ──► out_for_delivery ──► delivered
   │            │             │            │               │                 │
   └──► cancelled ◄───────────┘            └──► failed_delivery ──► returned (to sender)
                                                     └──► (re-attempt) out_for_delivery
delivered ──► partially_returned / returned        payment_status: unpaid → paid → partially_refunded / refunded
```

"Refunded" is modelled as a **payment status**, not an order status, so a partially returned order can also be partially refunded. "Shipped / Out for delivery / Delivered" are mirrored from shipment events.

| Event                                                    | on_hand | reserved | quarantine | damaged | Ledger row                      |
| -------------------------------------------------------- | ------- | -------- | ---------- | ------- | ------------------------------- |
| Order placed (pending)                                   | –       | **+q**   | –          | –       | `reserve`                       |
| Cancelled before shipping (customer/staff)               | –       | −q       | –          | –       | `release`                       |
| Unconfirmed past expiry (**Q10**: e.g. 48–72 h)          | –       | −q       | –          | –       | `release_expired` + auto-cancel |
| Shipped                                                  | **−q**  | −q       | –          | –       | `sale`                          |
| Failed delivery → parcel back / customer return received | –       | –        | +q         | –       | `return_received`               |
| Inspection: resellable                                   | +q      | –        | −q         | –       | `restock`                       |
| Inspection: damaged                                      | –       | –        | −q         | +q      | `write_off_damaged`             |
| Purchase-order receipt                                   | +q      | –        | –          | –       | `receipt` (+ cost update)       |
| Manual adjustment (permission + mandatory reason)        | ±q      | –        | –          | ±q      | `adjustment`                    |

Stock never goes negative (CHECK constraints). Overselling is impossible because reservation is a **conditional atomic update** inside the order transaction. A concurrency test (many parallel orders for the last unit) is part of the Phase 2 gate.

### 5.5 Pricing order of operations (proposal — Q14–Q16 confirm the business parts)

1. Line unit price = variant price override, else product price.
2. Automatic promotion: **at most one per line**, the best for the customer (R2 feature; the engine supports it from R1).
3. Subtotal = Σ line totals (rounded per line to whole DZD — **Q16**).
4. Coupon: at most **one per order**. Minimum order is checked on the subtotal after promotions. Percentage coupons are capped by max discount. A flag controls whether sale items are eligible (**Q15**).
5. Delivery fee = rate (zone × method × carrier), or 0 if a free-shipping rule applies.
6. Total = subtotal − coupon + delivery fee. VAT treatment (**Q14**) affects invoices and net-profit reports, not the customer-facing total if prices are tax-inclusive.

### 5.6 Access matrix (RLS summary)

| Data                                               | Anonymous / guest             | Signed-in customer | Staff (needs permission)                                       | Notes                                           |
| -------------------------------------------------- | ----------------------------- | ------------------ | -------------------------------------------------------------- | ----------------------------------------------- |
| Published catalog, media, content, public settings | Read (via contract)           | Read               | Read/write by permission                                       | Drafts and archived items hidden from customers |
| Costs, supplier terms, margins                     | ✗                             | ✗                  | `costs.view` / `suppliers.*`                                   | `private` schema, functions only                |
| Own cart, addresses, orders, profile               | Own (anon session)            | Own                | `customers.view` / `orders.view`                               | `user_id = auth.uid()` policies                 |
| Other customers' data                              | ✗                             | ✗                  | `customers.view_pii`                                           | Phone/email masked without PII permission       |
| Inventory levels                                   | Availability flag only        | Same               | `inventory.view`; changes only via functions                   |                                                 |
| Orders: create / status change                     | Via `/api/v1` → `place_order` | Same               | `orders.update_status` via `transition_order`                  | No direct INSERT/UPDATE grants                  |
| Staff, roles, permissions                          | ✗                             | ✗                  | `staff.manage` (cannot grant above own level; owner protected) |                                                 |
| Audit log                                          | ✗                             | ✗                  | `audit.view` (read only)                                       | Nobody can edit                                 |

### 5.7 Data retention (to confirm with an accountant and counsel)

- **Orders, payments, refunds, ledger:** kept for the statutory accounting period (to confirm). Never deleted.
- **Customer account deletion:** delete login and marketing data; **pseudonymize** the personal fields on past orders, keeping the financial record.
- **Audit logs:** retained for a defined period (e.g., 2–5 years, to decide). Sensitive values redacted at write time.
- **Abandoned carts / anonymous users:** purged after N days (e.g., 30–90).

---

## 6. Security model and security risk register

**Principles.** Defence in depth: **UI guard → server check → database policy/function check**. Least privilege. Secrets only on servers. Everything sensitive is audited.

| #    | Threat                                              | Impact                                    | Control                                                                                                                                                             | Verified by                                                         |
| ---- | --------------------------------------------------- | ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| S-1  | Service-role key leaks into a browser or APK bundle | Full database takeover                    | Key only in admin server and worker env vars; never `NEXT_PUBLIC_*`; CI scans built bundles and the APK for the key pattern                                         | Bundle/APK scan test in CI                                          |
| S-2  | Table created without RLS, or a permissive policy   | Data exposure through the public Data API | RLS-on lint in CI; Supabase security advisors; deny-by-default policies; RLS test suite per role (anon, customer A, customer B, each staff role)                    | pgTAP RLS tests                                                     |
| S-3  | Cost/margin columns leak through `select *`         | Commercial data exposure                  | Private schema (ADR-08); catalog contract views list columns explicitly                                                                                             | Security test: anon/customer queries for cost fields return nothing |
| S-4  | Price/total tampering from the client               | Revenue loss                              | Server-side pricing only; client totals ignored except for the "price changed" check                                                                                | Integration tests with tampered payloads                            |
| S-5  | Overselling via concurrent orders                   | Unfulfillable orders                      | Atomic conditional reservation + CHECK constraints                                                                                                                  | Parallel-order concurrency test                                     |
| S-6  | Duplicate orders (double tap, retries)              | Double shipments, stock errors            | Idempotency keys (unique constraint)                                                                                                                                | Retry test                                                          |
| S-7  | Fake COD orders / bots                              | Failed deliveries, return costs           | Rate limits per IP/phone/user; captcha (Supabase Auth supports Turnstile/hCaptcha); phone validation (libphonenumber); confirmation-call step; per-phone risk flags | Abuse tests                                                         |
| S-8  | Order tracking IDOR                                 | Leaks customers' address/phone            | Tracking needs order number **and** phone (or a signed link), shows minimal data, rate-limited                                                                      | Security tests                                                      |
| S-9  | Privilege escalation by staff                       | Unauthorized access                       | Permission checks in DB functions; staff cannot grant permissions they lack; owner role protected; all role changes audited                                         | Escalation tests                                                    |
| S-10 | Staff account takeover                              | Full operational access                   | Mandatory TOTP MFA (aal2 checked in RLS); short sessions; separate admin domain; login rate limits                                                                  | Auth tests                                                          |
| S-11 | Coupon brute force / abuse                          | Discount losses                           | Rate limits; per-customer limits enforced transactionally; non-guessable codes                                                                                      | Tests                                                               |
| S-12 | Stored XSS via product descriptions/content         | Customer or staff session theft           | Structured rich text (no raw HTML), sanitized at render; strict CSP                                                                                                 | XSS tests                                                           |
| S-13 | Malicious uploads (SVG scripts, oversized files)    | XSS, storage abuse                        | Allow-list image types (no SVG), size limits, server-side re-encoding to renditions, staff-only upload policies                                                     | Upload tests                                                        |
| S-14 | Android: deep-link hijack, insecure WebView         | Phishing, data leak                       | Verified App Links (`assetlinks.json`); `allowNavigation` restricted; HTTPS only; no secrets in the app                                                             | Mobile checklist                                                    |
| S-15 | Audit log tampering                                 | Loss of accountability                    | Append-only (no UPDATE/DELETE grants), written inside the same transactions                                                                                         | pgTAP                                                               |
| S-16 | Personal-data mishandling                           | Legal exposure                            | Minimization, masking, retention rules, deletion flow, legal review (Q26)                                                                                           | Privacy checklist                                                   |
| S-17 | Weak error handling leaks internals                 | Reconnaissance                            | Generic client errors with correlation IDs; detailed server logs only                                                                                               | E2E checks                                                          |

---

## 7. Project risk register

| #    | Risk                                                                                                            | Likelihood | Impact          | Mitigation                                                                                                                                                       |
| ---- | --------------------------------------------------------------------------------------------------------------- | ---------- | --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| P-1  | **Scope breadth** — the directive describes a full commerce platform plus an app                                | High       | High            | Phase gates; release slicing (§10.2); no module is "done" without tests and docs                                                                                 |
| P-2  | **Work loss** — temporary container, no Git repository yet                                                      | High       | High            | Create the GitHub repo at the start of Phase 1; push at every gate                                                                                               |
| P-3  | **Toolchain gaps here**: no Android SDK, `dl.google.com` blocked, Docker daemon not running, Node 22 < 24       | Certain    | Medium          | `dl.google.com` now allowed; install Node 24 from nodejs.org; local PG16 for SQL tests + a Supabase dev project for PG17 parity; try starting dockerd in Phase 1 |
| P-4  | Postgres 16 (local) vs 17 (Supabase) differences                                                                | Medium     | Medium          | Gate tests run against Supabase (dev/staging project)                                                                                                            |
| P-5  | RLS mistakes expose data                                                                                        | Medium     | Critical        | S-2 controls; security suite is a gate for Phases 2, 5 and 7                                                                                                     |
| P-6  | **COD fraud / high failed-delivery rates**                                                                      | High       | High            | Confirmation step, risk flags, rate limits, failed-delivery analytics                                                                                            |
| P-7  | **Legal/compliance uncertainty** (e-commerce law, data protection, hosting location)                            | Medium     | High            | Legal review before production hosting is chosen (Q26)                                                                                                           |
| P-8  | Vendor plan limits (free-plan pausing, commercial-use terms, usage billing)                                     | High       | Medium          | Budget decision before Phase 8 (§9)                                                                                                                              |
| P-9  | Old app versions break after backend changes                                                                    | Medium     | High            | Versioned contracts, `app_versions` forced-update flow                                                                                                           |
| P-10 | Arabic RTL quality issues                                                                                       | Medium     | Medium          | Logical CSS only; Arabic-first review; Playwright screenshot tests in `ar`                                                                                       |
| P-11 | Reference data drift (wilaya/commune lists change; carriers use their own lists)                                | Medium     | Medium          | Versioned seed data; carrier-code mapping table; owner verification                                                                                              |
| P-12 | Brand identity arrives late → visual rework                                                                     | Medium     | Low–Medium      | Tokens + `brand.config`; visual direction approved in Phase 3                                                                                                    |
| P-13 | Google Play onboarding (new-account testing requirements, data-safety form, account deletion, target API level) | Medium     | Medium          | Start the developer account early; plan a closed-testing period                                                                                                  |
| P-14 | Very new major versions (TypeScript 7, Vitest 5, Capacitor 9, Next 16)                                          | Medium     | Medium          | Pin exact versions; verify compatibility in a Phase 1 spike                                                                                                      |
| P-15 | Online payment availability for Algerian merchants unverified                                                   | High       | Low (COD first) | Provider abstraction only; integrate after a merchant agreement exists                                                                                           |
| P-16 | Latency for Algerian users (database region far away)                                                           | Medium     | Medium          | Pick the nearest suitable Supabase region; CDN-cached catalog pages; image renditions                                                                            |
| P-17 | Knowledge concentration (single owner)                                                                          | Medium     | Medium          | ADRs, CURRENT_STATUS.md, runbooks                                                                                                                                |

---

## 8. Business decisions requiring owner approval

Each item gives options, a recommendation, and the phase that needs the answer.

### 8.0 Needed to start Phase 1

| #       | Decision                                                                               | Recommendation                                    |
| ------- | -------------------------------------------------------------------------------------- | ------------------------------------------------- |
| **A**   | Approve the architecture in §3–§5, including the 17 ADRs                               | —                                                 |
| **Q29** | Create a **private GitHub repository** for the project                                 | **Yes, now.** I can open a creation form for you. |
| **Q30** | Approve the **release slicing** in §10.2 (R1 launch scope vs. R2/R3)                   | Yes, as proposed                                  |
| **Env** | ~~Allow `dl.google.com`, `supabase.com`, `api.supabase.com` in the cloud environment~~ | **Done** — approved 2026-12-18                    |

### 8.1 Needed before Phase 2 (database)

| #   | Question                                                                                                                                                                   | Options                                                                                                                                                   | Recommendation                                                                                                |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| Q4  | **Inventory ownership types**                                                                                                                                              | (a) owned stock only — own-brand + purchased supplier stock; (b) + consignment (supplier owns stock until sold); (c) + dropship (supplier ships directly) | Model all three; **launch with (a)**                                                                          |
| Q5  | Number of stock locations at launch                                                                                                                                        | 1 / several                                                                                                                                               | 1 (schema supports many)                                                                                      |
| Q6  | **Costing method** for valuation and profit                                                                                                                                | Weighted average / FIFO / standard cost                                                                                                                   | **Weighted average** (simple, accepted, robust)                                                               |
| Q7  | Size systems                                                                                                                                                               | Letter (S–XXL), numeric, EU shoe, others?                                                                                                                 | Confirm list per category                                                                                     |
| Q8  | **Guest checkout**                                                                                                                                                         | Allowed / account required                                                                                                                                | **Allowed** (name + phone + address); account optional                                                        |
| Q9  | **Phone confirmation** before an order becomes "Confirmed"                                                                                                                 | Yes / no                                                                                                                                                  | **Yes**, with call-attempt logging                                                                            |
| Q10 | **Auto-cancel unconfirmed orders** and release stock after                                                                                                                 | 24 h / 48 h / 72 h / never                                                                                                                                | **48 h**, configurable                                                                                        |
| Q11 | Quantity limits (per item, per order, orders per phone per day)                                                                                                            | —                                                                                                                                                         | Set sensible configurable limits                                                                              |
| Q12 | Customer self-cancellation allowed until…                                                                                                                                  | Pending / Confirmed / Preparing                                                                                                                           | **Until Confirmed**                                                                                           |
| Q13 | **Returns & exchanges policy** — window, who pays return shipping, size exchanges in R1?                                                                                   | —                                                                                                                                                         | Your policy; exchanges strongly recommended for fashion                                                       |
| Q14 | **VAT**: is the business VAT-registered, prices tax-inclusive, invoice requirements?                                                                                       | —                                                                                                                                                         | Confirm with your accountant                                                                                  |
| Q15 | **Discount stacking** — promotion + coupon together? Coupons on sale items?                                                                                                | —                                                                                                                                                         | 1 promotion per line + 1 coupon per order; sale items excluded by default (per-coupon flag)                   |
| Q16 | **Rounding**                                                                                                                                                               | Whole dinars, round half-up / down                                                                                                                        | Whole dinars, half-up, per line                                                                               |
| Q22 | **Customer login method**                                                                                                                                                  | Email + password / email magic link / phone SMS OTP (needs SMS provider)                                                                                  | Email at launch; phone OTP when an SMS provider is chosen; tracking always possible with order number + phone |
| Q24 | **Revenue & profit definitions** — revenue recognized at delivery or at COD remittance? Who pays delivery (customer, or the store on free shipping)? Which expenses count? | —                                                                                                                                                         | Recognize at **delivered**; reconcile at remittance (R2); document in BUSINESS_RULES.md                       |

### 8.2 Needed before Phase 3–5 (design, storefront, admin)

| #   | Question                                                                                           | Recommendation                                                   |
| --- | -------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| Q1  | Brand name/logo timeline; OK to use a neutral placeholder identity until then?                     | Yes — everything sits behind tokens and brand config             |
| Q2  | Languages: Arabic + English only, **or add French**?                                               | Add French in R1 or R2; the architecture supports it either way  |
| Q3  | Default language and URL scheme (`/ar` default?)                                                   | Arabic default, `/ar` and `/en` prefixes                         |
| Q17 | Strike-through ("compare-at") price display rules                                                  | Only when a genuine previous price exists — legal check          |
| Q18 | **Delivery companies at launch** and their price grid; home vs. stop-desk; free-shipping threshold | Your contracts; rates entered as data                            |
| Q19 | Delivery coverage: all wilayas at launch?                                                          | Your choice (per-zone enable flag)                               |
| Q20 | Failed-delivery handling: charge customer? Flag a phone after N refusals?                          | Flag after N (configurable), with no automatic blocking at first |
| Q21 | COD only at launch? Status of any CIB/Edahabia merchant agreement?                                 | COD only; integrate a gateway once an agreement exists           |
| Q23 | Initial staff members and roles; MFA mandatory for all staff                                       | MFA mandatory                                                    |
| Q31 | Visual references (brands you admire, mood)                                                        | Gathered at the start of Phase 3                                 |

### 8.3 Needed before Phase 6–8 (Android, production)

| #   | Question                                                                                                                                                                                                                                | Recommendation                                                                                         |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| Q25 | **Supabase projects**: reuse the existing paused project (Ireland), or create dedicated **staging** + **production** projects in the region closest to Algeria? Paid plan for production?                                               | New dedicated projects, nearest EU region; paid plan for production (no pausing, backups)              |
| Q26 | **Legal review by Algerian counsel**: e-commerce law (Law 18-05: registration, domain/hosting provisions), personal-data law (Law 18-07: the national authority, cross-border data transfer), consumer rules for promotions and returns | **Do this before choosing production hosting**, because it may require local hosting or a `.dz` domain |
| Q27 | Domain names (`.dz` / `.com.dz` / `.com`) and admin subdomain                                                                                                                                                                           | Decide after Q26                                                                                       |
| Q28 | Google Play developer account: individual or organization (organizations need a D-U-N-S number); who owns it                                                                                                                            | Organization account owned by the business                                                             |

> I have **not** assumed answers to any of these. Until you decide, Phase 1 proceeds only with work that is independent of them.

---

## 9. External services and accounts (eventually needed)

| Service                                             | Purpose                                                      | Needed by                               | Who creates                                     | Notes (verify current terms and prices)                                                                                                            |
| --------------------------------------------------- | ------------------------------------------------------------ | --------------------------------------- | ----------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| **GitHub** (private repo + Actions)                 | Source control, CI                                           | Phase 1                                 | Owner (I can open the form)                     | Required — container is temporary                                                                                                                  |
| **Supabase** — dev/staging + production projects    | Database, Auth, Storage, cron                                | Phase 2 (dev/staging), Phase 8 (prod)   | Owner (or me via connector, with your approval) | Free-plan projects pause when inactive; production needs a paid plan, backups, PITR option                                                         |
| **Web hosting** (e.g., Vercel) — storefront + admin | Hosting, CDN, previews                                       | Phase 4–5 (preview), Phase 8 (prod)     | Owner                                           | Vercel's Hobby plan terms restrict commercial use — a paid plan is likely. Subject to Q26.                                                         |
| **Domain(s)** + DNS                                 | `www.` storefront, `admin.`, `assetlinks.json` for App Links | Phase 8 (earlier for App Links testing) | Owner                                           | `.dz`/`.com.dz` via the national registry if required                                                                                              |
| **Transactional email** (custom SMTP provider)      | Auth emails, order emails                                    | Phase 2–4                               | Owner                                           | Supabase's built-in email is for testing only                                                                                                      |
| **SMS provider** with Algerian coverage             | Phone OTP, order SMS                                         | When Q22 decides                        | Owner                                           | Verify Algerian deliverability and cost                                                                                                            |
| **Captcha** (Cloudflare Turnstile or hCaptcha)      | Bot protection on auth and checkout                          | Phase 4                                 | Owner                                           | Supported by Supabase Auth                                                                                                                         |
| **Google Play Console**                             | App distribution                                             | Phase 6 (start account early)           | Owner                                           | One-time registration fee; new personal accounts must run closed testing with a minimum number of testers before production — verify current rules |
| **Firebase Cloud Messaging**                        | Android push (optional)                                      | Phase 6 / R2                            | Owner                                           | Only if push is in scope                                                                                                                           |
| **Error monitoring** (e.g., Sentry)                 | Crash/error tracking web + app                               | Phase 8 (earlier is better)             | Owner                                           | Optional, recommended                                                                                                                              |
| **Delivery-company APIs**                           | Automated shipment creation/tracking                         | R3                                      | Owner (contracts)                               | **Not assumed** — manual tracking entry first                                                                                                      |
| **Payment gateway** (CIB/Edahabia, international)   | Online payments                                              | R3                                      | Owner (merchant agreement)                      | **Not assumed** — COD first                                                                                                                        |

---

## 10. Development roadmap

### 10.1 Phases and gates

| Phase                      | Scope                                                                                                                                                                                                                                                                                                                                                                                 | Exit gate (all must pass and be reported)                                                                                                                                                                           |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **0** Discovery            | This report                                                                                                                                                                                                                                                                                                                                                                           | **Owner approval** ← _we are here_                                                                                                                                                                                  |
| **1** Foundation           | Git repo; Node 24 pin; pnpm + Turborepo; Next.js apps (storefront, admin) as empty shells; Vite+Capacitor shell; shared packages skeleton; TS/ESLint/Prettier/Tailwind config; Vitest + Playwright + SQL-test harness; CI workflow; `.env.example`; docs skeleton (17 docs + ADRs). **Toolchain spike:** Android SDK install + debug APK of the empty shell; local Postgres test run. | Install → lint → typecheck → test → build is green locally and in CI; a debug APK builds; nothing secret is committed                                                                                               |
| **2** Database & backend   | Migrations for R1 tables; reference seeds (wilayas, communes, roles, permissions, transitions); RLS on all tables; Storage policies; command functions (`quote`, `place_order`, `transition_order`, stock adjustments, coupon redemption); Commerce API v1; auth (anonymous guests, customers, staff MFA); generated types                                                            | SQL tests for every function and constraint; RLS matrix tests per role; concurrency/overselling test; idempotency test; security suite S-1…S-9 green; DATABASE_SCHEMA/RELATIONSHIPS/SECURITY_MODEL/API docs updated |
| **3** Design system        | Tokens, typography (Arabic + Latin pairing), colour, spacing, components, forms, tables, navigation, RTL/LTR layouts; 2 visual directions as mock pages                                                                                                                                                                                                                               | **Owner approves the visual direction**; component a11y checks; RTL screenshots                                                                                                                                     |
| **4** Storefront           | Home, navigation, gender sections, categories, collections, listing + search + filters + sort, product page (gallery, variant picker, size chart), cart, checkout (COD), account, order tracking, content/policy pages, SEO (metadata, sitemap, structured data, hreflang)                                                                                                            | Full purchase journey E2E in ar + en on mobile and desktop viewports; Lighthouse/a11y targets met; no critical/major defects                                                                                        |
| **5** Admin                | Staff login + MFA, overview, products/variants/media, inventory (levels, ledger, adjustments, alerts), orders (confirmation flow, statuses, notes, returns/refunds), customers, suppliers (R1 minimal), coupons, shipping rates & carriers, content, staff & roles, settings, audit log, core analytics                                                                               | Permission tests for **every** module and role; admin E2E workflows (§11 of the directive); audit entries verified                                                                                                  |
| **6** Android              | Capacitor config, app identity, icons/splash, navigation & back button, auth, browsing, cart, checkout, tracking, offline/network-error states, App Links, forced-update check, account deletion, release signing setup                                                                                                                                                               | Emulator test matrix passes; same data as the website verified; debug APK → internal testing; AAB built **only after** this gate                                                                                    |
| **7** Integration & QA     | Cross-channel checks (same products, stock, prices, orders); admin changes reflected; privacy; oversell; history integrity; performance                                                                                                                                                                                                                                               | QA report with evidence; zero open critical/major defects                                                                                                                                                           |
| **8** Production readiness | Production Supabase + hosting, migrations, backups, monitoring, error handling, SEO verification, legal pages, deployment + Play submission guides                                                                                                                                                                                                                                    | Go-live checklist signed off by the owner. **Nothing is called "published" until it actually is.**                                                                                                                  |

### 10.2 Release slicing (recommendation — Q30)

- **R1 — Launch in Algeria (COD).** Catalog with variants and translations. Single-location inventory with full ledger. Cart and COD checkout (guest + accounts). Order lifecycle with phone confirmation. Basic returns/refunds. Shipping rates by wilaya and method. Coupons. Content/CMS. Staff RBAC + MFA + audit. Core analytics: sales, orders, AOV, status distribution, cancellation and failed-delivery rates, sales by wilaya/category/gender, low stock, inventory valuation at cost. Android app with the same features. SEO.
- **R2 — Operate and grow.** Purchase orders and receiving. Supplier performance. Gross and net profit with expenses. COD remittance reconciliation. Automatic promotions and campaigns. Wishlists, reviews, size charts. Push notifications. Customer segments and repeat-customer analytics.
- **R3 — Expand.** Online payment gateways (after merchant agreement). Carrier API integrations. Multiple stock locations. International shipping and currencies. Additional locales.

The **database is designed now for all three releases**, so R2/R3 tables arrive as additive migrations, not redesigns.

### 10.3 Effort indication

I won't promise calendar dates. Relative size: Phase 1 **S**, Phase 2 **L**, Phase 3 **M**, Phase 4 **L**, Phase 5 **XL**, Phase 6 **M**, Phase 7 **M**, Phase 8 **M**. The longest external lead times are owner-side: legal review, Google Play account verification and closed testing, delivery-company contracts, domains. Start these early.

---

## 11. Assumptions (to be confirmed or corrected)

1. Single business entity; centrally managed; no supplier self-service portal (per the directive).
2. Prices shown to customers are final prices (tax-inclusive) in DZD.
3. One stock location at launch.
4. Customers mostly use mobile phones on variable-quality networks.
5. Staff use desktop/laptop for the admin dashboard (responsive, but desktop-first for operations).
6. iOS is out of scope (the Capacitor choice keeps it possible later).
7. No existing product data, customer data, or legacy system to migrate. If there is any (spreadsheets, another store), tell me — it changes Phase 2.

---

## 12. What Phase 0 did and did not do

**Did (read-only):** inspected the folder, the toolchain and versions, and network reachability. Looked up published package versions and engine requirements. Listed Supabase organizations/projects (no changes). Checked locale formatting. Wrote this report.

**Did not:** initialize any project, install any dependency, create or modify any Supabase project, run migrations, create any external account or service, or write application code.

## 13. Approval checklist

- [ ] Architecture and ADR-01…17 approved (or changes requested)
- [ ] Monorepo structure (§4) approved
- [ ] Database proposal (§5) approved in principle — details are finalized in Phase 2 after the §8.1 answers
- [ ] Release slicing R1/R2/R3 approved (Q30)
- [ ] GitHub repository: go-ahead to open the creation form (Q29)
- [x] Environment hosts allowed (approved 2026-12-18)
- [ ] §8.1 answers (can follow during Phase 1)
