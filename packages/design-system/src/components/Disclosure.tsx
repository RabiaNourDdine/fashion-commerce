import type { ReactNode } from 'react';

/** Native <details>: keyboard and screen-reader support without JavaScript. */
export function Disclosure({
  summary,
  children,
  defaultOpen,
}: {
  summary: ReactNode;
  children: ReactNode;
  defaultOpen?: boolean;
}) {
  return (
    <details className="group border-b border-line py-4" open={defaultOpen}>
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 font-medium text-ink [&::-webkit-details-marker]:hidden">
        {summary}
        <span aria-hidden className="text-xl leading-none transition group-open:rotate-45">
          +
        </span>
      </summary>
      <div className="pt-2 text-ink-muted">{children}</div>
    </details>
  );
}
