import { describe, expect, it, vi } from 'vitest';
import { ApiClientError, createApiClient } from './index';

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

describe('api-client', () => {
  it('calls /api/v1/health and validates the response', async () => {
    const fetchMock = vi.fn(async () =>
      json(200, {
        status: 'ok',
        service: 'storefront',
        version: '0.0.0',
        time: '2026-12-18T10:00:00.000Z',
      }),
    );
    const client = createApiClient({
      baseUrl: 'https://shop.example/',
      fetch: fetchMock as typeof fetch,
    });
    await expect(client.health()).resolves.toMatchObject({ status: 'ok' });
    expect(fetchMock).toHaveBeenCalledWith(
      'https://shop.example/api/v1/health',
      expect.any(Object),
    );
  });

  it('maps API errors to ApiClientError', async () => {
    const client = createApiClient({
      baseUrl: 'https://shop.example',
      fetch: (async () =>
        json(429, { error: { code: 'rate_limited', message: 'Slow down' } })) as typeof fetch,
    });
    await expect(client.health()).rejects.toMatchObject({ status: 429, code: 'rate_limited' });
  });

  it('maps network failures to a network_error', async () => {
    const client = createApiClient({
      baseUrl: 'https://shop.example',
      fetch: (async () => {
        throw new TypeError('fetch failed');
      }) as typeof fetch,
    });
    const error = await client.health().catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiClientError);
    expect(error).toMatchObject({ status: null, code: 'network_error' });
  });

  it('rejects responses that break the contract', async () => {
    const client = createApiClient({
      baseUrl: 'https://shop.example',
      fetch: (async () => json(200, { status: 'maybe' })) as typeof fetch,
    });
    await expect(client.health()).rejects.toThrow();
  });
});
