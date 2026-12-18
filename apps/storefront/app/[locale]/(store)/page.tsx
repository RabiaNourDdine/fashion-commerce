import { notFound } from 'next/navigation';
import { buttonClasses } from '@fc/design-system';
import { getMessages, isLocale, type Locale } from '@fc/i18n';
import { GarmentArt } from '@fc/storefront-ui';
import { ProductGrid } from '../../../components/ProductGrid';
import { CatalogError, tryCatalog } from '../../../components/CatalogState';
import { CategoryLinks } from '../../../components/CategoryLinks';
import { listCategories, listProducts } from '../../../lib/catalog';

export default async function Home({ params }: PageProps<'/[locale]'>) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getMessages(locale);
  return (
    <>
      <section className="mx-auto grid max-w-7xl items-center gap-8 px-4 py-10 md:grid-cols-[1fr_1.1fr] md:gap-16 md:px-8 md:py-16">
        <div className="fc-frame order-first aspect-[3/4] max-h-[70vh] w-full bg-raised md:order-last">
          <GarmentArt kind="coat" colour="#D8C8AE" label="" />
        </div>
        <div className="flex flex-col gap-6">
          <h1 className="fc-display text-4xl leading-tight text-ink md:text-6xl">
            {t.store.heroTitle}
          </h1>
          <p className="max-w-prose text-lg text-ink-muted">{t.store.heroBody}</p>
          <div className="flex flex-wrap gap-3">
            <a href={`/${locale}/women`} className={buttonClasses('primary', 'lg')}>
              {t.store.shopWomen}
            </a>
            <a href={`/${locale}/men`} className={buttonClasses('secondary', 'lg')}>
              {t.store.shopMen}
            </a>
          </div>
        </div>
      </section>
      <HomeCatalog locale={locale} />
    </>
  );
}

async function HomeCatalog({ locale }: { locale: Locale }) {
  const t = getMessages(locale);
  const data = await tryCatalog(() =>
    Promise.all([listProducts({ locale, sort: 'newest', limit: 8 }), listCategories(locale)]),
  );
  if (!data) return <CatalogError locale={locale} />;
  const [latest, categories] = data;
  return (
    <>
      <section aria-labelledby="new-title" className="mx-auto max-w-7xl px-4 py-10 md:px-8">
        <div className="mb-8 flex items-baseline justify-between gap-4">
          <h2 id="new-title" className="fc-display text-3xl text-ink">
            {t.shop.newIn}
          </h2>
          <a href={`/${locale}/shop?sort=newest`} className="text-sm text-ink underline">
            {t.store.viewAll}
          </a>
        </div>
        {latest.items.length ? (
          <ProductGrid items={latest.items} locale={locale} />
        ) : (
          <p className="text-ink-muted">{t.store.noProductsYet}</p>
        )}
      </section>
      {categories.length ? (
        <section aria-labelledby="cat-title" className="mx-auto max-w-7xl px-4 py-10 md:px-8">
          <h2 id="cat-title" className="fc-display mb-6 text-3xl text-ink">
            {t.store.categories}
          </h2>
          <CategoryLinks categories={categories} locale={locale} />
        </section>
      ) : null}
    </>
  );
}
