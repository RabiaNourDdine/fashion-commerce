import { getMessages, type Locale } from '@fc/i18n';
import { Badge } from '@fc/design-system';
import { GarmentArt, type GarmentKind } from './GarmentArt';
import { Price } from './Price';

/** What a product card shows. Built from the catalog contract (catalog_v1) or sample data. */
export interface ProductCardData {
  name: string;
  href: string;
  kind: GarmentKind;
  colourHexes: string[];
  colourNames?: string[];
  priceMinor: number;
  compareAtMinor?: number | null;
  currency?: string;
  isNew?: boolean;
  stock: 'in_stock' | 'low_stock' | 'out_of_stock';
}

/** Placeholder drawing per catalog category until product photos are uploaded. */
export function garmentKindFor(
  categorySlug: string | null | undefined,
  gender?: string,
): GarmentKind {
  switch (categorySlug) {
    case 'dresses':
      return 'dress';
    case 'tops':
    case 'knitwear':
      return 'tee';
    case 'shirts':
      return 'shirt';
    case 'trousers':
      return 'trousers';
    case 'outerwear':
      return gender === 'men' ? 'jacket' : 'coat';
    case 'shoes':
      return 'loafer';
    default:
      return gender === 'women' ? 'dress' : 'shirt';
  }
}

export function ProductCard({ product, locale }: { product: ProductCardData; locale: Locale }) {
  const t = getMessages(locale).shop;
  const onSale =
    typeof product.compareAtMinor === 'number' && product.compareAtMinor > product.priceMinor;
  return (
    <article className="group flex flex-col gap-3">
      <a href={product.href} className="flex flex-col gap-3 focus-visible:outline-offset-4">
        <div className="fc-frame aspect-[3/4] bg-raised">
          <GarmentArt
            kind={product.kind}
            colour={product.colourHexes[0] ?? '#8D93A3'}
            label={product.name}
          />
        </div>
        <h3 className="text-base text-ink group-hover:underline">{product.name}</h3>
      </a>
      <div className="flex flex-col gap-2">
        <Price
          amountMinor={product.priceMinor}
          compareAtMinor={product.compareAtMinor}
          currency={product.currency}
          locale={locale}
        />
        <div className="flex flex-wrap items-center gap-2">
          {product.isNew ? <Badge tone="accent">{t.newBadge}</Badge> : null}
          {onSale ? <Badge tone="sale">{t.saleBadge}</Badge> : null}
          {product.stock === 'low_stock' ? <Badge tone="warning">{t.lowStock}</Badge> : null}
          {product.stock === 'out_of_stock' ? <Badge>{t.outOfStock}</Badge> : null}
        </div>
        {product.colourHexes.length > 1 ? (
          <ul className="flex gap-1.5" aria-label={t.colour}>
            {product.colourHexes.map((hex, i) => (
              <li key={hex}>
                <span
                  className="block size-3.5 rounded-full ring-1 ring-line-strong"
                  style={{ background: hex }}
                  title={product.colourNames?.[i]}
                />
                {product.colourNames?.[i] ? (
                  <span className="sr-only">{product.colourNames[i]}</span>
                ) : null}
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </article>
  );
}
