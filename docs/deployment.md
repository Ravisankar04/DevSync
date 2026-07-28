# Deployment Guide

## Supabase

1. Create a project.
2. Enable Email, Google, and GitHub auth providers.
3. Copy URL + anon + service role keys.
4. Point Prisma at the Postgres connection string (`DATABASE_URL` with pooler, `DIRECT_URL` without).
5. Run `npx prisma db push`.

## Backend (Railway)

1. Create a new service from this repo.
2. Root / start: `npm run build -w shared && npm run build -w server && npm run start -w server`
3. Set all server env vars from `.env.example`.
4. Set `CLIENT_URL` to your Vercel domain.

## Frontend (Vercel)

1. Import the repo; set **Root Directory** to `client` (or build from root with `npm run build -w client`).
2. Output: `client/dist`
3. Set `VITE_SUPABASE_*` and `VITE_API_URL` / `VITE_WS_URL` to the Railway public URL.

## CI

GitHub Actions (`.github/workflows/ci.yml`) installs, generates Prisma client, typechecks, tests, and builds.
