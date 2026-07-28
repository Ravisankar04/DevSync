import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { PageHeader } from '@/components/layout/AppShell';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { api } from '@/lib/api';
import { formatRelativeTime } from '@/lib/utils';

type Notification = {
  id: string;
  title: string;
  body: string;
  read: boolean;
  createdAt: string;
  type: string;
  project?: { id: string; name: string } | null;
};

export function NotificationsPage() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ['notifications'],
    queryFn: () =>
      api<{ items: Notification[]; unread: number }>('/api/notifications?pageSize=50'),
  });

  const markAll = useMutation({
    mutationFn: () => api('/api/notifications/read-all', { method: 'POST' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['notifications'] }),
  });

  const markOne = useMutation({
    mutationFn: (id: string) => api(`/api/notifications/${id}/read`, { method: 'PATCH' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['notifications'] }),
  });

  return (
    <div>
      <PageHeader
        title="Notifications"
        description="Project activity, invites, comments, and AI events."
        actions={
          <Button variant="outline" onClick={() => markAll.mutate()} loading={markAll.isPending}>
            Mark all read
          </Button>
        }
      />
      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-20 w-full" />
          ))}
        </div>
      ) : !data?.items.length ? (
        <p className="text-text-muted">You're all caught up.</p>
      ) : (
        <ul className="divide-y divide-border border border-border">
          {data.items.map((n) => (
            <li
              key={n.id}
              className={`flex items-start justify-between gap-4 p-4 ${n.read ? 'bg-bg' : 'bg-accent/5'}`}
            >
              <div>
                <p className="font-medium">{n.title}</p>
                <p className="text-sm text-text-muted">{n.body}</p>
                <p className="mt-1 font-mono text-[10px] text-text-muted">
                  {n.type} · {formatRelativeTime(n.createdAt)}
                  {n.project ? ` · ${n.project.name}` : ''}
                </p>
              </div>
              {!n.read ? (
                <Button size="sm" variant="ghost" onClick={() => markOne.mutate(n.id)}>
                  Mark read
                </Button>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
