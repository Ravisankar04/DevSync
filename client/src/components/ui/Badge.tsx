import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

export function Badge({
  className,
  tone = 'default',
  ...props
}: HTMLAttributes<HTMLSpanElement> & { tone?: 'default' | 'accent' | 'success' | 'warning' }) {
  const tones = {
    default: 'border-border text-text-muted bg-surface',
    accent: 'border-accent/50 text-accent bg-accent/10',
    success: 'border-mint/40 text-mint bg-mint/10',
    warning: 'border-accent/40 text-accent bg-accent/10',
  };
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-md border px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.12em]',
        tones[tone],
        className,
      )}
      {...props}
    />
  );
}
