import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { Archive, Copy, Plus, Star, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { PageHeader, ProjectCardSkeleton } from '@/components/layout/AppShell';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { api } from '@/lib/api';
import { formatRelativeTime } from '@/lib/utils';

type Project = {
  id: string;
  name: string;
  description?: string | null;
  language: string;
  updatedAt: string;
  lastOpenedAt: string;
  isStarred?: boolean;
  roomCode: string;
  _count?: { members: number; files: number };
  owner?: { username: string };
};

export function DashboardProjectsPage({ filter = 'all' }: { filter?: string }) {
  const [q, setQ] = useState('');
  const [creating, setCreating] = useState(false);
  const [joining, setJoining] = useState(false);
  const [roomCode, setRoomCode] = useState('');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const qc = useQueryClient();

  const { data, isLoading, error } = useQuery({
    queryKey: ['projects', filter, q],
    queryFn: () =>
      api<Project[]>(
        `/api/projects?filter=${filter}&q=${encodeURIComponent(q)}&pageSize=50`,
      ),
  });

  const createMutation = useMutation({
    mutationFn: () =>
      api<Project>('/api/projects', {
        method: 'POST',
        json: { name, description, language: 'typescript' },
      }),
    onSuccess: (project) => {
      toast.success('Project created');
      setCreating(false);
      setName('');
      setDescription('');
      qc.invalidateQueries({ queryKey: ['projects'] });
      window.location.href = `/project/${project.id}`;
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const action = useMutation({
    mutationFn: async ({
      id,
      type,
    }: {
      id: string;
      type: 'star' | 'unstar' | 'duplicate' | 'delete' | 'archive';
    }) => {
      if (type === 'star') return api(`/api/projects/${id}/star`, { method: 'POST' });
      if (type === 'unstar') return api(`/api/projects/${id}/star`, { method: 'DELETE' });
      if (type === 'duplicate') return api(`/api/projects/${id}/duplicate`, { method: 'POST' });
      if (type === 'archive') return api(`/api/projects/${id}/archive`, { method: 'POST' });
      return api(`/api/projects/${id}`, { method: 'DELETE' });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['projects'] });
      toast.success('Updated');
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const title = useMemo(() => {
    if (filter === 'starred') return 'Starred projects';
    if (filter === 'shared') return 'Shared with me';
    if (filter === 'recent') return 'Recent projects';
    return 'My projects';
  }, [filter]);

  return (
    <div>
      <PageHeader
        title={title}
        description="Create, open, and manage collaborative workspaces."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => setJoining(true)}>
              Join room
            </Button>
            <Button onClick={() => setCreating(true)}>
              <Plus className="size-4" /> New project
            </Button>
          </div>
        }
      />

      <div className="mb-6 max-w-md">
        <Input
          placeholder="Search projects…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          aria-label="Search projects"
        />
      </div>

      {joining ? (
        <form
          className="mb-8 max-w-lg space-y-3 border border-border bg-surface p-5"
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              const res = await api<{ projectId: string }>(`/api/projects/join/${roomCode}`, {
                method: 'POST',
              });
              toast.success('Joined room');
              window.location.href = `/project/${res.projectId}`;
            } catch (err) {
              toast.error(err instanceof Error ? err.message : 'Join failed');
            }
          }}
        >
          <h2 className="font-display text-xl">Join collaboration room</h2>
          <Input
            label="Room code"
            required
            value={roomCode}
            onChange={(e) => setRoomCode(e.target.value)}
          />
          <div className="flex gap-2">
            <Button type="submit">Join</Button>
            <Button type="button" variant="ghost" onClick={() => setJoining(false)}>
              Cancel
            </Button>
          </div>
        </form>
      ) : null}

      {creating ? (
        <form
          className="mb-8 max-w-lg space-y-3 border border-border bg-surface p-5"
          onSubmit={(e) => {
            e.preventDefault();
            createMutation.mutate();
          }}
        >
          <h2 className="font-display text-xl">Create project</h2>
          <Input label="Name" required value={name} onChange={(e) => setName(e.target.value)} />
          <Input
            label="Description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
          <div className="flex gap-2">
            <Button type="submit" loading={createMutation.isPending}>
              Create
            </Button>
            <Button type="button" variant="ghost" onClick={() => setCreating(false)}>
              Cancel
            </Button>
          </div>
        </form>
      ) : null}

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <ProjectCardSkeleton key={i} />
          ))}
        </div>
      ) : error ? (
        <p className="text-danger" role="alert">
          {(error as Error).message}
        </p>
      ) : !data?.length ? (
        <div className="border border-dashed border-border p-12 text-center">
          <p className="font-display text-2xl">No projects yet</p>
          <p className="mt-2 text-text-muted">Create your first collaborative workspace.</p>
          <Button className="mt-6" onClick={() => setCreating(true)}>
            <Plus className="size-4" /> Create project
          </Button>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {data.map((p) => (
            <article
              key={p.id}
              className="group flex flex-col border border-border bg-surface/40 p-5 transition-colors hover:border-accent/50 hover:bg-surface"
            >
              <div className="flex items-start justify-between gap-3">
                <Link to="/project/$projectId" params={{ projectId: p.id }} className="min-w-0">
                  <h2 className="truncate font-display text-xl font-semibold group-hover:text-accent">
                    {p.name}
                  </h2>
                </Link>
                <button
                  type="button"
                  aria-label={p.isStarred ? 'Unstar' : 'Star'}
                  onClick={() =>
                    action.mutate({ id: p.id, type: p.isStarred ? 'unstar' : 'star' })
                  }
                >
                  <Star
                    className={
                      p.isStarred ? 'size-4 fill-warning text-warning' : 'size-4 text-text-muted'
                    }
                  />
                </button>
              </div>
              <p className="mt-2 line-clamp-2 flex-1 text-sm text-text-muted">
                {p.description || 'No description'}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Badge>{p.language}</Badge>
                <Badge tone="accent">{p._count?.members ?? 1} members</Badge>
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-border pt-3">
                <span className="font-mono text-[10px] text-text-muted">
                  {formatRelativeTime(p.updatedAt)}
                </span>
                <div className="flex gap-1">
                  <button
                    type="button"
                    className="p-1.5 text-text-muted hover:text-text"
                    aria-label="Duplicate"
                    onClick={() => action.mutate({ id: p.id, type: 'duplicate' })}
                  >
                    <Copy className="size-3.5" />
                  </button>
                  <button
                    type="button"
                    className="p-1.5 text-text-muted hover:text-text"
                    aria-label="Archive"
                    onClick={() => action.mutate({ id: p.id, type: 'archive' })}
                  >
                    <Archive className="size-3.5" />
                  </button>
                  <button
                    type="button"
                    className="p-1.5 text-text-muted hover:text-danger"
                    aria-label="Delete"
                    onClick={() => {
                      if (confirm('Delete this project?')) {
                        action.mutate({ id: p.id, type: 'delete' });
                      }
                    }}
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
