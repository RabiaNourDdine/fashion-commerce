import type { Locale } from '@fc/i18n';
import { ProductCard } from '@fc/storefront-ui';
import { toCard, type CatalogCard } from '../lib/catalog';

export function ProductGrid({ items, locale }: { items: CatalogCard[]; locale: Locale }) {
  return (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 lg:grid-cols-4">
      {items.map((p) => (
        <li key={p.id}>
          <ProductCard product={toCard(p, locale)} locale={locale} />
        </li>
      ))}
    </ul>
  );
}
