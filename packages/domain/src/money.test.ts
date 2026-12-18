import { describe, expect, it } from 'vitest';
import {
  MoneyError,
  addMoney,
  formatMoney,
  fromMajor,
  minorUnitDigits,
  money,
  multiplyMoney,
  subtractMoney,
} from './money';

describe('money', () => {
  it('accepts integer minor units only', () => {
    expect(money(250000, 'DZD')).toEqual({ amountMinor: 250000, currency: 'DZD' });
    expect(() => money(10.5, 'DZD')).toThrow(MoneyError);
    expect(() => money(Number.MAX_SAFE_INTEGER + 1, 'DZD')).toThrow(MoneyError);
  });

  it('rejects invalid currency codes', () => {
    expect(() => money(1, 'dzd')).toThrow(MoneyError);
    expect(() => money(1, 'DZ')).toThrow(MoneyError);
  });

  it('uses ISO 4217 minor units (DZD has 2)', () => {
    expect(minorUnitDigits('DZD')).toBe(2);
    expect(minorUnitDigits('EUR')).toBe(2);
    expect(minorUnitDigits('JPY')).toBe(0);
  });

  it('converts major amounts without float drift', () => {
    expect(fromMajor(2500, 'DZD').amountMinor).toBe(250000);
    expect(fromMajor(19.99, 'DZD').amountMinor).toBe(1999);
    expect(fromMajor(0.1 + 0.2, 'DZD').amountMinor).toBe(30);
    expect(() => fromMajor(1.005, 'DZD')).toThrow(MoneyError);
  });

  it('adds, subtracts and multiplies in the same currency only', () => {
    const a = money(150000, 'DZD');
    const b = money(50000, 'DZD');
    expect(addMoney(a, b).amountMinor).toBe(200000);
    expect(subtractMoney(a, b).amountMinor).toBe(100000);
    expect(multiplyMoney(b, 3).amountMinor).toBe(150000);
    expect(() => addMoney(a, money(1, 'EUR'))).toThrow(MoneyError);
    expect(() => multiplyMoney(a, 1.5)).toThrow(MoneyError);
  });

  it('formats DZD for Arabic (Latin digits), French and English', () => {
    const price = money(1234500, 'DZD'); // 12,345 DZD
    expect(formatMoney(price, 'ar-DZ')).toMatch(/12\.345/);
    expect(formatMoney(price, 'ar-DZ')).toContain('د.ج');
    expect(formatMoney(price, 'fr-DZ').replace(/\s/g, ' ')).toBe('12 345 DA');
    expect(formatMoney(price, 'en').replace(/\s/g, ' ')).toBe('DZD 12,345');
    expect(
      formatMoney(money(1234550, 'DZD'), 'en', { showMinorUnits: true }).replace(/\s/g, ' '),
    ).toBe('DZD 12,345.50');
  });
});
