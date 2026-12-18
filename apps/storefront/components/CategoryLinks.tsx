import type { Locale } from '@fc/i18n';
import type { CatalogCategory } from '../lib/catalog';

export function CategoryLinks({
  categories,
  locale,
  basePath = `/${locale}/shop`,
  current,
  allLabel,
}: {
  categories: CatalogCategory[];
  locale: Locale;
  basePath?: string;
  current?: string;
  /** When set, adds a first chip that clears the category filter. */
  allLabel?: string;
}) {
  const chip =
    'flex min-h-11 items-center whitespace-nowrap rounded-control border border-line-strong bg-surface px-4 text-ink hover:border-ink aria-[current=page]:border-ink aria-[current=page]:bg-ink aria-[current=page]:text-canvas';
  return (
    <ul className="flex flex-wrap gap-2">
      {allLabel ? (
        <li>
          <a href={basePath} aria-current={!current ? 'page' : undefined} className={chip}>
            {allLabel}
          </a>
        </li>
      ) : null}
      {categories.map((c) => (
        <li key={c.id}>
          <a
            href={`${basePath}?category=${c.slug}`}
            aria-current={current === c.slug ? 'page' : undefined}
            className={chip}
          >
            {c.name}
          </a>
        </li>
      ))}
    </ul>
  );
}
