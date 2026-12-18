'use client';

import { getMessages, interpolate, type Locale } from '@fc/i18n';
import { Icon, cx } from '@fc/design-system';

export interface SizeOption {
  code: string;
  label: string;
  available: boolean;
}

/** Size choice as a radio group: arrow keys move between sizes, sold-out sizes stay visible. */
export function SizePicker({
  locale,
  sizes,
  value,
  onChange,
  error,
}: {
  locale: Locale;
  sizes: SizeOption[];
  value: string | null;
  onChange: (code: string) => void;
  error?: string;
}) {
  const t = getMessages(locale).shop;
  return (
    <fieldset className="flex flex-col gap-2" aria-describedby={error ? 'size-error' : undefined}>
      <legend className="mb-1 flex w-full items-center justify-between text-sm font-medium text-ink">
        {t.size}
      </legend>
      <div className="flex flex-wrap gap-2">
        {sizes.map((s) => (
          <label
            key={s.code}
            className={cx(
              'relative flex min-h-11 min-w-12 cursor-pointer items-center justify-center rounded-control border px-3 text-sm',
              'has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus',
              value === s.code
                ? 'border-ink bg-ink text-canvas'
                : 'border-line-strong bg-surface text-ink',
              !s.available && 'cursor-not-allowed text-ink-muted line-through',
            )}
          >
            <input
              type="radio"
              name="size"
              value={s.code}
              checked={value === s.code}
              disabled={!s.available}
              onChange={() => onChange(s.code)}
              className="sr-only"
            />
            <span aria-hidden={!s.available}>{s.label}</span>
            {!s.available ? (
              <span className="sr-only">{interpolate(t.soldOutSize, { size: s.label })}</span>
            ) : null}
          </label>
        ))}
      </div>
      {error ? (
        <p id="size-error" className="text-xs font-medium text-danger">
          {error}
        </p>
      ) : null}
    </fieldset>
  );
}

export function ColourPicker({
  locale,
  colours,
  value,
  onChange,
}: {
  locale: Locale;
  colours: { code: string; hex: string; name: Record<Locale, string> }[];
  value: string;
  onChange: (code: string) => void;
}) {
  const t = getMessages(locale).shop;
  const current = colours.find((c) => c.code === value);
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-1 text-sm font-medium text-ink">
        {t.colour}: <span className="font-normal text-ink-muted">{current?.name[locale]}</span>
      </legend>
      <div className="flex gap-3">
        {colours.map((c) => (
          <label
            key={c.code}
            className={cx(
              'flex size-11 cursor-pointer items-center justify-center rounded-full border-2',
              'has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus',
              value === c.code ? 'border-ink' : 'border-transparent',
            )}
          >
            <input
              type="radio"
              name="colour"
              value={c.code}
              checked={value === c.code}
              onChange={() => onChange(c.code)}
              className="sr-only"
            />
            <span
              className="size-8 rounded-full ring-1 ring-line-strong"
              style={{ background: c.hex }}
            />
            <span className="sr-only">{c.name[locale]}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function QuantityStepper({
  locale,
  value,
  min = 1,
  max = 10,
  onChange,
}: {
  locale: Locale;
  value: number;
  min?: number;
  max?: number;
  onChange: (value: number) => void;
}) {
  const t = getMessages(locale).shop;
  return (
    <div
      className="inline-flex items-center rounded-control border border-line-strong"
      role="group"
      aria-label={t.quantity}
    >
      <button
        type="button"
        className="flex size-10 items-center justify-center text-ink disabled:opacity-40"
        onClick={() => onChange(Math.max(min, value - 1))}
        disabled={value <= min}
        aria-label={t.decrease}
      >
        <Icon name="minus" className="size-4" />
      </button>
      <output className="min-w-8 text-center tabular-nums text-ink" aria-live="polite">
        {value}
      </output>
      <button
        type="button"
        className="flex size-10 items-center justify-center text-ink disabled:opacity-40"
        onClick={() => onChange(Math.min(max, value + 1))}
        disabled={value >= max}
        aria-label={t.increase}
      >
        <Icon name="plus" className="size-4" />
      </button>
    </div>
  );
}
