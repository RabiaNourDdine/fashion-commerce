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

  it('placeOrder sends the bearer token and the Idempotency-Key', async () => {
    const fetchMock = vi.fn<typeof fetch>(async () =>
      json(201, {
        order_id: '7d1f7c3e-2b7a-4b8e-9d55-0f3f1c2b9a10',
        order_number: 'FC-2026-000001',
        status: 'pending',
        total_minor: 500000,
        currency: 'DZD',
        placed_at: '2026-12-18T10:00:00Z',
        replayed: false,
      }),
    );
    const client = createApiClient({
      baseUrl: 'https://shop.example',
      fetch: fetchMock,
      getAccessToken: async () => 'guest.jwt.token',
    });
    const key = '50000000-0000-4000-8000-000000000001';
    await expect(
      client.placeOrder(
        {
          items: [{ variant_id: '30000000-0000-4000-8000-000000000001', quantity: 1 }],
          contact: { full_name: 'Amina', phone: '0551234567' },
          address: { region_id: 16, municipality_id: 1601, address_line: 'Rue 1' },
          shipping_method: 'home',
          expected_total_minor: 500000,
        },
        key,
      ),
    ).resolves.toMatchObject({ order_number: 'FC-2026-000001' });
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe('https://shop.example/api/v1/orders');
    expect(init?.headers).toMatchObject({
      Authorization: 'Bearer guest.jwt.token',
      'Idempotency-Key': key,
      'Content-Type': 'application/json',
    });
  });

  it('trackOrder encodes the query string', async () => {
    const fetchMock = vi.fn<typeof fetch>(async () =>
      json(404, { error: { code: 'not_found', message: 'No order' } }),
    );
    const client = createApiClient({ baseUrl: 'https://shop.example', fetch: fetchMock });
    await expect(
      client.trackOrder({ order_number: 'FC-2026-000001', phone: '+213551234567' }),
    ).rejects.toMatchObject({ status: 404, code: 'not_found' });
    expect(fetchMock.mock.calls[0]![0]).toBe(
      'https://shop.example/api/v1/orders/track?order_number=FC-2026-000001&phone=%2B213551234567',
    );
  });
});
