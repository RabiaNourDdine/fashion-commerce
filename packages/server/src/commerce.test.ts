import { describe, expect, it, vi } from 'vitest';
import { createCommerceHandlers } from './commerce';
import { createMemoryRateLimiter } from './rate-limit';

type ErrorBody = { error: { code: string; message: string; correlationId: string } };
const errorOf = async (res: Response) => ((await res.json()) as ErrorBody).error;

const env = { SUPABASE_URL: 'http://db.test', SUPABASE_ANON_KEY: 'anon-public-key' };
const variant = '30000000-0000-4000-8000-000000000001';
const key = '50000000-0000-4000-8000-000000000001';

function upstream(status: number, body: unknown) {
  return vi.fn<typeof fetch>(async () => Response.json(body, { status }));
}

function post(path: string, body: unknown, headers: Record<string, string> = {}) {
  return new Request(`http://shop.test/api/v1${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...headers },
    body: JSON.stringify(body),
  });
}

const order = {
  items: [{ variant_id: variant, quantity: 1 }],
  contact: { full_name: 'Amina', phone: '0551 23 45 67' },
  address: { region_id: 16, municipality_id: 1601, address_line: '12 rue Test' },
  shipping_method: 'home',
  expected_total_minor: 500000,
};

describe('commerce API', () => {
  it('quote forwards only the validated request, with the anon key when there is no session', async () => {
    const fetch = upstream(200, { total_minor: 1 });
    const api = createCommerceHandlers({ env, fetch });
    const res = await api.quote(
      post('/checkout/quote', {
        items: [{ variant_id: variant, quantity: 2 }],
        unit_price_minor: 1,
      }),
    );
    expect(res.status).toBe(200);
    const [url, init] = fetch.mock.calls[0]!;
    expect(url).toBe('http://db.test/rest/v1/rpc/checkout_quote');
    const headers = init!.headers as Record<string, string>;
    expect(headers.Authorization).toBe('Bearer anon-public-key');
    // Client-sent prices are stripped by the schema.
    expect(JSON.parse(String(init!.body))).toEqual({
      p_request: { items: [{ variant_id: variant, quantity: 2 }] },
    });
  });

  it('rejects malformed quotes without calling the database', async () => {
    const fetch = upstream(200, {});
    const api = createCommerceHandlers({ env, fetch });
    const res = await api.quote(
      post('/checkout/quote', { items: [{ variant_id: 'x', quantity: 0 }] }),
    );
    expect(res.status).toBe(400);
    expect(fetch).not.toHaveBeenCalled();
  });

  it('place order requires a session and an Idempotency-Key', async () => {
    const api = createCommerceHandlers({ env, fetch: upstream(200, {}) });
    expect((await api.placeOrder(post('/orders', order))).status).toBe(401);
    const res = await api.placeOrder(
      post('/orders', order, { authorization: 'Bearer user.jwt.token' }),
    );
    expect(res.status).toBe(400);
    expect((await errorOf(res)).code).toBe('invalid_request');
  });

  it('place order normalizes the phone, forwards the user JWT and returns 201', async () => {
    const fetch = upstream(200, { order_id: key, order_number: 'FC-2026-000001', replayed: false });
    const api = createCommerceHandlers({ env, fetch });
    const res = await api.placeOrder(
      post('/orders', order, { authorization: 'Bearer user.jwt.token', 'idempotency-key': key }),
    );
    expect(res.status).toBe(201);
    const init = fetch.mock.calls[0]![1]!;
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer user.jwt.token');
    const sent = JSON.parse(String(init.body)).p_request;
    expect(sent.contact.phone).toBe('+213551234567');
    expect(sent.idempotency_key).toBe(key);
    expect(sent.channel).toBe('web');
  });

  it('a replayed order returns 200 with Idempotent-Replayed', async () => {
    const api = createCommerceHandlers({
      env,
      fetch: upstream(200, { order_id: key, replayed: true }),
    });
    const res = await api.placeOrder(
      post('/orders', order, { authorization: 'Bearer t.t.t', 'idempotency-key': key }),
    );
    expect(res.status).toBe(200);
    expect(res.headers.get('Idempotent-Replayed')).toBe('true');
  });

  it.each([
    ['price_changed: the total changed; request a new quote', 409, 'price_changed'],
    ['insufficient_stock: {"variant_id":"…"}', 409, 'insufficient_stock'],
    ['idempotency_conflict: key reused', 422, 'idempotency_conflict'],
    ['rate_limited: too many orders', 429, 'rate_limited'],
  ])('maps database error %s to HTTP %i without leaking details', async (message, status, code) => {
    const api = createCommerceHandlers({ env, fetch: upstream(400, { code: 'P0001', message }) });
    const res = await api.placeOrder(
      post('/orders', order, { authorization: 'Bearer t.t.t', 'idempotency-key': key }),
    );
    expect(res.status).toBe(status);
    const error = await errorOf(res);
    expect(error.code).toBe(code);
    expect(error.message).not.toContain('variant_id');
    expect(error.correlationId).toMatch(/^[0-9a-f-]{36}$/);
  });

  it('unknown upstream failures become 502 without the raw message', async () => {
    const api = createCommerceHandlers({
      env,
      fetch: upstream(500, { message: 'secret_table_x does not exist' }),
    });
    const res = await api.quote(
      post('/checkout/quote', { items: [{ variant_id: variant, quantity: 1 }] }),
    );
    expect(res.status).toBe(502);
    expect(JSON.stringify(await res.json())).not.toContain('secret_table_x');
  });

  it('returns 503 when the backend is not configured', async () => {
    const api = createCommerceHandlers({ env: {}, fetch: upstream(200, {}) });
    const res = await api.quote(
      post('/checkout/quote', { items: [{ variant_id: variant, quantity: 1 }] }),
    );
    expect(res.status).toBe(503);
  });

  it('tracking answers 404 alike for malformed and unknown pairs', async () => {
    const api = createCommerceHandlers({ env, fetch: upstream(200, null) });
    const bad = await api.track(
      new Request('http://shop.test/api/v1/orders/track?order_number=x&phone=1'),
    );
    const unknown = await api.track(
      new Request(
        'http://shop.test/api/v1/orders/track?order_number=fc-2026-000001&phone=0551234567',
      ),
    );
    expect(bad.status).toBe(404);
    expect(unknown.status).toBe(404);
  });

  it('rate limits per client and sets Retry-After', async () => {
    let t = 0;
    const api = createCommerceHandlers({
      env,
      fetch: upstream(200, null),
      limiter: createMemoryRateLimiter(() => t),
    });
    const req = () =>
      new Request(
        'http://shop.test/api/v1/orders/track?order_number=FC-2026-000001&phone=0551234567',
        {
          headers: { 'x-forwarded-for': '203.0.113.7' },
        },
      );
    for (let i = 0; i < 10; i++) expect((await api.track(req())).status).toBe(404);
    const limited = await api.track(req());
    expect(limited.status).toBe(429);
    expect(limited.headers.get('Retry-After')).toBe('60');
    t = 60_000;
    expect((await api.track(req())).status).toBe(404);
  });
});
