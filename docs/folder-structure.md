# Folder Structure

```
client/src
  components/   UI, motion, layout, error boundary
  features/     landing, auth, dashboard, editor, chat, ai
  hooks/        collaboration hook
  lib/          api, supabase, motion, utils
  routes via router.tsx
  stores/       auth + editor zustand
  styles/       design tokens (Tailwind v4 @theme)

server/src
  config/       env
  lib/          prisma, supabase, http helpers
  middleware/   auth, security
  routes/       REST modules
  services/     RBAC access
  socket/       Yjs rooms

shared/src      Zod contracts + socket event constants
prisma/         schema.prisma
docs/           product engineering docs
tests/          shared test helpers
```
