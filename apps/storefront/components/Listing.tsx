import { Button, EmptyState, Icon, buttonClasses } from '@fc/design-system';
import { getMessages, interpolate, type Locale } from '@fc/i18n';
import { AutoSubmitSelect } from './AutoSubmitSelect';
import { CatalogError, tryCatalog } from './CatalogState';
import { CategoryLinks } from './CategoryLinks';
import { ProductGrid } from './ProductGrid';
import { PAGE_SIZE, SORTS, listCategories, listProducts, type Sort } from '../lib/catalog';

type Search = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) =>
  (Array.isArray(v) ? v[0] : v)?.trim() || undefined;

/** Product listing used by /shop, /women and /men. Filters live in the URL (shareable, back button works). */
export async function Listing({
  locale,
  gender,
  title,
  basePath,
  searchParams,
}: {
  locale: Locale;
  gender?: 'men' | 'women';
  title: string;
  basePath: string;
  searchParams: Search;
}) {
  const t = getMessages(locale);
  const query = one(searchParams.q)?.slice(0, 100);
  const category = one(searchParams.category);
  const sortParam = one(searchParams.sort);
  const sort = SORTS.includes(sortParam as Sort) ? (sortParam as Sort) : undefined;
  const page = Math.max(1, Number.parseInt(one(searchParams.page) ?? '1', 10) || 1);

  const data = await tryCatalog(() =>
    Promise.all([
      listProducts({ locale, gender, category, query, sort, page }),
      listCategories(locale),
    ]),
  );
  if (!data) return <CatalogError locale={locale} />;
  const [result, categories] = data;
  const pages = Math.max(1, Math.ceil(result.total / PAGE_SIZE));
  const href = (overrides: Record<string, string | undefined>) => {
    const params = new URLSearchParams();
    const merged = { q: query, category, sort, page: undefined, ...overrides };
    for (const [k, v] of Object.entries(merged)) if (v) params.set(k, v);
    const qs = params.toString();
    return qs ? `${basePath}?${qs}` : basePath;
  };

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-8 px-4 py-10 md:px-8">
      <header className="flex flex-col gap-2">
        <h1 className="fc-display text-4xl text-ink">{title}</h1>
        <p className="text-ink-muted" aria-live="polite">
          {interpolate(t.shop.results, { count: result.total })}
          {query ? ` — ${interpolate(t.store.resultsFor, { query })}` : null}
        </p>
      </header>

      <form
        id="search"
        action={basePath}
        method="get"
        role="search"
        className="flex flex-col gap-4 border-y border-line py-4 md:flex-row md:items-end"
      >
        {category ? <input type="hidden" name="category" value={category} /> : null}
        <label className="flex flex-1 flex-col gap-1.5 text-sm font-medium text-ink">
          {t.shop.search}
          <span className="flex">
            <input
              type="search"
              name="q"
              defaultValue={query}
              placeholder={t.store.searchPlaceholder}
              className="min-h-11 w-full rounded-s-control border border-line-strong bg-surface px-3 text-base font-normal text-ink"
            />
            <Button type="submit" className="rounded-s-none" aria-label={t.shop.search}>
              <Icon name="search" className="size-5" />
            </Button>
          </span>
        </label>
        <AutoSubmitSelect name="sort" defaultValue={sort ?? ''} label={t.shop.sortBy}>
          <option value="">{query ? t.store.sortRelevance : t.shop.sortNewest}</option>
          {query ? <option value="newest">{t.shop.sortNewest}</option> : null}
          <option value="price_asc">{t.shop.sortPriceAsc}</option>
          <option value="price_desc">{t.shop.sortPriceDesc}</option>
        </AutoSubmitSelect>
      </form>

      {categories.length ? (
        <nav aria-label={t.store.categories} className="-mx-4 overflow-x-auto px-4 pb-1">
          <CategoryLinks
            categories={categories}
            locale={locale}
            basePath={basePath}
            current={category}
            allLabel={t.store.allCategories}
          />
        </nav>
      ) : null}

      {result.items.length ? (
        <ProductGrid items={result.items} locale={locale} />
      ) : (
        <EmptyState
          title={t.store.noResultsTitle}
          body={t.store.noResultsBody}
          action={
            <a href={basePath} className={buttonClasses('secondary')}>
              {t.store.clearFilters}
            </a>
          }
        />
      )}

      {pages > 1 ? (
        <nav aria-label={t.store.pagination} className="flex items-center justify-center gap-4">
          {page > 1 ? (
            <a href={href({ page: String(page - 1) })} className={buttonClasses('secondary')}>
              {t.store.previous}
            </a>
          ) : null}
          <span className="text-sm text-ink-muted">
            {interpolate(t.store.pageOf, { page, pages })}
          </span>
          {page < pages ? (
            <a href={href({ page: String(page + 1) })} className={buttonClasses('secondary')}>
              {t.store.next}
            </a>
          ) : null}
        </nav>
      ) : null}
    </div>
  );
}
