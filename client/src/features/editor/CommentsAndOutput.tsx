import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { Button } from '@/components/ui/Button';
import { api } from '@/lib/api';

type Comment = {
  id: string;
  content: string;
  lineStart: number;
  lineEnd: number;
  resolved: boolean;
  author: { username: string };
  replies: { id: string; content: string; author: { username: string } }[];
};

export function CodeComments({
  projectId,
  fileId,
}: {
  projectId: string;
  fileId: string | null;
}) {
  const [content, setContent] = useState('');
  const [line, setLine] = useState(1);
  const qc = useQueryClient();

  const { data = [] } = useQuery({
    queryKey: ['comments', projectId, fileId],
    enabled: Boolean(fileId),
    queryFn: () =>
      api<Comment[]>(
        `/api/projects/${projectId}/comments?fileId=${encodeURIComponent(fileId!)}`,
      ),
  });

  const create = useMutation({
    mutationFn: () =>
      api(`/api/projects/${projectId}/comments`, {
        method: 'POST',
        json: { content, fileId, lineStart: line, lineEnd: line },
      }),
    onSuccess: () => {
      setContent('');
      qc.invalidateQueries({ queryKey: ['comments', projectId, fileId] });
      toast.success('Comment added');
    },
  });

  const resolve = useMutation({
    mutationFn: (id: string) =>
      api(`/api/projects/${projectId}/comments/${id}/resolve`, { method: 'POST' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['comments', projectId, fileId] }),
  });

  const openCount = useMemo(() => data.filter((c) => !c.resolved).length, [data]);

  if (!fileId) return null;

  return (
    <div className="border-t border-border bg-surface/40 p-3">
      <div className="mb-2 flex items-center justify-between">
        <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-text-muted">
          Line comments · {openCount} open
        </p>
      </div>
      <div className="mb-3 flex flex-wrap gap-2">
        <input
          type="number"
          min={1}
          className="h-8 w-20 rounded-md border border-border bg-bg px-2 text-sm"
          value={line}
          onChange={(e) => setLine(Number(e.target.value))}
          aria-label="Line number"
        />
        <input
          className="h-8 min-w-[200px] flex-1 rounded-md border border-border bg-bg px-2 text-sm"
          placeholder="Comment… use @username to mention"
          value={content}
          onChange={(e) => setContent(e.target.value)}
        />
        <Button size="sm" onClick={() => create.mutate()} loading={create.isPending}>
          Comment
        </Button>
      </div>
      <ul className="max-h-40 space-y-2 overflow-auto">
        {data.map((c) => (
          <li key={c.id} className="border border-border p-2 text-sm">
            <p className="font-mono text-[10px] text-accent">
              L{c.lineStart}-{c.lineEnd} · @{c.author.username}
              {c.resolved ? ' · resolved' : ''}
            </p>
            <p className="text-text-muted">{c.content}</p>
            {c.replies.map((r) => (
              <p key={r.id} className="mt-1 pl-3 text-xs text-text-muted">
                @{r.author.username}: {r.content}
              </p>
            ))}
            {!c.resolved ? (
              <Button size="sm" variant="ghost" className="mt-1" onClick={() => resolve.mutate(c.id)}>
                Resolve
              </Button>
            ) : null}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function OutputPanel({
  projectId,
  getCode,
  language,
}: {
  projectId: string;
  getCode: () => string;
  language: string;
}) {
  const [stdout, setStdout] = useState('');
  const [stderr, setStderr] = useState('');
  const [preview, setPreview] = useState<string | null>(null);
  const [status, setStatus] = useState('idle');

  const run = useMutation({
    mutationFn: () =>
      api<{
        stdout: string;
        stderr: string;
        status: string;
        previewHtml?: string;
        runTimeMs: number;
      }>('/api/execute', {
        method: 'POST',
        json: {
          language: normalizeLang(language),
          code: getCode(),
        },
      }),
    onMutate: () => setStatus('running'),
    onSuccess: (res) => {
      setStdout(res.stdout);
      setStderr(res.stderr);
      setPreview(res.previewHtml ?? null);
      setStatus(res.status);
      toast.success(`Finished in ${res.runTimeMs}ms`);
    },
    onError: (e: Error) => {
      setStatus('error');
      toast.error(e.message);
    },
  });

  return (
    <div className="border-t border-border bg-bg">
      <div className="flex items-center justify-between border-b border-border px-3 py-2">
        <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-text-muted">
          Output · {status}
        </p>
        <Button size="sm" onClick={() => run.mutate()} loading={run.isPending}>
          Run
        </Button>
      </div>
      <div className="grid max-h-48 grid-cols-1 gap-2 overflow-auto p-3 md:grid-cols-2">
        <pre className="overflow-auto font-mono text-xs text-success whitespace-pre-wrap">
          {stdout || 'stdout'}
        </pre>
        <pre className="overflow-auto font-mono text-xs text-danger whitespace-pre-wrap">
          {stderr || 'stderr'}
        </pre>
      </div>
      {preview ? (
        <iframe
          title="Preview"
          className="h-48 w-full border-t border-border bg-white"
          sandbox="allow-scripts"
          srcDoc={preview}
        />
      ) : null}
      <span className="sr-only">{projectId}</span>
    </div>
  );
}

function normalizeLang(language: string) {
  if (['javascript', 'typescript', 'python', 'cpp', 'java', 'html', 'css'].includes(language)) {
    return language;
  }
  if (language === 'c++') return 'cpp';
  return 'javascript';
}
