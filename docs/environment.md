# Environment Variables

Copy `.env.example` to `.env`.

| Variable | Used by | Required for |
|----------|---------|--------------|
| `DATABASE_URL` / `DIRECT_URL` | Prisma | Persist projects/files |
| `SUPABASE_URL` | Server | Auth verify |
| `SUPABASE_ANON_KEY` | Server | Auth verify |
| `SUPABASE_SERVICE_ROLE_KEY` | Server | Admin ops / storage |
| `VITE_SUPABASE_URL` | Client | Auth UI |
| `VITE_SUPABASE_ANON_KEY` | Client | Auth UI |
| `CLIENT_URL` | Server | CORS / CSRF |
| `PORT` | Server | Listen port |
| `OPENROUTER_API_KEY` | Server | AI assistant |
| `OPENROUTER_MODEL` | Server | Model id |
| `PISTON_API_URL` | Server | Code execution |
| `VITE_API_URL` | Client | API base (empty = same origin / proxy) |
| `VITE_WS_URL` | Client | Socket.IO origin |

Never commit real secrets. Never expose service role or OpenRouter keys to the client.
