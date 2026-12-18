/**
 * Money is always an integer amount of the currency's minor unit (e.g. DZD centimes)
 * plus an ISO 4217 currency code. See ADR-09. Floats are never used for money.
 */
export interface Money {
  readonly amountMinor: number;
  readonly currency: string;
}

export class MoneyError extends Error {
  override name = 'MoneyError';
}

const CURRENCY_CODE = /^[A-Z]{3}$/;

export function assertCurrency(currency: string): void {
  if (!CURRENCY_CODE.test(currency)) {
    throw new MoneyError(`Invalid ISO 4217 currency code: "${currency}"`);
  }
}

export function money(amountMinor: number, currency: string): Money {
  if (!Number.isSafeInteger(amountMinor)) {
    throw new MoneyError(`Money amount must be a safe integer of minor units, got ${amountMinor}`);
  }
  assertCurrency(currency);
  return { amountMinor, currency };
}

/** Number of minor-unit digits for a currency, as defined by ISO 4217 (DZD → 2). */
export function minorUnitDigits(currency: string): number {
  assertCurrency(currency);
  return (
    new Intl.NumberFormat('en', { style: 'currency', currency }).resolvedOptions()
      .maximumFractionDigits ?? 2
  );
}

/** Converts a whole/decimal major amount (e.g. 2500 DZD) to minor units, rejecting sub-minor precision. */
export function fromMajor(major: number, currency: string): Money {
  const factor = 10 ** minorUnitDigits(currency);
  const minor = Math.round(major * factor);
  if (Math.abs(minor / factor - major) > Number.EPSILON * Math.max(1, Math.abs(major))) {
    throw new MoneyError(`${major} has more precision than ${currency} allows`);
  }
  return money(minor, currency);
}

function assertSameCurrency(a: Money, b: Money): void {
  if (a.currency !== b.currency) {
    throw new MoneyError(`Currency mismatch: ${a.currency} vs ${b.currency}`);
  }
}

export function addMoney(a: Money, b: Money): Money {
  assertSameCurrency(a, b);
  return money(a.amountMinor + b.amountMinor, a.currency);
}

export function subtractMoney(a: Money, b: Money): Money {
  assertSameCurrency(a, b);
  return money(a.amountMinor - b.amountMinor, a.currency);
}

export function multiplyMoney(a: Money, quantity: number): Money {
  if (!Number.isSafeInteger(quantity)) {
    throw new MoneyError(`Quantity must be an integer, got ${quantity}`);
  }
  return money(a.amountMinor * quantity, a.currency);
}

export interface FormatMoneyOptions {
  /** Show minor units (centimes). Storefront prices show whole units only. Default false. */
  readonly showMinorUnits?: boolean;
}

/**
 * Display formatting only. Authoritative totals are computed server-side (ADR-05);
 * this never participates in price calculation.
 */
export function formatMoney(
  value: Money,
  locale: string,
  options: FormatMoneyOptions = {},
): string {
  const digits = minorUnitDigits(value.currency);
  const fractionDigits = options.showMinorUnits ? digits : 0;
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: value.currency,
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(value.amountMinor / 10 ** digits);
}
