# Deployment Guide

> **Status:** Local development only · **Finalized in:** Phase 8 · Detailed design: [PHASE_0_DISCOVERY_REPORT.md](PHASE_0_DISCOVERY_REPORT.md)

## Environments

| Environment | Database                                        | Web hosting                                            | Purpose            |
| ----------- | ----------------------------------------------- | ------------------------------------------------------ | ------------------ |
| Local       | `supabase start` (Docker)                       | `pnpm dev`                                             | Development, tests |
| Staging     | Dedicated Supabase project                      | Preview deployments                                    | Owner review, QA   |
| Production  | Dedicated Supabase project (paid plan, backups) | Production deployments (storefront and admin separate) | Customers          |

No staging or production environment exists yet. Hosting choice is subject to the legal review (Q26).

## Local setup

```bash
nvm use            # Node 24
corepack enable    # pnpm 10.28 from packageManager
pnpm install
pnpm build
pnpm dev           # storefront :3000, admin :3001, mobile :5173
pnpm db:start      # needs Docker
```

Copy each `apps/*/.env.example` to `.env.local` and fill values. Never commit real values.

## Production rules (Phase 8)

Migrations applied through the CLI/CI only · environment variables set in the hosting dashboards · service-role key only on admin server/workers · backups and monitoring verified before launch · nothing called "published" until it is.
