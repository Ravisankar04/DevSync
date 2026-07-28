import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

export function Container({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8', className)} {...props} />;
}

export function Section({
  className,
  label,
  children,
  ...props
}: HTMLAttributes<HTMLElement> & { label?: string }) {
  return (
    <section className={cn('relative py-20 md:py-28', className)} {...props}>
      {label ? (
        <div className="mb-8 flex items-center gap-3">
          <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-accent">{label}</span>
          <span className="h-px flex-1 bg-border" />
        </div>
      ) : null}
      {children}
    </section>
  );
}
