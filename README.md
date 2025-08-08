# SaaS Switcher (MVP) – CRM→CRM (Salesforce ⇄ HubSpot)

Monorepo with:
- **apps/api** – Node + TypeScript (Express), Prisma (SQLite), simple job runner
- **apps/web** – React + Vite + Tailwind (visual field mapping UI)
- **packages/** – connectors, mapping heuristics, and shared types

## Quick Start

```bash
# 0) Ensure you have Node 18+, pnpm
npm i -g pnpm

# 1) Install
pnpm i

# 2) Copy env and run DB migration (API)
cp apps/api/.env.example apps/api/.env
pnpm --filter api prisma migrate dev
pnpm --filter api prisma db seed

# 3) Dev
pnpm dev  # API: http://localhost:4000, Web: http://localhost:5173
```

### Switch from mocks to real APIs
- Set `USE_MOCK_PROVIDERS=false` in `apps/api/.env`
- Provide `SALESFORCE_*` and `HUBSPOT_*` tokens
- Implement real provider clients in `packages/connectors` (placeholders included)

MIT License.
