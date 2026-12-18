import { describe, expect, it } from 'vitest';
import { brand } from './brand';

describe('brand', () => {
  it('is explicitly flagged as a placeholder until the owner approves an identity', () => {
    expect(brand.isPlaceholder).toBe(true);
    expect(brand.name.length).toBeGreaterThan(0);
  });
});
