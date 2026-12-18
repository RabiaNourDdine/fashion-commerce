import { describe, expect, it } from 'vitest';
import { PERMISSIONS, isPermission } from './permissions';
import { ORDER_STATUSES, PAYMENT_STATUSES } from './order-status';

describe('vocabularies', () => {
  it('permission codes are unique and well-formed', () => {
    expect(new Set(PERMISSIONS).size).toBe(PERMISSIONS.length);
    for (const p of PERMISSIONS) expect(p).toMatch(/^[a-z]+\.[a-z_]+$/);
    expect(isPermission('costs.view')).toBe(true);
    expect(isPermission('costs.steal')).toBe(false);
  });

  it('statuses are unique', () => {
    expect(new Set(ORDER_STATUSES).size).toBe(ORDER_STATUSES.length);
    expect(new Set(PAYMENT_STATUSES).size).toBe(PAYMENT_STATUSES.length);
  });
});
