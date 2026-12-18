import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import type pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createCommerceHandlers } from '../../packages/server/src/index';
import { pool } from './db';

// End-to-end through the real Commerce API handlers, PostgREST and GoTrue of the local stack.
// Uses only the public anon key: no service-role key anywhere in this flow.
const local = JSON.parse(
  execFileSync('pnpm', ['exec', 'supabase', 'status', '-o', 'json'], { encoding: 'utf8' }),
) as { API_URL: string; ANON_KEY: string };
const env = { SUPABASE_URL: local.API_URL, SUPABASE_ANON_KEY: local.ANON_KEY };
if (!/^http:\/\/(127\.0\.0\.1|localhost):/.test(env.SUPABASE_URL)) {
  throw new Error('Integration tests only run against a local stack.');
}

const run = randomUUID().slice(0, 8);
const variantId = randomUUID();
const PRICE = 320_000;
let db: pg.Pool;
let municipalityId: number;
let fee: number;
const digits = String(parseInt(run, 16) % 100_000_000).padStart(8, '0');
const phoneLocal = `07${digits}`;
const api = createCommerceHandlers({ env });

async function guestToken(): Promise<string> {
  const res = await fetch(`${env.SUPABASE_URL}/auth/v1/signup`, {
    method: 'POST',
    headers: { apikey: env.SUPABASE_ANON_KEY, 'content-type': 'application/json' },
    body: '{}',
  });
  expect(res.status).toBe(200);
  return ((await res.json()) as { access_token: string }).access_token;
}

const post = (path: string, body: unknown, headers: Record<string, string> = {}) =>
  new Request(`http://shop.test/api/v1${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-forwarded-for': `10.0.${run}`, ...headers },
    body: JSON.stringify(body),
  });

beforeAll(async () => {
  db = pool(4);
  const c = await db.connect();
  try {
    await c.query('begin');
    municipalityId = (
      await c.query('select id from public.municipalities where region_id = 9 order by id limit 1')
    ).rows[0].id;
    const category = randomUUID();
    const product = randomUUID();
    await c.query('insert into public.categories (id, slug) values ($1, $2)', [
      category,
      `api-${run}`,
    ]);
    await c.query(
      `insert into public.products (id, slug, gender, primary_category_id, base_price_minor)
       values ($1, $2, 'men', $3, $4)`,
      [product, `api-product-${run}`, category, PRICE],
    );
    await c.query(
      `insert into public.product_translations (product_id, locale, name) values ($1, 'ar', 'سترة')`,
      [product],
    );
    await c.query(`update public.products set status = 'published' where id = $1`, [product]);
    await c.query('insert into public.product_variants (id, product_id, sku) values ($1, $2, $3)', [
      variantId,
      product,
      `API-${run}`,
    ]);
    await c.query(
      `select private.apply_movement($1, private.default_location(), 'receipt', 5, 0, 0, 0, 'integration test', 'receipt', null)`,
      [variantId],
    );
    const zone = await c.query(
      'select zone_id from public.shipping_zone_regions where region_id = 9',
    );
    if (zone.rowCount === 0) {
      const zoneId = randomUUID();
      await c.query(
        `insert into public.shipping_zones (id, code, name) values ($1, $2, 'API test')`,
        [zoneId, `api-${run}`],
      );
      await c.query(
        'insert into public.shipping_zone_regions (zone_id, region_id) values ($1, 9)',
        [zoneId],
      );
      await c.query(
        `insert into public.shipping_rates (zone_id, method_id, price_minor)
         select $1, id, 60000 from public.shipping_methods where code = 'home'`,
        [zoneId],
      );
    }
    await c.query('commit');
  } catch (error) {
    await c.query('rollback');
    throw error;
  } finally {
    c.release();
  }
});

afterAll(async () => {
  await db?.end();
});

describe('Commerce API v1 against the local backend', () => {
  const items = () => [{ variant_id: variantId, quantity: 2 }];

  it('guest checkout: quote → order → idempotent retry → stale total refused → track', async () => {
    const quoteRes = await api.quote(
      post('/checkout/quote', {
        items: items(),
        address: { region_id: 9 },
        shipping_method: 'home',
      }),
    );
    expect(quoteRes.status).toBe(200);
    const quote = (await quoteRes.json()) as {
      subtotal_minor: number;
      total_minor: number;
      shipping_minor: number;
      errors: unknown[];
    };
    expect(quote.errors).toEqual([]);
    expect(quote.subtotal_minor).toBe(2 * PRICE);
    fee = quote.shipping_minor;

    const token = await guestToken();
    const key = randomUUID();
    const order = {
      items: items(),
      contact: { full_name: 'API Guest', phone: phoneLocal },
      address: {
        region_id: 9,
        municipality_id: municipalityId,
        address_line: 'Integration avenue 1',
      },
      shipping_method: 'home',
      expected_total_minor: quote.total_minor,
    };
    const headers = { authorization: `Bearer ${token}`, 'idempotency-key': key };

    const first = await api.placeOrder(post('/orders', order, headers));
    expect(first.status).toBe(201);
    const placed = (await first.json()) as {
      order_id: string;
      order_number: string;
      total_minor: number;
    };
    expect(placed.total_minor).toBe(2 * PRICE + fee);

    const retry = await api.placeOrder(post('/orders', order, headers));
    expect(retry.status).toBe(200);
    expect(retry.headers.get('Idempotent-Replayed')).toBe('true');
    expect(((await retry.json()) as { order_id: string }).order_id).toBe(placed.order_id);

    const stale = await api.placeOrder(
      post(
        '/orders',
        { ...order, expected_total_minor: 1 },
        { ...headers, 'idempotency-key': randomUUID() },
      ),
    );
    expect(stale.status).toBe(409);
    expect(((await stale.json()) as { error: { code: string } }).error.code).toBe('price_changed');

    const track = await api.track(
      new Request(
        `http://shop.test/api/v1/orders/track?order_number=${placed.order_number}&phone=${phoneLocal}`,
      ),
    );
    expect(track.status).toBe(200);
    const tracked = (await track.json()) as Record<string, unknown>;
    expect(tracked).toMatchObject({
      order_number: placed.order_number,
      status: 'pending',
      item_count: 2,
    });
    expect(JSON.stringify(tracked)).not.toMatch(/API Guest|Integration avenue|phone/);

    const wrong = await api.track(
      new Request(
        `http://shop.test/api/v1/orders/track?order_number=${placed.order_number}&phone=0550000000`,
      ),
    );
    expect(wrong.status).toBe(404);
  });

  it('a guest cannot place an order without a session, and cannot see other orders through PostgREST', async () => {
    const noSession = await api.placeOrder(
      post('/orders', {}, { 'idempotency-key': randomUUID() }),
    );
    expect(noSession.status).toBe(401);

    const otherGuest = await guestToken();
    const res = await fetch(`${env.SUPABASE_URL}/rest/v1/orders?select=id`, {
      headers: { apikey: env.SUPABASE_ANON_KEY, authorization: `Bearer ${otherGuest}` },
    });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual([]);

    const anon = await fetch(`${env.SUPABASE_URL}/rest/v1/orders?select=id`, {
      headers: { apikey: env.SUPABASE_ANON_KEY },
    });
    expect([401, 403]).toContain(anon.status);
  });
});
