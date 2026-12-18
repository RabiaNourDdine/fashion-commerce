'use client';

import { getMessages, type Locale } from '@fc/i18n';
import { BagLink } from '@fc/storefront-ui';
import { useCartCount } from '../lib/cart';

export function CartBagLink({ locale }: { locale: Locale }) {
  const count = useCartCount();
  return (
    <BagLink href={`/${locale}/cart`} count={count} label={getMessages(locale).shop.bagCount} />
  );
}
