import { Alert, Skeleton } from '@fc/design-system';
import { getMessages, type Locale } from '@fc/i18n';
import { CatalogUnavailableError } from '../lib/catalog';

/** Runs a catalog read; returns null when the backend is unreachable (the page shows CatalogError). */
export async function tryCatalog<T>(read: () => Promise<T>): Promise<T | null> {
  try {
    return await read();
  } catch (error) {
    if (error instanceof CatalogUnavailableError) return null;
    throw error;
  }
}

export function CatalogError({ locale }: { locale: Locale }) {
  const t = getMessages(locale).store;
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 md:px-8">
      <Alert tone="danger" title={t.catalogErrorTitle}>
        {t.catalogErrorBody}
      </Alert>
    </div>
  );
}

export function GridSkeleton() {
  return (
    <div
      className="mx-auto grid max-w-7xl grid-cols-2 gap-4 px-4 py-10 md:grid-cols-4 md:px-8"
      role="status"
    >
      <span className="sr-only">Loading</span>
      {Array.from({ length: 4 }, (_, i) => (
        <div key={i} className="flex flex-col gap-3">
          <Skeleton className="aspect-[3/4] w-full" />
          <Skeleton className="h-4 w-2/3" />
          <Skeleton className="h-4 w-1/3" />
        </div>
      ))}
    </div>
  );
}
