# Aegis — Personal Health OS (MVP)

Aegis is a photo‑first nutrition tracker with health data trends and automation hooks. This repo is a monorepo containing:

- apps/api — Node/Express API (TypeScript) with Prisma/Postgres
- apps/mobile — Expo React Native app (camera/upload, dashboard, confirm flow)
- packages/shared — Shared TypeScript types
- db — Docker Compose for Postgres + Prisma migrations
- workflows/n8n — n8n workflow blueprints for automation

This starter implements the MVP: photo logging → macro suggestion → confirm → save → daily totals.

Quick start

1) Start Postgres

- Requirements: Docker
- Run: `docker compose -f db/docker-compose.yml up -d`

2) API setup

- Copy `apps/api/.env.example` to `.env` and adjust
- Install deps: `npm i`
- Generate DB schema: `npm --workspace apps/api run db:setup`
- Start API: `npm run api`

3) Mobile app (Expo)

- Install Expo CLI: `npm i -g expo`
- Start app: `npm run mobile`
- In the app, set API URL (defaults to `http://localhost:4000`)

4) Try the flow

- In the app, pick a photo → get macro suggestion → edit/confirm → see daily totals

Notes

- Vision/Nutrition providers are pluggable; a mock is used by default. Set API keys to enable Google Vision and Open Food Facts/Nutritionix.
- This is single‑user by default (user_id=1) for quick testing; swap in auth later.
- See `workflows/n8n/` for blueprint JSONs to wire reminders and summaries.

Compliance & Safety

- Wellness app; no diagnostics. Include consent, export/delete flows before public release.
- Encrypt secrets, restrict access, and complete a DPIA for production.
