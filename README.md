# DevSync

Production-grade real-time collaborative code editor — AI-assisted, Monaco-powered, Socket.IO + Yjs sync.

## Stack

- **Client:** React, TypeScript, Vite, Tailwind CSS, TanStack Router/Query, Zustand, Framer Motion, Monaco
- **Server:** Node.js, Express, Socket.IO, Yjs
- **Data/Auth:** PostgreSQL (Prisma), Supabase Auth & Storage
- **AI:** OpenRouter (server-proxied streaming)
- **Execution:** Piston API (server-proxied)
- **Deploy:** Vercel (client) · Railway (server) · Supabase (DB)

## Monorepo layout

```
client/     Vite React app
server/     Express + Socket.IO API
shared/     Zod schemas & shared types
prisma/     Database schema
docs/       Architecture, API, deploy guides
tests/      Cross-cutting test utilities
public/     Static assets
```

## Quick start

1. Copy `.env.example` → `.env` and fill Supabase + OpenRouter values.
2. `npm install`
3. `npx prisma db push` (requires `DATABASE_URL`)
4. `npm run dev` — client on `:5173`, API on `:3001`

Without Supabase/DB keys the marketing site still runs; authenticated APIs return clear `*_NOT_CONFIGURED` errors.

## Scripts

| Command | Description |
|--------|-------------|
| `npm run dev` | Client + server |
| `npm run build` | Build all packages |
| `npm run typecheck` | Strict TS across workspaces |
| `npm test` | Unit/API tests |
| `npm run db:push` | Push Prisma schema |

## Documentation

- [Architecture](docs/architecture.md)
- [API](docs/api.md)
- [Database](docs/database.md)
- [Environment](docs/environment.md)
- [Deployment](docs/deployment.md)
- [Features](docs/features.md)
- [Folder structure](docs/folder-structure.md)

## License

MIT
