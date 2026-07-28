# Database Schema

Prisma models (see `prisma/schema.prisma`):

- **User** — linked to Supabase via `supabaseId`
- **Project** / **ProjectMember** — ownership + RBAC
- **Folder** / **File** — nested tree via `parentId` / `folderId`
- **FileVersion** — automatic checkpoints on content change
- **Message** / **MessageRead** — team chat
- **Comment** / **CommentReply** — line comments
- **Notification** — realtime-ready notification rows
- **Invite** — email invites with token expiry
- **StarredProject**, **Session**, **AuditLog**, **RecentSearch**

Relationships are normalized with cascading deletes on project ownership trees.
