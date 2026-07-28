import { Link, Outlet, useNavigate, useRouterState } from '@tanstack/react-router';
import {
  Bell,
  FolderKanban,
  LogOut,
  Search,
  Settings,
  Star,
  User,
} from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/stores/auth';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';

const nav = [
  { to: '/dashboard', label: 'Projects', icon: FolderKanban },
  { to: '/dashboard/starred', label: 'Starred', icon: Star },
  { to: '/dashboard/notifications', label: 'Notifications', icon: Bell },
  { to: '/dashboard/search', label: 'Search', icon: Search },
  { to: '/dashboard/profile', label: 'Profile', icon: User },
  { to: '/dashboard/settings', label: 'Settings', icon: Settings },
];

export function AppShell() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const profile = useAuthStore((s) => s.profile);
  const signOut = useAuthStore((s) => s.signOut);
  const navigate = useNavigate();

  const { data: notifications } = useQuery({
    queryKey: ['notifications'],
    queryFn: () =>
      api<{ items: unknown[]; unread: number }>('/api/notifications?pageSize=5'),
    refetchInterval: 30_000,
  });

  return (
    <div className="flex min-h-screen bg-bg">
      <aside className="hidden w-64 shrink-0 border-r border-border bg-surface/60 md:flex md:flex-col">
        <div className="flex h-16 items-center border-b border-border px-5">
          <Link to="/" className="font-display text-lg font-bold">
            Dev<span className="text-accent">Sync</span>
          </Link>
        </div>
        <nav className="flex flex-1 flex-col gap-1 p-3" aria-label="Dashboard">
          {nav.map((item) => {
            const active =
              item.to === '/dashboard'
                ? pathname === '/dashboard'
                : pathname.startsWith(item.to);
            return (
              <Link
                key={item.to}
                to={item.to}
                className={cn(
                  'flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors',
                  active
                    ? 'bg-accent/10 text-accent'
                    : 'text-text-muted hover:bg-surface-raised hover:text-text',
                )}
              >
                <item.icon className="size-4" />
                <span className="flex-1">{item.label}</span>
                {item.to === '/dashboard/notifications' && notifications?.unread ? (
                  <span className="rounded-sm bg-accent px-1.5 font-mono text-[10px] text-bg">
                    {notifications.unread}
                  </span>
                ) : null}
              </Link>
            );
          })}
        </nav>
        <div className="border-t border-border p-4">
          <div className="mb-3 flex items-center gap-3">
            <div className="flex size-9 items-center justify-center rounded-md bg-accent/15 font-mono text-xs text-accent">
              {(profile?.username ?? 'U').slice(0, 2).toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{profile?.displayName ?? profile?.username}</p>
              <p className="truncate font-mono text-[10px] text-text-muted">{profile?.email}</p>
            </div>
          </div>
          <Button
            variant="ghost"
            className="w-full justify-start"
            onClick={async () => {
              await signOut();
              navigate({ to: '/' });
            }}
          >
            <LogOut className="size-4" /> Sign out
          </Button>
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 items-center justify-between border-b border-border px-4 md:hidden">
          <Link to="/" className="font-display font-bold">
            Dev<span className="text-accent">Sync</span>
          </Link>
          <Link to="/dashboard/search" aria-label="Search">
            <Search className="size-5" />
          </Link>
        </header>
        <main className="flex-1 overflow-auto p-4 md:p-8">
          <Outlet />
        </main>
        <nav
          className="grid grid-cols-4 border-t border-border bg-surface md:hidden"
          aria-label="Mobile"
        >
          {nav.slice(0, 4).map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="flex flex-col items-center gap-1 py-2 text-[10px] text-text-muted"
            >
              <item.icon className="size-4" />
              {item.label}
            </Link>
          ))}
        </nav>
      </div>
    </div>
  );
}

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-accent">Workspace</p>
        <h1 className="mt-1 font-display text-3xl font-bold md:text-4xl">{title}</h1>
        {description ? <p className="mt-2 text-text-muted">{description}</p> : null}
      </div>
      {actions}
    </div>
  );
}

export function ProjectCardSkeleton() {
  return (
    <div className="border border-border p-5">
      <Skeleton className="h-5 w-1/2" />
      <Skeleton className="mt-3 h-4 w-full" />
      <Skeleton className="mt-2 h-4 w-2/3" />
    </div>
  );
}
