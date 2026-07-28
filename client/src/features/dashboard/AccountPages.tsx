import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { PageHeader } from '@/components/layout/AppShell';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { api } from '@/lib/api';
import { useAuthStore } from '@/stores/auth';

export function ProfilePage() {
  const profile = useAuthStore((s) => s.profile);
  const refresh = useAuthStore((s) => s.refreshProfile);
  const [username, setUsername] = useState(profile?.username ?? '');
  const [displayName, setDisplayName] = useState(profile?.displayName ?? '');
  const [bio, setBio] = useState(profile?.bio ?? '');

  const save = useMutation({
    mutationFn: () =>
      api('/api/users/me', {
        method: 'PATCH',
        json: { username, displayName, bio },
      }),
    onSuccess: async () => {
      await refresh();
      toast.success('Profile updated');
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="max-w-xl">
      <PageHeader title="Profile" description="Your public identity across DevSync." />
      <div className="mb-8 flex items-center gap-4 border border-border bg-surface p-5">
        <div className="flex size-16 items-center justify-center rounded-md bg-accent/15 font-display text-2xl text-accent">
          {(profile?.username ?? 'U').slice(0, 2).toUpperCase()}
        </div>
        <div>
          <p className="font-display text-xl">{profile?.displayName ?? profile?.username}</p>
          <p className="text-sm text-text-muted">{profile?.email}</p>
          <p className="mt-1 font-mono text-[10px] text-text-muted">
            {profile?.stats?.projects ?? 0} projects · {profile?.stats?.collaborations ?? 0}{' '}
            collaborations
          </p>
        </div>
      </div>
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          save.mutate();
        }}
      >
        <Input label="Username" value={username} onChange={(e) => setUsername(e.target.value)} />
        <Input
          label="Display name"
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
        />
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="font-medium">Bio</span>
          <textarea
            className="min-h-28 rounded-md border border-border bg-surface px-3 py-2 text-text"
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            maxLength={500}
          />
        </label>
        <Button type="submit" loading={save.isPending}>
          Save profile
        </Button>
      </form>
    </div>
  );
}

export function SettingsPage() {
  const profile = useAuthStore((s) => s.profile);
  const refresh = useAuthStore((s) => s.refreshProfile);
  const qc = useQueryClient();
  const [theme, setTheme] = useState(profile?.theme ?? 'dark');

  const save = useMutation({
    mutationFn: () => api('/api/users/me', { method: 'PATCH', json: { theme } }),
    onSuccess: async () => {
      await refresh();
      toast.success('Settings saved');
    },
  });

  const exportData = useMutation({
    mutationFn: () => api<unknown>('/api/users/me/export'),
    onSuccess: (data) => {
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'devsync-export.json';
      a.click();
      URL.revokeObjectURL(url);
      toast.success('Export downloaded');
    },
  });

  const deleteAccount = useMutation({
    mutationFn: () => api('/api/users/me', { method: 'DELETE' }),
    onSuccess: () => {
      toast.success('Account scheduled for deletion');
      qc.clear();
    },
  });

  return (
    <div className="max-w-xl space-y-10">
      <PageHeader title="Settings" description="Theme, privacy, and account controls." />
      <section className="space-y-4 border border-border p-5">
        <h2 className="font-display text-xl">Appearance</h2>
        <label className="flex flex-col gap-1.5 text-sm">
          <span>Theme</span>
          <select
            className="h-11 rounded-md border border-border bg-surface px-3"
            value={theme}
            onChange={(e) => setTheme(e.target.value)}
          >
            <option value="dark">Dark</option>
            <option value="light">Light</option>
          </select>
        </label>
        <Button onClick={() => save.mutate()} loading={save.isPending}>
          Save
        </Button>
      </section>
      <section className="space-y-4 border border-border p-5">
        <h2 className="font-display text-xl">Keyboard shortcuts</h2>
        <ul className="space-y-2 font-mono text-xs text-text-muted">
          <li>Ctrl/Cmd + S — Save file</li>
          <li>Ctrl/Cmd + P — Quick open</li>
          <li>Ctrl/Cmd + Enter — Run code</li>
          <li>Ctrl/Cmd + Shift + A — Toggle AI</li>
        </ul>
      </section>
      <section className="space-y-4 border border-border p-5">
        <h2 className="font-display text-xl">Privacy & account</h2>
        <Button variant="outline" onClick={() => exportData.mutate()} loading={exportData.isPending}>
          Export my data
        </Button>
        <Button
          variant="danger"
          onClick={() => {
            if (confirm('Permanently delete your account?')) deleteAccount.mutate();
          }}
          loading={deleteAccount.isPending}
        >
          Delete account
        </Button>
      </section>
    </div>
  );
}

export function SearchPage() {
  const [q, setQ] = useState('');
  const [submitted, setSubmitted] = useState('');
  const { data, isFetching } = useQuery({
    queryKey: ['search', submitted],
    enabled: Boolean(submitted),
    queryFn: () =>
      api<{
        projects: { id: string; name: string }[];
        files: { id: string; name: string; path: string; projectId: string }[];
        users: { id: string; username: string }[];
        messages: { id: string; content: string }[];
      }>(`/api/search?q=${encodeURIComponent(submitted)}`),
  });

  const { data: recent } = useQuery({
    queryKey: ['search-recent'],
    queryFn: () => api<{ id: string; query: string }[]>('/api/search/recent'),
  });

  return (
    <div className="max-w-3xl">
      <PageHeader title="Search" description="Find projects, files, users, and messages." />
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          setSubmitted(q.trim());
        }}
      >
        <Input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search DevSync…"
          aria-label="Global search"
        />
        <Button type="submit" loading={isFetching}>
          Search
        </Button>
      </form>
      {!submitted && recent?.length ? (
        <div className="mt-6">
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-text-muted">
            Recent
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {recent.map((r) => (
              <button
                key={r.id}
                type="button"
                className="border border-border px-3 py-1 text-sm text-text-muted hover:text-accent"
                onClick={() => {
                  setQ(r.query);
                  setSubmitted(r.query);
                }}
              >
                {r.query}
              </button>
            ))}
          </div>
        </div>
      ) : null}
      {data ? (
        <div className="mt-8 space-y-6">
          {(
            [
              ['Projects', data.projects.map((p) => ({ id: p.id, label: p.name }))],
              ['Files', data.files.map((f) => ({ id: f.id, label: `${f.path}` }))],
              ['Users', data.users.map((u) => ({ id: u.id, label: u.username }))],
              ['Messages', data.messages.map((m) => ({ id: m.id, label: m.content.slice(0, 80) }))],
            ] as const
          ).map(([title, items]) => (
            <section key={title}>
              <h2 className="font-display text-xl">{title}</h2>
              {!items.length ? (
                <p className="mt-2 text-sm text-text-muted">No results</p>
              ) : (
                <ul className="mt-2 divide-y divide-border border border-border">
                  {items.map((i) => (
                    <li key={i.id} className="px-4 py-3 text-sm">
                      {i.label}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>
      ) : null}
    </div>
  );
}
