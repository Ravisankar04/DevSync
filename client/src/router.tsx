import {
  Outlet,
  createRootRoute,
  createRoute,
  createRouter,
  redirect,
} from '@tanstack/react-router';
import { lazy, Suspense } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { Skeleton } from '@/components/ui/Skeleton';
import {
  ForgotPasswordPage,
  ResetPasswordPage,
  SignInPage,
  SignUpPage,
} from '@/features/auth/AuthPages';
import { NotificationsPage } from '@/features/dashboard/NotificationsPage';
import {
  ProfilePage,
  SearchPage,
  SettingsPage,
} from '@/features/dashboard/AccountPages';
import { DashboardProjectsPage } from '@/features/dashboard/ProjectsPage';
import { LandingPage } from '@/features/landing/LandingPage';
import { useAuthStore } from '@/stores/auth';

const ProjectIdePage = lazy(() =>
  import('@/features/editor/ProjectIdePage').then((m) => ({ default: m.ProjectIdePage })),
);

function requireAuth() {
  const { session, initialized } = useAuthStore.getState();
  if (!initialized) return;
  if (!session) {
    throw redirect({ to: '/auth/sign-in' });
  }
}

function RootComponent() {
  return (
    <ErrorBoundary>
      <Outlet />
    </ErrorBoundary>
  );
}

const rootRoute = createRootRoute({
  component: RootComponent,
});

const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  component: LandingPage,
});

const signInRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/auth/sign-in',
  component: SignInPage,
});

const signUpRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/auth/sign-up',
  component: SignUpPage,
});

const forgotRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/auth/forgot-password',
  component: ForgotPasswordPage,
});

const resetRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/auth/reset-password',
  component: ResetPasswordPage,
});

const docsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/docs',
  component: DocsPage,
});

const appRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/dashboard',
  component: AppShell,
  beforeLoad: () => {
    requireAuth();
  },
});

const dashboardIndex = createRoute({
  getParentRoute: () => appRoute,
  path: '/',
  component: () => <DashboardProjectsPage filter="all" />,
});

const dashboardStarred = createRoute({
  getParentRoute: () => appRoute,
  path: '/starred',
  component: () => <DashboardProjectsPage filter="starred" />,
});

const dashboardNotifications = createRoute({
  getParentRoute: () => appRoute,
  path: '/notifications',
  component: NotificationsPage,
});

const dashboardSearch = createRoute({
  getParentRoute: () => appRoute,
  path: '/search',
  component: SearchPage,
});

const dashboardProfile = createRoute({
  getParentRoute: () => appRoute,
  path: '/profile',
  component: ProfilePage,
});

const dashboardSettings = createRoute({
  getParentRoute: () => appRoute,
  path: '/settings',
  component: SettingsPage,
});

const projectRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/project/$projectId',
  beforeLoad: () => {
    requireAuth();
  },
  component: function ProjectRoute() {
    const { projectId } = projectRoute.useParams();
    return (
      <Suspense
        fallback={
          <div className="flex h-screen items-center justify-center">
            <Skeleton className="h-10 w-48" />
          </div>
        }
      >
        <ProjectIdePage projectId={projectId} />
      </Suspense>
    );
  },
});

function DocsPage() {
  return (
    <div className="min-h-screen bg-bg">
      <div className="mx-auto max-w-3xl px-4 py-16">
        <a href="/" className="font-display text-xl font-bold">
          Dev<span className="text-accent">Sync</span>
        </a>
        <h1 className="mt-8 font-display text-4xl font-bold">Documentation</h1>
        <p className="mt-4 text-text-muted">
          Full architecture, API, environment, and deployment guides live in the{' '}
          <code className="font-mono text-accent">docs/</code> folder of this repository.
        </p>
        <ul className="mt-8 list-disc space-y-2 pl-5 text-text-muted">
          <li>Architecture — docs/architecture.md</li>
          <li>API — docs/api.md</li>
          <li>Environment — docs/environment.md</li>
          <li>Deployment — docs/deployment.md</li>
          <li>Database — docs/database.md</li>
          <li>Features — docs/features.md</li>
        </ul>
      </div>
    </div>
  );
}

const routeTree = rootRoute.addChildren([
  indexRoute,
  signInRoute,
  signUpRoute,
  forgotRoute,
  resetRoute,
  docsRoute,
  appRoute.addChildren([
    dashboardIndex,
    dashboardStarred,
    dashboardNotifications,
    dashboardSearch,
    dashboardProfile,
    dashboardSettings,
  ]),
  projectRoute,
]);

export const router = createRouter({
  routeTree,
  defaultPreload: 'intent',
});

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}
