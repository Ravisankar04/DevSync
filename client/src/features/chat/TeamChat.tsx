import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Send } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { api } from '@/lib/api';
import { formatRelativeTime } from '@/lib/utils';
import { useAuthStore } from '@/stores/auth';
import type { useProjectCollab } from '@/hooks/useProjectCollab';
import { SOCKET_EVENTS } from '@devsync/shared';

type Message = {
  id: string;
  content: string;
  createdAt: string;
  attachmentUrl?: string | null;
  author: { id: string; username: string; displayName?: string | null };
  reads: { userId: string }[];
};

export function TeamChat({
  projectId,
  collab,
}: {
  projectId: string;
  collab: ReturnType<typeof useProjectCollab>;
}) {
  const profile = useAuthStore((s) => s.profile);
  const qc = useQueryClient();
  const [text, setText] = useState('');
  const [typingUsers, setTypingUsers] = useState<string[]>([]);
  const bottomRef = useRef<HTMLDivElement>(null);

  const { data: messages = [] } = useQuery({
    queryKey: ['messages', projectId],
    queryFn: () => api<Message[]>(`/api/projects/${projectId}/messages?pageSize=100`),
  });

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  useEffect(() => {
    const socket = collab.getSocket();
    if (!socket) return;
    const onTyping = (payload: { username: string; typing: boolean; userId: string }) => {
      if (payload.userId === profile?.id) return;
      setTypingUsers((prev) => {
        if (payload.typing) return Array.from(new Set([...prev, payload.username]));
        return prev.filter((u) => u !== payload.username);
      });
    };
    const onMessage = () => qc.invalidateQueries({ queryKey: ['messages', projectId] });
    socket.on(SOCKET_EVENTS.CHAT_TYPING, onTyping);
    socket.on(SOCKET_EVENTS.CHAT_MESSAGE, onMessage);
    return () => {
      socket.off(SOCKET_EVENTS.CHAT_TYPING, onTyping);
      socket.off(SOCKET_EVENTS.CHAT_MESSAGE, onMessage);
    };
  }, [collab, profile?.id, projectId, qc]);

  const send = useMutation({
    mutationFn: () =>
      api<Message>(`/api/projects/${projectId}/messages`, {
        method: 'POST',
        json: { content: text },
      }),
    onSuccess: (message) => {
      setText('');
      qc.invalidateQueries({ queryKey: ['messages', projectId] });
      collab.getSocket()?.emit(SOCKET_EVENTS.CHAT_MESSAGE, message);
      collab.getSocket()?.emit(SOCKET_EVENTS.CHAT_TYPING, { typing: false });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="flex h-full flex-col border-l border-border bg-surface/50">
      <div className="border-b border-border px-3 py-2 font-mono text-[10px] uppercase tracking-[0.16em] text-text-muted">
        Team chat
      </div>
      <div className="flex-1 space-y-3 overflow-auto p-3">
        {messages.map((m) => (
          <div key={m.id} className="text-sm">
            <div className="flex items-baseline gap-2">
              <span className="font-medium text-accent">{m.author.displayName ?? m.author.username}</span>
              <span className="font-mono text-[10px] text-text-muted">
                {formatRelativeTime(m.createdAt)}
              </span>
            </div>
            <p className="mt-0.5 whitespace-pre-wrap text-text-muted">{m.content}</p>
            {m.attachmentUrl ? (
              <a
                href={m.attachmentUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-1 block text-xs text-accent underline"
              >
                Attachment
              </a>
            ) : null}
            <p className="mt-1 font-mono text-[9px] text-text-muted">
              Read by {m.reads.length}
            </p>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>
      {typingUsers.length ? (
        <p className="px-3 pb-1 font-mono text-[10px] text-text-muted">
          {typingUsers.join(', ')} typing…
        </p>
      ) : null}
      <form
        className="flex gap-2 border-t border-border p-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (!text.trim()) return;
          send.mutate();
        }}
      >
        <input
          className="h-9 flex-1 rounded-md border border-border bg-bg px-2 text-sm"
          placeholder="Message… use emoji ✨"
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            collab.getSocket()?.emit(SOCKET_EVENTS.CHAT_TYPING, { typing: true });
          }}
          aria-label="Chat message"
        />
        <button
          type="submit"
          className="flex size-9 items-center justify-center rounded-md bg-accent text-bg"
          aria-label="Send"
        >
          <Send className="size-4" />
        </button>
      </form>
    </div>
  );
}
