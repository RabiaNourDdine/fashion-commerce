import { describe, expect, it } from 'vitest';
import { healthResponseSchema } from '@fc/validation';
import { getHealth, readServerEnv } from './index';

describe('server', () => {
  it('health payload matches the shared contract', () => {
    const health = getHealth('storefront', '1.2.3', new Date('2026-12-18T10:00:00Z'));
    expect(healthResponseSchema.parse(health)).toEqual(health);
  });

  it('reads optional env and rejects malformed values without echoing them', () => {
    expect(readServerEnv({}).APP_VERSION).toBe('0.0.0');
    expect(() => readServerEnv({ SUPABASE_URL: 'not-a-url-secret' })).toThrow(/SUPABASE_URL/);
    expect(() => readServerEnv({ SUPABASE_URL: 'not-a-url-secret' })).not.toThrow(
      /not-a-url-secret/,
    );
  });
});
