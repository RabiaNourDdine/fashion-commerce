import { describe, expect, it } from 'vitest';
import {
  algerianMobileSchema,
  healthResponseSchema,
  idempotencyKeySchema,
  placeOrderRequestSchema,
  quoteRequestSchema,
  trackOrderQuerySchema,
  normalizeAlgerianMobile,
} from './index';

describe('Algerian mobile numbers', () => {
  it.each([
    ['0551234567', '+213551234567'],
    ['0661 23 45 67', '+213661234567'],
    ['07.71.23.45.67', '+213771234567'],
    ['+213 551 23 45 67', '+213551234567'],
    ['00213-661-234-567', '+213661234567'],
    ['551234567', '+213551234567'],
  ])('normalizes %s', (input, expected) => {
    expect(normalizeAlgerianMobile(input)).toBe(expected);
    expect(algerianMobileSchema.parse(input)).toBe(expected);
  });

  it.each([
    '0451234567', // not a mobile prefix
    '021234567', // landline
    '055123456', // too short
    '05512345678', // too long
    '+33612345678', // foreign
    '+2130551234567', // trunk 0 after country code
    'abcdefghij',
    '',
  ])('rejects %s', (input) => {
    expect(normalizeAlgerianMobile(input)).toBeNull();
    expect(algerianMobileSchema.safeParse(input).success).toBe(false);
  });
});

describe('common contracts', () => {
  it('idempotency keys must be UUIDs', () => {
    expect(idempotencyKeySchema.safeParse('6f1c2a7e-6a0e-4c1b-9a4f-3f3b2c1d0e9a').success).toBe(
      true,
    );
    expect(idempotencyKeySchema.safeParse('retry-1').success).toBe(false);
  });

  it('health response shape', () => {
    expect(
      healthResponseSchema.safeParse({
        status: 'ok',
        service: 'x',
        version: '0.0.0',
        time: new Date().toISOString(),
      }).success,
    ).toBe(true);
  });
});

describe('checkout schemas', () => {
  const base = {
    items: [{ variant_id: '30000000-0000-4000-8000-000000000001', quantity: 1 }],
    contact: { full_name: ' Amina ', phone: '0661 23 45 67' },
    address: { region_id: 16, municipality_id: 1601, address_line: 'Rue 1' },
    shipping_method: 'home',
    expected_total_minor: 500000,
  };

  it('normalizes the phone and trims names', () => {
    const parsed = placeOrderRequestSchema.parse(base);
    expect(parsed.contact).toEqual({ full_name: 'Amina', phone: '+213661234567' });
    expect(parsed.channel).toBe('web');
  });

  it('drops client-sent prices and rejects bad quantities', () => {
    const parsed = quoteRequestSchema.parse({ ...base, total_minor: 1, unit_price_minor: 1 });
    expect(parsed).not.toHaveProperty('total_minor');
    expect(
      quoteRequestSchema.safeParse({
        items: [{ variant_id: base.items[0]!.variant_id, quantity: 0 }],
      }).success,
    ).toBe(false);
    expect(placeOrderRequestSchema.safeParse({ ...base, channel: 'admin' }).success).toBe(false);
  });

  it('validates tracking input', () => {
    expect(
      trackOrderQuerySchema.parse({ order_number: ' fc-2026-000001 ', phone: '0551234567' }),
    ).toEqual({
      order_number: 'FC-2026-000001',
      phone: '+213551234567',
    });
    expect(
      trackOrderQuerySchema.safeParse({ order_number: '1', phone: '0551234567' }).success,
    ).toBe(false);
  });
});
