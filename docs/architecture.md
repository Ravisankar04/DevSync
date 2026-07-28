# Architecture

```
Client (Vercel)
  TanStack Router / Query / Zustand
  Monaco + Yjs (y-monaco)
  Socket.IO client
        | REST + WS
Server (Railway)
  Express REST API (Zod validation, rate limits, RBAC)
  Socket.IO rooms + Yjs document map
  OpenRouter SSE proxy
  Piston execution proxy
        |
Supabase
  Auth (JWT) · Postgres · Storage
```

## Collaboration

Each project room holds an in-memory `Y.Doc`. Clients join via Socket.IO after JWT verification. Document updates are applied server-side and broadcast. Awareness payloads carry cursor positions for live carets.

## Auth

Supabase issues JWTs. The API verifies tokens with the anon client, upserts a Prisma `User` from the Supabase identity, and enforces project roles (`OWNER` / `EDITOR` / `VIEWER`).

## Security

Helmet, CORS allowlist, rate limiting, CSRF origin checks, Zod validation, Prisma parameterized queries, secrets only on the server.
