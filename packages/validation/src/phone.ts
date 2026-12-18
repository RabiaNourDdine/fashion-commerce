import { z } from 'zod';

/**
 * Algerian MOBILE numbers (used as the delivery contact for COD orders).
 * Accepted inputs: 0XXXXXXXXX, +213XXXXXXXXX, 00213XXXXXXXXX, with spaces, dots or dashes;
 * the national significant number is 9 digits starting with 5, 6 or 7.
 * Output: E.164 (+213XXXXXXXXX), the single stored form used to match customers.
 * Landlines and international numbers are handled when international expansion starts.
 */
const DZ_MOBILE = /^(?:\+213|00213|0)?([567]\d{8})$/;

export function normalizeAlgerianMobile(input: string): string | null {
  const compact = input.replace(/[\s.\-()]/g, '');
  const match = DZ_MOBILE.exec(compact);
  if (!match || (!compact.startsWith('0') && !compact.startsWith('+') && compact.length !== 9)) {
    return null;
  }
  return `+213${match[1]}`;
}

export const algerianMobileSchema = z
  .string()
  .trim()
  .transform((value, ctx) => {
    const normalized = normalizeAlgerianMobile(value);
    if (!normalized) {
      ctx.addIssue({ code: 'custom', message: 'invalid_dz_mobile' });
      return z.NEVER;
    }
    return normalized;
  });
