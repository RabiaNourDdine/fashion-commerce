import { getMessages, type Locale } from '@fc/i18n';
import { Badge } from '@fc/design-system';
import { GarmentArt } from './GarmentArt';
import { Price } from './Price';
import type { SampleProduct } from '../preview/sample-data';

export function ProductCard({
  product,
  locale,
  href = '#',
}: {
  product: SampleProduct;
  locale: Locale;
  href?: string;
}) {
  const t = getMessages(locale).shop;
  const name = product.name[locale];
  return (
    <article className="group flex flex-col gap-3">
      <a href={href} className="flex flex-col gap-3 focus-visible:outline-offset-4">
        <div className="fc-frame aspect-[3/4] bg-raised">
          <GarmentArt kind={product.kind} colour={product.colours[0]!.hex} label={name} />
        </div>
        <h3 className="text-base text-ink group-hover:underline">{name}</h3>
      </a>
      <div className="flex flex-col gap-2">
        <Price
          amountMinor={product.priceMinor}
          compareAtMinor={product.compareAtMinor}
          locale={locale}
        />
        <div className="flex flex-wrap items-center gap-2">
          {product.isNew ? <Badge tone="accent">{t.newBadge}</Badge> : null}
          {product.compareAtMinor ? <Badge tone="sale">{t.saleBadge}</Badge> : null}
          {product.stock === 'low_stock' ? <Badge tone="warning">{t.lowStock}</Badge> : null}
          {product.stock === 'out_of_stock' ? <Badge>{t.outOfStock}</Badge> : null}
        </div>
        {product.colours.length > 1 ? (
          <ul className="flex gap-1.5" aria-label={t.colour}>
            {product.colours.map((c) => (
              <li key={c.code}>
                <span
                  className="block size-3.5 rounded-full ring-1 ring-line-strong"
                  style={{ background: c.hex }}
                  title={c.name[locale]}
                />
                <span className="sr-only">{c.name[locale]}</span>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </article>
  );
}
