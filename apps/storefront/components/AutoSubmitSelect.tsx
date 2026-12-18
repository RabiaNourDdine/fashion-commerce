'use client';

import type { ReactNode } from 'react';

/** A select inside a GET form that submits on change; the form's button covers no-JS use. */
export function AutoSubmitSelect({
  name,
  defaultValue,
  label,
  children,
}: {
  name: string;
  defaultValue: string;
  label: string;
  children: ReactNode;
}) {
  return (
    <label className="flex items-center gap-2 text-sm text-ink-muted">
      {label}
      <select
        name={name}
        defaultValue={defaultValue}
        onChange={(e) => e.currentTarget.form?.requestSubmit()}
        className="min-h-11 rounded-control border border-line-strong bg-surface px-3 text-ink"
      >
        {children}
      </select>
    </label>
  );
}
