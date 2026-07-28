import { cn } from '@/lib/utils';

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn('animate-pulse rounded-md bg-surface-raised/80', className)}
      aria-hidden
    />
  );
}

export function BinarySeparator({ text = '10110011 · SYNC_OK' }: { text?: string }) {
  return (
    <div
      className="flex h-9 items-center justify-between border-y border-border px-4 font-mono text-[8px] uppercase tracking-[0.2em] text-text-muted"
      aria-hidden
    >
      <span className="border-l-4 border-border pl-2" />
      <span>{text}</span>
      <span className="border-r-4 border-border pr-2" />
    </div>
  );
}
