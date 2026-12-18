import { randomUUID } from 'node:crypto';
import type pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { asUser, pool } from './db';

// Each run uses its own product, variant and users, and deletes nothing it did not create.
const run = randomUUID().slice(0, 8);
const ids = {
  category: randomUUID(),
  product: randomUUID(),
  variant: randomUUID(),
  zone: randomUUID(),
};
const STOCK = 3;
const BUYERS = 12;
const PRICE = 250_000;
const FEE = 40_000;
let db: pg.Pool;
let municipalityId: number;
const users: string[] = Array.from({ length: BUYERS + 1 }, () => randomUUID());
const phone = (i: number) =>
  `+2135${String(run.replace(/\D/g, '').padEnd(4, '0')).slice(0, 4)}${String(i).padStart(4, '0')}`;

function request(i: number, key: string, quantity = 1) {
  return {
    idempotency_key: key,
    channel: 'web',
    locale: 'ar',
    items: [{ variant_id: ids.variant, quantity }],
    contact: { full_name: `Buyer ${i}`, phone: phone(i) },
    address: { region_id: 31, municipality_id: municipalityId, address_line: 'Integration street' },
    shipping_method: 'home',
    expected_total_minor: PRICE * quantity + FEE,
  };
}

const place = (user: string, body: object) =>
  asUser(db, { sub: user, is_anonymous: true }, async (c) => {
    const { rows } = await c.query('select public.checkout_place_order($1::jsonb) as o', [
      JSON.stringify(body),
    ]);
    return rows[0].o as { order_id: string; replayed: boolean };
  });

beforeAll(async () => {
  db = pool();
  const s = await db.connect();
  try {
    await s.query('begin');
    for (const id of users) {
      await s.query(
        `insert into auth.users (id, email, aud, role, is_anonymous) values ($1, null, 'authenticated', 'authenticated', true)`,
        [id],
      );
    }
    municipalityId = (
      await s.query('select id from public.municipalities where region_id = 31 order by id limit 1')
    ).rows[0].id;
    await s.query(`insert into public.categories (id, slug) values ($1, $2)`, [
      ids.category,
      `it-${run}`,
    ]);
    await s.query(
      `insert into public.products (id, slug, gender, primary_category_id, base_price_minor) values ($1, $2, 'women', $3, $4)`,
      [ids.product, `it-product-${run}`, ids.category, PRICE],
    );
    await s.query(
      `insert into public.product_translations (product_id, locale, name) values ($1, 'ar', 'منتج اختبار')`,
      [ids.product],
    );
    await s.query(`update public.products set status = 'published' where id = $1`, [ids.product]);
    await s.query(`insert into public.product_variants (id, product_id, sku) values ($1, $2, $3)`, [
      ids.variant,
      ids.product,
      `IT-${run}`,
    ]);
    await s.query(
      `select private.apply_movement($1, private.default_location(), 'receipt', $2, 0, 0, 0, 'integration test', 'receipt', null)`,
      [ids.variant, STOCK],
    );
    // Region 31 (Oran) may already be in a zone from another run; reuse it if so.
    const zone = await s.query(
      'select zone_id from public.shipping_zone_regions where region_id = 31',
    );
    if (zone.rowCount === 0) {
      await s.query(
        `insert into public.shipping_zones (id, code, name) values ($1, $2, 'Integration')`,
        [ids.zone, `it-${run}`],
      );
      await s.query(
        `insert into public.shipping_zone_regions (zone_id, region_id) values ($1, 31)`,
        [ids.zone],
      );
      await s.query(
        `insert into public.shipping_rates (zone_id, method_id, price_minor) select $1, id, $2 from public.shipping_methods where code = 'home'`,
        [ids.zone, FEE],
      );
    }
    await s.query('commit');
  } catch (error) {
    await s.query('rollback');
    throw error;
  } finally {
    s.release();
  }
});

afterAll(async () => {
  await db?.end();
});

describe('checkout under concurrency', () => {
  it(`never sells more than the ${STOCK} units in stock when ${BUYERS} buyers race`, async () => {
    const results = await Promise.allSettled(
      Array.from({ length: BUYERS }, (_, i) => place(users[i]!, request(i, randomUUID()))),
    );
    const ok = results.filter((r) => r.status === 'fulfilled');
    const failed = results.filter((r): r is PromiseRejectedResult => r.status === 'rejected');

    expect(ok).toHaveLength(STOCK);
    expect(failed).toHaveLength(BUYERS - STOCK);
    for (const f of failed) expect(String(f.reason.message)).toMatch(/^insufficient_stock:/);

    const level = await db.query(
      'select on_hand, reserved, available from public.inventory_levels where variant_id = $1',
      [ids.variant],
    );
    expect(level.rows[0]).toEqual({ on_hand: STOCK, reserved: STOCK, available: 0 });
    const ledger = await db.query(
      `select count(*)::int as n from public.inventory_movements where variant_id = $1 and movement_type = 'reserve'`,
      [ids.variant],
    );
    expect(ledger.rows[0].n).toBe(STOCK);
  });

  it('creates exactly one order when the same request is retried in parallel', async () => {
    // Free one unit first so the retry storm has something to buy.
    const victim = await db.query(
      `select o.id from public.orders o join public.order_items i on i.order_id = o.id where i.variant_id = $1 limit 1`,
      [ids.variant],
    );
    await db.query(
      `update public.orders set expires_at = now() - interval '1 second' where id = $1`,
      [victim.rows[0].id],
    );
    await db.query('select private.expire_unconfirmed_orders()');

    const user = users[BUYERS]!;
    const key = randomUUID();
    const body = request(BUYERS, key);
    const results = await Promise.allSettled(Array.from({ length: 8 }, () => place(user, body)));
    const orders = results.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []));

    expect(orders).toHaveLength(8);
    expect(new Set(orders.map((o) => o.order_id)).size).toBe(1);
    expect(orders.filter((o) => !o.replayed)).toHaveLength(1);
    const count = await db.query(
      'select count(*)::int as n from public.orders where idempotency_key = $1',
      [key],
    );
    expect(count.rows[0].n).toBe(1);
  });
});
