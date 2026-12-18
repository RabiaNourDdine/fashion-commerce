import type { Locale } from '@fc/i18n';
import type { StoreLinks } from '@fc/storefront-ui';

export function storeLinks(locale: Locale): StoreLinks {
  const base = `/${locale}`;
  return {
    home: base,
    women: `${base}/women`,
    men: `${base}/men`,
    newIn: `${base}/shop?sort=newest`,
    search: `${base}/shop#search`,
    account: `${base}/account`,
    bag: `${base}/cart`,
    track: `${base}/track`,
    staff: process.env.NEXT_PUBLIC_ADMIN_URL || undefined,
  };
}
