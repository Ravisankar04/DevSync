import Editor, { type OnMount } from '@monaco-editor/react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useRef } from 'react';
import toast from 'react-hot-toast';
import { MonacoBinding } from 'y-monaco';
import type * as Monaco from 'monaco-editor';
import { api } from '@/lib/api';
import { useEditorStore } from '@/stores/editor';
import type { useProjectCollab } from '@/hooks/useProjectCollab';

type Collab = ReturnType<typeof useProjectCollab>;

export function CodeEditorPane({
  projectId,
  fileId,
  collab,
}: {
  projectId: string;
  fileId: string;
  collab: Collab;
}) {
  const qc = useQueryClient();
  const theme = useEditorStore((s) => s.theme);
  const wordWrap = useEditorStore((s) => s.wordWrap);
  const minimap = useEditorStore((s) => s.minimap);
  const setContent = useEditorStore((s) => s.setContent);
  const editorRef = useRef<Monaco.editor.IStandaloneCodeEditor | null>(null);
  const bindingRef = useRef<MonacoBinding | null>(null);

  const { data: file } = useQuery({
    queryKey: ['file', projectId, fileId],
    queryFn: () =>
      api<{ id: string; content: string; language: string; name: string; path: string }>(
        `/api/projects/${projectId}/files/${fileId}`,
      ),
  });

  const save = useMutation({
    mutationFn: (content: string) =>
      api(`/api/projects/${projectId}/files/${fileId}`, {
        method: 'PATCH',
        json: { content },
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['files', projectId] });
      toast.success('Saved');
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const onMount: OnMount = useCallback(
    (editor, monaco) => {
      editorRef.current = editor;
      setContent(fileId, editor.getValue());
      editor.onDidChangeModelContent(() => setContent(fileId, editor.getValue()));
      editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS, () => {
        save.mutate(editor.getValue());
      });

      const ytext = collab.getYText();
      if (ytext && file) {
        if (ytext.length === 0 && file.content) {
          ytext.insert(0, file.content);
        }
        bindingRef.current?.destroy();
        bindingRef.current = new MonacoBinding(
          ytext,
          editor.getModel()!,
          new Set([editor]),
          null,
        );
      }
    },
    [collab, file, fileId, save, setContent],
  );

  useEffect(() => {
    if (file) setContent(fileId, file.content);
  }, [file, fileId, setContent]);

  useEffect(() => {
    return () => bindingRef.current?.destroy();
  }, [fileId]);

  useEffect(() => {
    const socket = collab.getSocket();
    if (!socket || !editorRef.current) return;
    const disposable = editorRef.current.onDidChangeCursorPosition((e) => {
      socket.emit('awareness:update', {
        projectId,
        awareness: {
          fileId,
          line: e.position.lineNumber,
          column: e.position.column,
        },
      });
    });
    return () => disposable.dispose();
  }, [collab, fileId, projectId]);

  if (!file) {
    return <div className="flex h-full items-center justify-center text-text-muted">Loading…</div>;
  }

  return (
    <Editor
      height="100%"
      theme={theme}
      language={file.language === 'plaintext' ? 'plaintext' : file.language}
      defaultValue={file.content}
      path={file.path}
      onMount={onMount}
      options={{
        fontFamily: 'IBM Plex Mono, monospace',
        fontSize: 14,
        minimap: { enabled: minimap },
        wordWrap: wordWrap ? 'on' : 'off',
        automaticLayout: true,
        scrollBeyondLastLine: false,
        padding: { top: 12 },
        tabSize: 2,
        formatOnPaste: true,
        suggestOnTriggerCharacters: true,
        quickSuggestions: true,
      }}
    />
  );
}
