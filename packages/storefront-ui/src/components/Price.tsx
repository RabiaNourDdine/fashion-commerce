import { formatMoney, money } from '@fc/domain';
import { FORMATTING_LOCALE, getMessages, type Locale } from '@fc/i18n';
import { cx } from '@fc/design-system';

/**
 * Display only: amounts come from the server (ADR-05). The previous price is shown only
 * when the catalog provides a genuine compare-at price (decision Q17).
 */
export function Price({
  amountMinor,
  compareAtMinor,
  currency = 'DZD',
  locale,
  size = 'md',
}: {
  amountMinor: number;
  compareAtMinor?: number | null;
  currency?: string;
  locale: Locale;
  size?: 'md' | 'lg';
}) {
  const t = getMessages(locale).shop;
  const fmt = (minor: number) => formatMoney(money(minor, currency), FORMATTING_LOCALE[locale]);
  const onSale =
    compareAtMinor !== undefined && compareAtMinor !== null && compareAtMinor > amountMinor;
  return (
    <p
      className={cx(
        'flex flex-wrap items-baseline gap-x-2 tabular-nums',
        size === 'lg' ? 'text-xl' : 'text-base',
      )}
    >
      {onSale ? (
        <>
          <span className="sr-only">{t.now}</span>
          <span className="font-medium text-sale">{fmt(amountMinor)}</span>
          <span className="sr-only">{t.was}</span>
          <s className="text-sm text-ink-muted">{fmt(compareAtMinor)}</s>
        </>
      ) : (
        <span className="font-medium text-ink">{fmt(amountMinor)}</span>
      )}
    </p>
  );
}
