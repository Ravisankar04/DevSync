import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Button } from '@/components/ui/Button';
import { api } from '@/lib/api';
import { formatRelativeTime } from '@/lib/utils';
import { useEditorStore } from '@/stores/editor';

type Version = {
  id: string;
  message?: string | null;
  createdAt: string;
  content: string;
  author: { username: string; displayName?: string | null };
};

export function VersionHistory({
  projectId,
  fileId,
}: {
  projectId: string;
  fileId: string | null;
}) {
  const open = useEditorStore((s) => s.versionsOpen);
  const qc = useQueryClient();
  const { data = [] } = useQuery({
    queryKey: ['versions', projectId, fileId],
    enabled: Boolean(fileId) && open,
    queryFn: () =>
      api<Version[]>(`/api/projects/${projectId}/files/${fileId}/versions`),
  });

  const restore = useMutation({
    mutationFn: (versionId: string) =>
      api(`/api/projects/${projectId}/files/${fileId}/versions/${versionId}/restore`, {
        method: 'POST',
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['file', projectId, fileId] });
      toast.success('Version restored');
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (!open || !fileId) return null;

  return (
    <aside className="flex h-full w-80 flex-col border-l border-border bg-surface/50">
      <div className="border-b border-border px-3 py-2 font-mono text-[10px] uppercase tracking-[0.16em] text-text-muted">
        Version history
      </div>
      <ul className="flex-1 overflow-auto">
        {data.map((v, idx) => (
          <li key={v.id} className="border-b border-border p-3">
            <p className="text-sm font-medium">
              {v.author.displayName ?? v.author.username}
            </p>
            <p className="font-mono text-[10px] text-text-muted">
              {formatRelativeTime(v.createdAt)} · {v.message ?? 'checkpoint'}
            </p>
            {idx < data.length - 1 ? (
              <p className="mt-1 font-mono text-[10px] text-text-muted">
                Diff vs next: {Math.abs(v.content.length - data[idx + 1].content.length)} chars
              </p>
            ) : null}
            <Button
              size="sm"
              variant="outline"
              className="mt-2"
              onClick={() => restore.mutate(v.id)}
              loading={restore.isPending}
            >
              Restore
            </Button>
          </li>
        ))}
        {!data.length ? <li className="p-3 text-sm text-text-muted">No versions yet</li> : null}
      </ul>
    </aside>
  );
}
