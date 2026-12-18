# Running the platform locally

Needs Node 24, pnpm 10 and Docker (for the local Supabase stack). Nothing here touches a remote service.

```bash
pnpm install
pnpm dev:setup      # starts local Supabase, resets the database, loads the DEMO store, writes .env.local files
pnpm build && pnpm --filter @fc/storefront start & pnpm --filter @fc/admin start
```

For development with hot reload use `pnpm dev` instead of build + start.

| App   | Link                     |
| ----- | ------------------------ |
| Store | http://localhost:3000/ar |
| Admin | http://localhost:3001    |

## Demo accounts (local demo data only)

| Who      | Email               | Password            |
| -------- | ------------------- | ------------------- |
| Owner    | owner@demo.local    | Demo-Owner-2026!    |
| Customer | customer@demo.local | Demo-Customer-2026! |

The admin always asks for a second step (TOTP). On first sign-in scan the QR code with an
authenticator app (Google Authenticator, Microsoft Authenticator…) and type the 6-digit code.

Demo coupon: `DEMO10` (10 % from 5 000 DA). Everything demo is flagged `store.demo_data` and the
store and admin both show a "demo data" banner.

## Notes

- `pnpm db:demo` only loads into a fresh local database (`supabase db reset` first).
- `.env.local` files hold the local URL and the public anon key only. No service-role key is
  written or needed.
- After changing `.env.local`, rebuild (`NEXT_PUBLIC_*` values are built into the browser code).
- The store allows 3 orders per phone number per day (setting `orders.max_orders_per_phone_per_day`).
