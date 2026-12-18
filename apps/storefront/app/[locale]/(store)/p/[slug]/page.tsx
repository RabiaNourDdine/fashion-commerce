import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Disclosure, Icon } from '@fc/design-system';
import { getMessages, isLocale, type Locale } from '@fc/i18n';
import { GarmentArt, Price, garmentKindFor } from '@fc/storefront-ui';
import { CatalogError, tryCatalog } from '../../../../../components/CatalogState';
import { ProductPurchase } from '../../../../../components/ProductPurchase';
import { getProduct } from '../../../../../lib/catalog';

export async function generateMetadata({
  params,
}: PageProps<'/[locale]/p/[slug]'>): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!isLocale(locale)) return {};
  const product = await tryCatalog(() => getProduct(slug, locale));
  return product
    ? { title: product.name, description: product.short_description ?? undefined }
    : {};
}

export default async function ProductPage({ params }: PageProps<'/[locale]/p/[slug]'>) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  const product = await tryCatalog(() => getProduct(slug, locale));
  if (product === null) return <CatalogError locale={locale as Locale} />;
  if (!product) notFound();
  const t = getMessages(locale);
  const genderHref = product.gender === 'men' ? `/${locale}/men` : `/${locale}/women`;

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 md:px-8 md:py-10">
      <nav aria-label={t.store.breadcrumb} className="mb-6 text-sm text-ink-muted">
        <ol className="flex flex-wrap items-center gap-1">
          <li>
            <a href={genderHref} className="underline">
              {product.gender === 'men' ? t.shop.men : t.shop.women}
            </a>
          </li>
          {product.category ? (
            <li className="flex items-center gap-1">
              <Icon name="chevron" className="size-4" />
              <a href={`${genderHref}?category=${product.category.slug}`} className="underline">
                {product.category.name}
              </a>
            </li>
          ) : null}
        </ol>
      </nav>
      <div className="grid gap-8 md:grid-cols-2 md:gap-14">
        <div className="fc-frame aspect-[3/4] w-full bg-raised">
          <GarmentArt
            kind={garmentKindFor(product.category_slug, product.gender)}
            colour={product.colors[0] ?? '#8D93A3'}
            label={product.name}
          />
        </div>
        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-3">
            <h1 className="fc-display text-3xl text-ink md:text-4xl">{product.name}</h1>
            <Price
              amountMinor={product.price_minor}
              compareAtMinor={product.compare_at_price_minor}
              currency={product.currency}
              locale={locale}
              size="lg"
            />
            {product.short_description ? (
              <p className="text-ink-muted">{product.short_description}</p>
            ) : null}
          </div>
          <ProductPurchase locale={locale} product={product} />
          <ul className="flex flex-col gap-3 border-y border-line py-4 text-sm">
            <li className="flex gap-3">
              <Icon name="cash" className="text-accent" />
              {t.shop.codNote}
            </li>
            <li className="flex gap-3">
              <Icon name="truck" className="text-accent" />
              {t.shop.deliveryNote}
            </li>
          </ul>
          {product.description ? (
            <Disclosure summary={t.shop.details} defaultOpen>
              <p className="whitespace-pre-line">{product.description}</p>
            </Disclosure>
          ) : null}
        </div>
      </div>
    </div>
  );
}
