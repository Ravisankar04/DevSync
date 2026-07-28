import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ChevronDown,
  ChevronRight,
  Download,
  FilePlus,
  FolderPlus,
  MoreHorizontal,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { languageFromFilename } from '@devsync/shared';
import { api } from '@/lib/api';
import { cn } from '@/lib/utils';
import { useEditorStore } from '@/stores/editor';

type FolderNode = { id: string; name: string; path: string; parentId: string | null };
type FileNode = {
  id: string;
  name: string;
  path: string;
  language: string;
  folderId: string | null;
};

export function FileExplorer({ projectId }: { projectId: string }) {
  const qc = useQueryClient();
  const openFile = useEditorStore((s) => s.openFile);
  const activeFileId = useEditorStore((s) => s.activeFileId);
  const [query, setQuery] = useState('');
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const [menu, setMenu] = useState<{ x: number; y: number; type: 'file' | 'folder'; id: string } | null>(
    null,
  );
  const uploadRef = useRef<HTMLInputElement>(null);

  const { data } = useQuery({
    queryKey: ['files', projectId],
    queryFn: () =>
      api<{ folders: FolderNode[]; files: FileNode[] }>(`/api/projects/${projectId}/files`),
  });

  const createFile = useMutation({
    mutationFn: (input: { name: string; path: string; folderId?: string | null }) =>
      api(`/api/projects/${projectId}/files`, {
        method: 'POST',
        json: {
          ...input,
          language: languageFromFilename(input.name),
          content: '',
        },
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['files', projectId] });
      toast.success('File created');
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const createFolder = useMutation({
    mutationFn: (input: { name: string; path: string; parentId?: string | null }) =>
      api(`/api/projects/${projectId}/files/folders`, { method: 'POST', json: input }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['files', projectId] });
      toast.success('Folder created');
    },
  });

  const remove = useMutation({
    mutationFn: async ({ type, id }: { type: 'file' | 'folder'; id: string }) => {
      if (type === 'file') {
        return api(`/api/projects/${projectId}/files/${id}`, { method: 'DELETE' });
      }
      return api(`/api/projects/${projectId}/files/folders/${id}`, { method: 'DELETE' });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['files', projectId] });
      setMenu(null);
    },
  });

  const folders = data?.folders ?? [];
  const files = useMemo(() => {
    const all = data?.files ?? [];
    if (!query) return all;
    return all.filter(
      (f) =>
        f.name.toLowerCase().includes(query.toLowerCase()) ||
        f.path.toLowerCase().includes(query.toLowerCase()),
    );
  }, [data?.files, query]);

  const rootFolders = folders.filter((f) => !f.parentId);
  const rootFiles = files.filter((f) => !f.folderId);

  function renderFolder(folder: FolderNode, depth = 0) {
    const isCollapsed = collapsed[folder.id];
    const children = folders.filter((f) => f.parentId === folder.id);
    const childFiles = files.filter((f) => f.folderId === folder.id);
    return (
      <div key={folder.id}>
        <button
          type="button"
          className="flex w-full items-center gap-1 px-2 py-1 text-left text-sm text-text-muted hover:bg-surface-raised"
          style={{ paddingLeft: 8 + depth * 12 }}
          onClick={() => setCollapsed((c) => ({ ...c, [folder.id]: !c[folder.id] }))}
          onContextMenu={(e) => {
            e.preventDefault();
            setMenu({ x: e.clientX, y: e.clientY, type: 'folder', id: folder.id });
          }}
        >
          {isCollapsed ? <ChevronRight className="size-3.5" /> : <ChevronDown className="size-3.5" />}
          <span className="truncate">{folder.name}</span>
        </button>
        {!isCollapsed ? (
          <>
            {children.map((c) => renderFolder(c, depth + 1))}
            {childFiles.map((f) => renderFile(f, depth + 1))}
          </>
        ) : null}
      </div>
    );
  }

  function renderFile(file: FileNode, depth = 0) {
    return (
      <button
        key={file.id}
        type="button"
        className={cn(
          'flex w-full items-center gap-2 truncate px-2 py-1 text-left text-sm hover:bg-surface-raised',
          activeFileId === file.id ? 'bg-accent/10 text-accent' : 'text-text-muted',
        )}
        style={{ paddingLeft: 20 + depth * 12 }}
        onClick={() =>
          openFile({
            fileId: file.id,
            name: file.name,
            path: file.path,
            language: file.language,
          })
        }
        onContextMenu={(e) => {
          e.preventDefault();
          setMenu({ x: e.clientX, y: e.clientY, type: 'file', id: file.id });
        }}
        draggable
        onDragStart={(e) => e.dataTransfer.setData('text/file-id', file.id)}
      >
        {file.name}
      </button>
    );
  }

  return (
    <div className="flex h-full flex-col border-r border-border bg-surface/40">
      <div className="flex items-center justify-between border-b border-border px-3 py-2">
        <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-text-muted">
          Explorer
        </span>
        <div className="flex gap-1">
          <button
            type="button"
            aria-label="Upload file"
            className="p-1 text-text-muted hover:text-accent"
            onClick={() => uploadRef.current?.click()}
          >
            <Upload className="size-4" />
          </button>
          <button
            type="button"
            aria-label="New file"
            className="p-1 text-text-muted hover:text-accent"
            onClick={() => {
              const name = prompt('File name (e.g. utils.ts)');
              if (!name) return;
              createFile.mutate({ name, path: name });
            }}
          >
            <FilePlus className="size-4" />
          </button>
          <button
            type="button"
            aria-label="New folder"
            className="p-1 text-text-muted hover:text-accent"
            onClick={() => {
              const name = prompt('Folder name');
              if (!name) return;
              createFolder.mutate({ name, path: name });
            }}
          >
            <FolderPlus className="size-4" />
          </button>
          <input
            ref={uploadRef}
            type="file"
            className="hidden"
            multiple
            onChange={async (e) => {
              const list = e.target.files;
              if (!list) return;
              try {
                for (const file of Array.from(list)) {
                  const content = await file.text();
                  await api(`/api/projects/${projectId}/files`, {
                    method: 'POST',
                    json: {
                      name: file.name,
                      path: file.name,
                      language: languageFromFilename(file.name),
                      content,
                    },
                  });
                }
                qc.invalidateQueries({ queryKey: ['files', projectId] });
                toast.success('Upload complete');
              } catch (err) {
                toast.error(err instanceof Error ? err.message : 'Upload failed');
              }
              e.target.value = '';
            }}
          />
        </div>
      </div>
      <div className="border-b border-border p-2">
        <label className="relative block">
          <Search className="pointer-events-none absolute left-2 top-2.5 size-3.5 text-text-muted" />
          <input
            className="h-8 w-full rounded-md border border-border bg-bg pl-7 pr-2 text-xs"
            placeholder="Search files"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
      </div>
      <div className="flex-1 overflow-auto py-1">
        {rootFolders.map((f) => renderFolder(f))}
        {rootFiles.map((f) => renderFile(f))}
      </div>
      {menu ? (
        <div
          className="fixed z-50 min-w-36 border border-border bg-surface py-1 shadow-xl"
          style={{ left: menu.x, top: menu.y }}
          role="menu"
        >
          {menu.type === 'file' ? (
            <button
              type="button"
              className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-sm hover:bg-surface-raised"
              onClick={async () => {
                const file = await api<{ name: string; content: string }>(
                  `/api/projects/${projectId}/files/${menu.id}`,
                );
                const blob = new Blob([file.content], { type: 'text/plain' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = file.name;
                a.click();
                URL.revokeObjectURL(url);
                setMenu(null);
              }}
            >
              <Download className="size-3.5" /> Download
            </button>
          ) : null}
          <button
            type="button"
            className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-sm text-danger hover:bg-surface-raised"
            onClick={() => remove.mutate({ type: menu.type, id: menu.id })}
          >
            <Trash2 className="size-3.5" /> Delete
          </button>
          <button
            type="button"
            className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-sm hover:bg-surface-raised"
            onClick={() => setMenu(null)}
          >
            <MoreHorizontal className="size-3.5" /> Close
          </button>
        </div>
      ) : null}
    </div>
  );
}
