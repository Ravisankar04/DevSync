import type { AiAction } from '@devsync/shared';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { Button } from '@/components/ui/Button';
import { apiRaw } from '@/lib/api';
import { useEditorStore } from '@/stores/editor';

const actions: { id: AiAction; label: string }[] = [
  { id: 'explain', label: 'Explain' },
  { id: 'fix', label: 'Fix bugs' },
  { id: 'optimize', label: 'Optimize' },
  { id: 'refactor', label: 'Refactor' },
  { id: 'tests', label: 'Tests' },
  { id: 'docs', label: 'Docs' },
  { id: 'readme', label: 'README' },
  { id: 'generate', label: 'Generate' },
  { id: 'explain_error', label: 'Explain error' },
  { id: 'performance', label: 'Performance' },
  { id: 'best_practices', label: 'Best practices' },
];

export function AiAssistant({
  language,
  getCode,
}: {
  language: string;
  getCode: () => string;
}) {
  const [action, setAction] = useState<AiAction>('explain');
  const [prompt, setPrompt] = useState('');
  const [output, setOutput] = useState('');
  const [loading, setLoading] = useState(false);
  const open = useEditorStore((s) => s.aiOpen);

  if (!open) return null;

  async function run() {
    const code = getCode();
    if (!code.trim()) return toast.error('No code to analyze');
    setLoading(true);
    setOutput('');
    try {
      const res = await apiRaw('/api/ai/stream', {
        method: 'POST',
        json: { action, code, language, prompt },
      });
      if (!res.ok || !res.body) throw new Error('AI request failed');
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        buffer += chunk;
        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';
        for (const line of lines) {
          if (!line.startsWith('data: ')) continue;
          const data = line.slice(6);
          if (data === '[DONE]') continue;
          try {
            const parsed = JSON.parse(data) as {
              choices?: { delta?: { content?: string } }[];
            };
            const token = parsed.choices?.[0]?.delta?.content;
            if (token) setOutput((o) => o + token);
          } catch {
            // ignore non-json keepalive
          }
        }
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'AI failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <aside className="flex h-full w-full flex-col border-l border-border bg-surface/60 md:w-96">
      <div className="border-b border-border px-3 py-2 font-mono text-[10px] uppercase tracking-[0.16em] text-accent">
        AI Assistant
      </div>
      <div className="flex flex-wrap gap-1 border-b border-border p-2">
        {actions.map((a) => (
          <button
            key={a.id}
            type="button"
            className={`rounded-sm border px-2 py-1 font-mono text-[10px] ${
              action === a.id
                ? 'border-accent bg-accent/10 text-accent'
                : 'border-border text-text-muted'
            }`}
            onClick={() => setAction(a.id)}
          >
            {a.label}
          </button>
        ))}
      </div>
      <textarea
        className="m-2 min-h-20 rounded-md border border-border bg-bg p-2 text-sm"
        placeholder="Optional instructions…"
        value={prompt}
        onChange={(e) => setPrompt(e.target.value)}
      />
      <div className="px-2">
        <Button className="w-full" loading={loading} onClick={run}>
          Run AI
        </Button>
      </div>
      <div className="m-2 flex-1 overflow-auto whitespace-pre-wrap rounded-md border border-border bg-bg p-3 font-mono text-xs text-text-muted">
        {output || (loading ? 'Streaming…' : 'Response will stream here.')}
      </div>
    </aside>
  );
}
