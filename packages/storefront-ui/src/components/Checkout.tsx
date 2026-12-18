import { getMessages, type Locale } from '@fc/i18n';
import { Icon, cx } from '@fc/design-system';
import { Price } from './Price';

/** Checkout progress. Numbers are meaningful here: it is a real sequence. */
export function CheckoutSteps({ locale, current }: { locale: Locale; current: 0 | 1 | 2 }) {
  const t = getMessages(locale).shop;
  const steps = [t.stepContact, t.stepDelivery, t.stepConfirm];
  return (
    <ol className="flex gap-2 text-sm">
      {steps.map((label, i) => (
        <li
          key={label}
          aria-current={i === current ? 'step' : undefined}
          className={cx(
            'flex flex-1 items-center gap-2 border-t-2 pt-2',
            i <= current ? 'border-accent text-ink' : 'border-line text-ink-muted',
          )}
        >
          <span className="tabular-nums">
            {(i + 1).toLocaleString(locale === 'ar' ? 'ar-DZ' : 'en')}
          </span>
          <span>{label}</span>
        </li>
      ))}
    </ol>
  );
}

export interface SummaryLine {
  label: string;
  amountMinor: number;
  emphasis?: boolean;
  free?: boolean;
  negative?: boolean;
}

export function OrderSummary({ locale, lines }: { locale: Locale; lines: SummaryLine[] }) {
  const t = getMessages(locale).shop;
  return (
    <dl className="flex flex-col gap-2">
      {lines.map((l) => (
        <div
          key={l.label}
          className={cx(
            'flex items-baseline justify-between gap-4',
            l.emphasis && 'mt-2 border-t border-line pt-4 text-lg',
          )}
        >
          <dt className={l.emphasis ? 'font-medium text-ink' : 'text-ink-muted'}>{l.label}</dt>
          <dd className="text-ink">
            {l.free ? (
              <span className="font-medium text-success">{t.free}</span>
            ) : (
              <span className="flex items-baseline gap-1">
                {l.negative ? <span aria-hidden>−</span> : null}
                <Price amountMinor={l.amountMinor} locale={locale} />
              </span>
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function TrackingTimeline({
  locale,
  steps,
}: {
  locale: Locale;
  steps: { label: string; at?: string; done: boolean }[];
}) {
  return (
    <ol className="flex flex-col" aria-label={getMessages(locale).shop.trackTitle}>
      {steps.map((s, i) => (
        <li key={s.label} className="relative flex gap-4 pb-6 last:pb-0">
          {i < steps.length - 1 ? (
            <span
              aria-hidden
              className={cx(
                'absolute start-[0.6875rem] top-7 h-[calc(100%-1.5rem)] w-px',
                s.done ? 'bg-accent' : 'bg-line',
              )}
            />
          ) : null}
          <span
            aria-hidden
            className={cx(
              'flex size-6 shrink-0 items-center justify-center rounded-full border',
              s.done ? 'border-accent bg-accent text-accent-ink' : 'border-line-strong bg-surface',
            )}
          >
            {s.done ? <Icon name="check" className="size-3.5" /> : null}
          </span>
          <div className="flex flex-col">
            <span className={s.done ? 'font-medium text-ink' : 'text-ink-muted'}>{s.label}</span>
            {s.at ? <span className="text-sm text-ink-muted">{s.at}</span> : null}
          </div>
        </li>
      ))}
    </ol>
  );
}
