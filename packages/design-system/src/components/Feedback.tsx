import type { ReactNode } from 'react';
import { cx } from './cx';

export type Tone = 'neutral' | 'accent' | 'success' | 'warning' | 'danger' | 'sale';

const BADGE: Record<Tone, string> = {
  neutral: 'bg-raised text-ink',
  accent: 'bg-accent-soft text-accent',
  success: 'bg-success-soft text-success',
  warning: 'bg-warning-soft text-warning',
  danger: 'bg-danger-soft text-danger',
  sale: 'bg-surface text-sale ring-1 ring-sale',
};

export function Badge({ tone = 'neutral', children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span
      className={cx(
        'inline-flex items-center gap-1 rounded-control px-2 py-0.5 text-xs font-medium',
        BADGE[tone],
      )}
    >
      {children}
    </span>
  );
}

const ALERT: Record<Exclude<Tone, 'sale' | 'accent'>, string> = {
  neutral: 'border-line bg-surface',
  success: 'border-success bg-success-soft',
  warning: 'border-warning bg-warning-soft',
  danger: 'border-danger bg-danger-soft',
};

/**
 * Inline message. Errors use role="alert" (announced at once); others role="status".
 * Say what happened and what to do next.
 */
export function Alert({
  tone = 'neutral',
  title,
  children,
  action,
}: {
  tone?: keyof typeof ALERT;
  title: string;
  children?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div
      role={tone === 'danger' ? 'alert' : 'status'}
      className={cx('flex flex-col gap-1 border-s-4 p-4 text-ink', ALERT[tone])}
    >
      <p className="font-medium">{title}</p>
      {children ? <div className="text-sm">{children}</div> : null}
      {action ? <div className="mt-2">{action}</div> : null}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cx('animate-pulse rounded-control bg-raised', className)} />;
}

export function EmptyState({
  title,
  body,
  action,
}: {
  title: string;
  body?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-start gap-3 border border-dashed border-line-strong p-8">
      <p className="fc-display text-xl text-ink">{title}</p>
      {body ? <p className="max-w-prose text-ink-muted">{body}</p> : null}
      {action}
    </div>
  );
}

export function VisuallyHidden({ children }: { children: ReactNode }) {
  return <span className="sr-only">{children}</span>;
}
