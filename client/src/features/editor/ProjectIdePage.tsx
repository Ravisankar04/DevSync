import { useQuery } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import {
  Bot,
  Columns2,
  History,
  MessageSquare,
  PanelLeft,
  Users,
  X,
} from 'lucide-react';
import { useCallback, useState } from 'react';
import toast from 'react-hot-toast';
import type { PresenceUser } from '@devsync/shared';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { AiAssistant } from '@/features/ai/AiAssistant';
import { TeamChat } from '@/features/chat/TeamChat';
import { CodeEditorPane } from '@/features/editor/CodeEditorPane';
import { CodeComments, OutputPanel } from '@/features/editor/CommentsAndOutput';
import { FileExplorer } from '@/features/editor/FileExplorer';
import { VersionHistory } from '@/features/editor/VersionHistory';
import { useProjectCollab } from '@/hooks/useProjectCollab';
import { api } from '@/lib/api';
import { cn } from '@/lib/utils';
import { useEditorStore } from '@/stores/editor';

export function ProjectIdePage({ projectId }: { projectId: string }) {
  const [users, setUsers] = useState<PresenceUser[]>([]);
  const [inviteEmail, setInviteEmail] = useState('');
  const [showInvite, setShowInvite] = useState(false);

  const onUsers = useCallback((list: PresenceUser[]) => setUsers(list), []);
  const activeFileId = useEditorStore((s) => s.activeFileId);
  const splitFileId = useEditorStore((s) => s.splitFileId);
  const openTabs = useEditorStore((s) => s.openTabs);
  const closeFile = useEditorStore((s) => s.closeFile);
  const setActive = useEditorStore((s) => s.setActive);
  const setSplit = useEditorStore((s) => s.setSplit);
  const toggle = useEditorStore((s) => s.toggle);
  const sidebarOpen = useEditorStore((s) => s.sidebarOpen);
  const chatOpen = useEditorStore((s) => s.chatOpen);
  const aiOpen = useEditorStore((s) => s.aiOpen);
  const theme = useEditorStore((s) => s.theme);
  const setTheme = useEditorStore((s) => s.setTheme);
  const getContent = useEditorStore((s) => s.getContent);

  const collab = useProjectCollab(projectId, activeFileId, onUsers);

  const { data: project } = useQuery({
    queryKey: ['project', projectId],
    queryFn: () =>
      api<{
        id: string;
        name: string;
        roomCode: string;
        role: string;
      }>(`/api/projects/${projectId}`),
  });

  const activeTab = openTabs.find((t) => t.fileId === activeFileId);

  async function invite() {
    try {
      await api(`/api/projects/${projectId}/invites`, {
        method: 'POST',
        json: { email: inviteEmail, role: 'EDITOR' },
      });
      toast.success('Invite sent');
      setInviteEmail('');
      setShowInvite(false);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Invite failed');
    }
  }

  return (
    <div className="flex h-screen flex-col bg-bg">
      <header className="flex h-12 shrink-0 items-center gap-3 border-b border-border px-3">
        <Link to="/dashboard" className="font-display text-sm font-bold">
          Dev<span className="text-accent">Sync</span>
        </Link>
        <span className="text-text-muted">/</span>
        <h1 className="truncate font-medium">{project?.name ?? 'Project'}</h1>
        <Badge tone="accent">{project?.role ?? '…'}</Badge>
        <div className="ml-auto flex items-center gap-1">
          <div className="mr-2 hidden items-center gap-1 sm:flex" aria-label="Online users">
            <Users className="size-3.5 text-text-muted" />
            {users.slice(0, 5).map((u) => (
              <span
                key={u.id}
                title={u.username}
                className="flex size-6 items-center justify-center rounded-full text-[9px] font-bold text-bg"
                style={{ background: u.color }}
              >
                {u.username.slice(0, 2).toUpperCase()}
              </span>
            ))}
            <span className="font-mono text-[10px] text-text-muted">{users.length} online</span>
          </div>
          <IconBtn label="Toggle explorer" onClick={() => toggle('sidebarOpen')}>
            <PanelLeft className="size-4" />
          </IconBtn>
          <IconBtn
            label="Split editor"
            onClick={() => setSplit(splitFileId ? null : activeFileId)}
          >
            <Columns2 className="size-4" />
          </IconBtn>
          <IconBtn label="Chat" onClick={() => toggle('chatOpen')}>
            <MessageSquare className="size-4" />
          </IconBtn>
          <IconBtn label="AI" onClick={() => toggle('aiOpen')}>
            <Bot className="size-4" />
          </IconBtn>
          <IconBtn label="Versions" onClick={() => toggle('versionsOpen')}>
            <History className="size-4" />
          </IconBtn>
          <Button
            size="sm"
            variant="outline"
            onClick={() => setTheme(theme === 'vs-dark' ? 'light' : 'vs-dark')}
          >
            Theme
          </Button>
          <Button size="sm" variant="secondary" onClick={() => setShowInvite(true)}>
            Invite
          </Button>
        </div>
      </header>

      {showInvite ? (
        <div className="flex items-center gap-2 border-b border-border bg-surface px-3 py-2">
          <input
            className="h-8 flex-1 rounded-md border border-border bg-bg px-2 text-sm"
            placeholder="collaborator@email.com"
            value={inviteEmail}
            onChange={(e) => setInviteEmail(e.target.value)}
          />
          <span className="hidden font-mono text-[10px] text-text-muted sm:inline">
            Room: {project?.roomCode}
          </span>
          <Button size="sm" onClick={invite}>
            Send
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setShowInvite(false)}>
            Close
          </Button>
        </div>
      ) : null}

      <div className="flex min-h-0 flex-1">
        {sidebarOpen ? (
          <div className="w-64 shrink-0">
            <FileExplorer projectId={projectId} />
          </div>
        ) : null}

        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex overflow-x-auto border-b border-border bg-surface/30">
            {openTabs.map((tab) => (
              <div
                key={tab.fileId}
                className={cn(
                  'group flex items-center gap-2 border-r border-border px-3 py-2 text-sm',
                  activeFileId === tab.fileId ? 'bg-bg text-accent' : 'text-text-muted',
                )}
              >
                <button type="button" onClick={() => setActive(tab.fileId)}>
                  {tab.name}
                </button>
                <button
                  type="button"
                  aria-label={`Close ${tab.name}`}
                  className="opacity-60 hover:opacity-100"
                  onClick={() => closeFile(tab.fileId)}
                >
                  <X className="size-3" />
                </button>
              </div>
            ))}
          </div>

          <ErrorBoundary fallbackTitle="Editor crashed">
            <div className={cn('min-h-0 flex-1', splitFileId ? 'grid grid-cols-2' : 'flex')}>
              {activeFileId ? (
                <CodeEditorPane projectId={projectId} fileId={activeFileId} collab={collab} />
              ) : (
                <EmptyEditor />
              )}
              {splitFileId ? (
                <div className="border-l border-border">
                  <CodeEditorPane projectId={projectId} fileId={splitFileId} collab={collab} />
                </div>
              ) : null}
            </div>
          </ErrorBoundary>

          <CodeComments projectId={projectId} fileId={activeFileId} />
          <OutputPanel
            projectId={projectId}
            language={activeTab?.language ?? 'javascript'}
            getCode={() => getContent(activeFileId)}
          />
        </div>

        {chatOpen ? (
          <div className="w-80 shrink-0">
            <TeamChat projectId={projectId} collab={collab} />
          </div>
        ) : null}
        {aiOpen ? (
          <AiAssistant
            language={activeTab?.language ?? 'typescript'}
            getCode={() => getContent(activeFileId)}
          />
        ) : null}
        <VersionHistory projectId={projectId} fileId={activeFileId} />
      </div>
    </div>
  );
}

function EmptyEditor() {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-2 text-center text-text-muted">
      <p className="font-display text-2xl text-text">Open a file to start coding</p>
      <p className="text-sm">Use the explorer or create a new file.</p>
    </div>
  );
}

function IconBtn({
  children,
  label,
  onClick,
}: {
  children: React.ReactNode;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      className="rounded-md p-2 text-text-muted hover:bg-surface-raised hover:text-text"
      onClick={onClick}
    >
      {children}
    </button>
  );
}
