import { useEffect, useRef } from 'react';
import { io, type Socket } from 'socket.io-client';
import * as Y from 'yjs';
import { SOCKET_EVENTS, type PresenceUser } from '@devsync/shared';
import { getAccessToken } from '@/lib/supabase';

const WS_URL = import.meta.env.VITE_WS_URL ?? '';

export type CollabHandles = {
  socket: Socket;
  doc: Y.Doc;
  ytext: Y.Text;
};

export function useProjectCollab(
  projectId: string,
  fileId: string | null,
  onUsers: (users: PresenceUser[]) => void,
) {
  const socketRef = useRef<Socket | null>(null);
  const docRef = useRef<Y.Doc | null>(null);
  const ytextRef = useRef<Y.Text | null>(null);

  useEffect(() => {
    let cancelled = false;
    const doc = new Y.Doc();
    docRef.current = doc;

    (async () => {
      const token = await getAccessToken();
      if (!token || cancelled) return;
      const socket = io(WS_URL || undefined, {
        auth: { token },
        transports: ['websocket', 'polling'],
        reconnection: true,
        reconnectionAttempts: Infinity,
      });
      socketRef.current = socket;

      socket.on('connect', () => {
        socket.emit(SOCKET_EVENTS.JOIN_ROOM, { projectId });
      });

      socket.on(SOCKET_EVENTS.ROOM_USERS, (users: PresenceUser[]) => onUsers(users));

      socket.on(SOCKET_EVENTS.YJS_SYNC, (update: ArrayBuffer) => {
        Y.applyUpdate(doc, new Uint8Array(update));
      });

      socket.on(SOCKET_EVENTS.YJS_UPDATE, (update: ArrayBuffer) => {
        Y.applyUpdate(doc, new Uint8Array(update), 'remote');
      });

      doc.on('update', (update: Uint8Array, origin: unknown) => {
        if (origin === 'remote') return;
        socket.emit(SOCKET_EVENTS.YJS_UPDATE, {
          projectId,
          update,
        });
      });
    })();

    return () => {
      cancelled = true;
      socketRef.current?.emit(SOCKET_EVENTS.LEAVE_ROOM);
      socketRef.current?.disconnect();
      doc.destroy();
      socketRef.current = null;
      docRef.current = null;
    };
  }, [projectId, onUsers]);

  useEffect(() => {
    const doc = docRef.current;
    if (!doc || !fileId) {
      ytextRef.current = null;
      return;
    }
    ytextRef.current = doc.getText(`file:${fileId}`);
  }, [fileId]);

  return {
    getSocket: () => socketRef.current,
    getDoc: () => docRef.current,
    getYText: () => ytextRef.current,
  };
}
