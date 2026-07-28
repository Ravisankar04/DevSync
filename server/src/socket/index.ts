import type { Server as HttpServer } from 'node:http';
import { Server } from 'socket.io';
import * as Y from 'yjs';
import { CURSOR_COLORS, SOCKET_EVENTS, type PresenceUser } from '@devsync/shared';
import { env } from '../config/env.js';
import { verifyAccessToken } from '../lib/supabase.js';
import { ensureUserFromSupabase } from '../middleware/auth.js';
import { getProjectAccess } from '../services/access.js';
import { isSupabaseConfigured, isDbConfigured } from '../config/env.js';

type RoomState = {
  doc: Y.Doc;
  users: Map<string, PresenceUser & { socketId: string }>;
};

const rooms = new Map<string, RoomState>();

function getRoom(projectId: string): RoomState {
  let room = rooms.get(projectId);
  if (!room) {
    room = { doc: new Y.Doc(), users: new Map() };
    rooms.set(projectId, room);
  }
  return room;
}

export function createSocketServer(httpServer: HttpServer) {
  const io = new Server(httpServer, {
    cors: {
      origin: env.CLIENT_URL,
      credentials: true,
    },
    transports: ['websocket', 'polling'],
  });

  io.use(async (socket, next) => {
    try {
      if (!isSupabaseConfigured || !isDbConfigured) {
        return next(new Error('Server collaboration not configured'));
      }
      const token =
        (socket.handshake.auth?.token as string | undefined) ||
        (socket.handshake.headers.authorization?.replace('Bearer ', '') as string | undefined);
      if (!token) return next(new Error('Unauthorized'));
      const supabaseUser = await verifyAccessToken(token);
      if (!supabaseUser.email) return next(new Error('Unauthorized'));
      const user = await ensureUserFromSupabase(supabaseUser.id, supabaseUser.email, {
        username: supabaseUser.user_metadata?.user_name,
        avatarUrl: supabaseUser.user_metadata?.avatar_url,
        displayName: supabaseUser.user_metadata?.full_name,
      });
      socket.data.user = user;
      next();
    } catch (err) {
      next(err as Error);
    }
  });

  io.on('connection', (socket) => {
    let currentProjectId: string | null = null;

    socket.on(SOCKET_EVENTS.JOIN_ROOM, async (payload: { projectId: string }, ack?) => {
      try {
        const user = socket.data.user;
        const { role } = await getProjectAccess(payload.projectId, user.id);
        if (currentProjectId) {
          socket.leave(currentProjectId);
        }
        currentProjectId = payload.projectId;
        socket.join(payload.projectId);

        const room = getRoom(payload.projectId);
        const color =
          CURSOR_COLORS[Math.abs(hashString(user.id)) % CURSOR_COLORS.length] ?? CURSOR_COLORS[0];
        const presence: PresenceUser & { socketId: string } = {
          id: user.id,
          username: user.username,
          displayName: user.displayName,
          avatarUrl: user.avatarUrl,
          color,
          role,
          socketId: socket.id,
        };
        room.users.set(socket.id, presence);

        const state = Y.encodeStateAsUpdate(room.doc);
        socket.emit(SOCKET_EVENTS.YJS_SYNC, Buffer.from(state));
        io.to(payload.projectId).emit(
          SOCKET_EVENTS.ROOM_USERS,
          Array.from(room.users.values()).map(({ socketId: _s, ...u }) => u),
        );
        socket.to(payload.projectId).emit(SOCKET_EVENTS.PRESENCE, {
          type: 'join',
          user: presence,
        });
        ack?.({ ok: true, role, color });
      } catch (err) {
        ack?.({ ok: false, error: err instanceof Error ? err.message : 'Join failed' });
      }
    });

    socket.on(SOCKET_EVENTS.YJS_UPDATE, (payload: { projectId: string; update: ArrayBuffer }) => {
      const room = rooms.get(payload.projectId);
      if (!room) return;
      Y.applyUpdate(room.doc, new Uint8Array(payload.update));
      socket.to(payload.projectId).emit(SOCKET_EVENTS.YJS_UPDATE, payload.update);
    });

    socket.on(SOCKET_EVENTS.AWARENESS, (payload: { projectId: string; awareness: unknown }) => {
      socket.to(payload.projectId).emit(SOCKET_EVENTS.AWARENESS, {
        socketId: socket.id,
        awareness: payload.awareness,
      });
    });

    socket.on(SOCKET_EVENTS.TYPING, (payload: { projectId: string; fileId?: string; typing: boolean }) => {
      socket.to(payload.projectId).emit(SOCKET_EVENTS.TYPING, {
        userId: socket.data.user.id,
        username: socket.data.user.username,
        ...payload,
      });
    });

    socket.on(SOCKET_EVENTS.CHAT_MESSAGE, (payload: unknown) => {
      if (!currentProjectId) return;
      io.to(currentProjectId).emit(SOCKET_EVENTS.CHAT_MESSAGE, payload);
    });

    socket.on(SOCKET_EVENTS.CHAT_TYPING, (payload: { typing: boolean }) => {
      if (!currentProjectId) return;
      socket.to(currentProjectId).emit(SOCKET_EVENTS.CHAT_TYPING, {
        userId: socket.data.user.id,
        username: socket.data.user.username,
        typing: payload.typing,
      });
    });

    socket.on(SOCKET_EVENTS.LEAVE_ROOM, () => {
      leaveRoom();
    });

    socket.on('disconnect', () => {
      leaveRoom();
    });

    function leaveRoom() {
      if (!currentProjectId) return;
      const room = rooms.get(currentProjectId);
      if (room) {
        const user = room.users.get(socket.id);
        room.users.delete(socket.id);
        socket.to(currentProjectId).emit(SOCKET_EVENTS.PRESENCE, {
          type: 'leave',
          userId: socket.data.user?.id,
          user,
        });
        io.to(currentProjectId).emit(
          SOCKET_EVENTS.ROOM_USERS,
          Array.from(room.users.values()).map(({ socketId: _s, ...u }) => u),
        );
        if (room.users.size === 0) {
          room.doc.destroy();
          rooms.delete(currentProjectId);
        }
      }
      socket.leave(currentProjectId);
      currentProjectId = null;
    }
  });

  return io;
}

function hashString(value: string): number {
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) {
    hash = (hash << 5) - hash + value.charCodeAt(i);
    hash |= 0;
  }
  return hash;
}
