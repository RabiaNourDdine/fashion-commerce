'use client';

import { useMemo, useState } from 'react';
import { Alert, Button, buttonClasses, cx } from '@fc/design-system';
import { getMessages, type Locale } from '@fc/i18n';
import { QuantityStepper, SizePicker } from '@fc/storefront-ui';
import { CART_MAX_PER_LINE, cart } from '../lib/cart';

interface Option {
  type: string;
  label: string;
  values: { code: string; label: string; position: number }[];
}
interface Variant {
  id: string;
  price_minor: number;
  stock_state: 'in_stock' | 'low_stock' | 'out_of_stock';
  options: Record<string, string>;
}

/** Option choice, quantity and "add to bag". The price shown here is for display; checkout re-prices on the server. */
export function ProductPurchase({
  locale,
  product,
}: {
  locale: Locale;
  product: {
    slug: string;
    name: string;
    gender: string;
    category_slug: string | null;
    colors: string[];
    options: Option[];
    variants: Variant[];
  };
}) {
  const t = getMessages(locale);
  const options = useMemo(
    () =>
      [...product.options].map((o) => ({
        ...o,
        values: [...o.values].sort((a, b) => a.position - b.position),
      })),
    [product.options],
  );
  // Preselect every option that has a single value (e.g. one colour).
  const [selected, setSelected] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      options.filter((o) => o.values.length === 1).map((o) => [o.type, o.values[0]!.code]),
    ),
  );
  const [quantity, setQuantity] = useState(1);
  const [error, setError] = useState<string>();
  const [added, setAdded] = useState(false);

  const variant = product.variants.find((v) =>
    options.every((o) => v.options[o.type] === selected[o.type]),
  );

  // A value is available if some in-stock variant has it together with the other current choices.
  const available = (type: string, code: string) =>
    product.variants.some(
      (v) =>
        v.stock_state !== 'out_of_stock' &&
        v.options[type] === code &&
        options.every(
          (o) => o.type === type || !selected[o.type] || v.options[o.type] === selected[o.type],
        ),
    );

  const missing = options.find((o) => !selected[o.type]);

  function add() {
    if (missing) {
      setError(missing.type === 'size' ? t.shop.selectSize : `${t.store.choose} ${missing.label}`);
      return;
    }
    if (!variant || variant.stock_state === 'out_of_stock') {
      setError(t.shop.outOfStock);
      return;
    }
    cart.add({
      variantId: variant.id,
      quantity,
      slug: product.slug,
      name: product.name,
      optionsLabel: options
        .map((o) => o.values.find((v) => v.code === selected[o.type])?.label)
        .filter(Boolean)
        .join(' / '),
      priceMinor: variant.price_minor,
      colourHex: product.colors[0] ?? null,
      categorySlug: product.category_slug,
      gender: product.gender,
    });
    setAdded(true);
  }

  if (product.variants.length === 0) {
    return <Alert title={t.shop.outOfStock} />;
  }

  return (
    <div className="flex flex-col gap-6">
      {options.map((o) =>
        o.type === 'size' ? (
          <SizePicker
            key={o.type}
            locale={locale}
            sizes={o.values.map((v) => ({
              code: v.code,
              label: v.label,
              available: available('size', v.code),
            }))}
            value={selected.size ?? null}
            onChange={(code) => {
              setSelected((s) => ({ ...s, size: code }));
              setError(undefined);
              setAdded(false);
            }}
            error={error}
          />
        ) : (
          <fieldset key={o.type} className="flex flex-col gap-2">
            <legend className="mb-1 text-sm font-medium text-ink">
              {o.label}
              {o.values.length === 1 ? (
                <span className="font-normal text-ink-muted">: {o.values[0]!.label}</span>
              ) : null}
            </legend>
            {o.values.length > 1 ? (
              <div className="flex flex-wrap gap-2">
                {o.values.map((v) => (
                  <label
                    key={v.code}
                    className={cx(
                      'flex min-h-11 cursor-pointer items-center rounded-control border px-3 text-sm',
                      'has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus',
                      selected[o.type] === v.code
                        ? 'border-ink bg-ink text-canvas'
                        : 'border-line-strong bg-surface text-ink',
                    )}
                  >
                    <input
                      type="radio"
                      name={o.type}
                      value={v.code}
                      checked={selected[o.type] === v.code}
                      onChange={() => setSelected((s) => ({ ...s, [o.type]: v.code }))}
                      className="sr-only"
                    />
                    {v.label}
                  </label>
                ))}
              </div>
            ) : null}
          </fieldset>
        ),
      )}

      {!options.some((o) => o.type === 'size') && error ? (
        <p className="text-sm font-medium text-danger">{error}</p>
      ) : null}

      <div className="flex flex-wrap items-center gap-3">
        <QuantityStepper
          locale={locale}
          value={quantity}
          max={CART_MAX_PER_LINE}
          onChange={setQuantity}
        />
        <Button size="lg" className="flex-1" onClick={add}>
          {t.shop.addToBag}
        </Button>
      </div>

      {variant?.stock_state === 'low_stock' ? (
        <p className="text-sm font-medium text-warning">{t.shop.lowStock}</p>
      ) : null}

      {added ? (
        <Alert
          tone="success"
          title={t.store.addedTitle}
          action={
            <a href={`/${locale}/cart`} className={buttonClasses('secondary')}>
              {t.store.viewBag}
            </a>
          }
        >
          {product.name}
        </Alert>
      ) : null}
    </div>
  );
}
