# API Documentation

Base URL: `http://localhost:3001`

All JSON responses:

```json
{ "success": true, "data": {}, "meta": { "page": 1, "pageSize": 20, "total": 0 } }
```

or

```json
{ "success": false, "error": { "code": "UNAUTHORIZED", "message": "..." } }
```

Authenticated routes require `Authorization: Bearer <supabase_access_token>`.

## Health

`GET /health`

## Users

- `GET /api/users/me`
- `PATCH /api/users/me`
- `DELETE /api/users/me`
- `GET /api/users/me/export`
- `GET /api/users/:username`

## Projects

- `GET /api/projects?filter=all|owned|shared|starred|recent|archived&q=`
- `POST /api/projects`
- `GET /api/projects/:id`
- `PATCH /api/projects/:id`
- `DELETE /api/projects/:id`
- `POST /api/projects/:id/duplicate`
- `POST /api/projects/:id/star`
- `DELETE /api/projects/:id/star`
- `POST /api/projects/:id/archive`
- `POST /api/projects/join/:roomCode`

## Files

- `GET /api/projects/:projectId/files`
- `POST /api/projects/:projectId/files`
- `GET /api/projects/:projectId/files/:fileId`
- `PATCH /api/projects/:projectId/files/:fileId`
- `DELETE /api/projects/:projectId/files/:fileId`
- `POST /api/projects/:projectId/files/folders`
- `GET /api/projects/:projectId/files/:fileId/versions`
- `POST /api/projects/:projectId/files/:fileId/versions/:versionId/restore`

## Messages / Comments / Invites / Notifications / Search / AI / Execute

See route modules under `server/src/routes/` for request schemas (Zod) and pagination.

## Socket.IO events

Defined in `@devsync/shared` as `SOCKET_EVENTS` (`room:join`, `yjs:update`, `awareness:update`, `chat:message`, …).
