import pg from 'pg';

/** Local Supabase stack only. These credentials are the public CLI defaults, not secrets. */
export const DATABASE_URL =
  process.env.TEST_DATABASE_URL ?? 'postgresql://postgres:postgres@127.0.0.1:54322/postgres';

if (!/@(127\.0\.0\.1|localhost):/.test(DATABASE_URL)) {
  throw new Error('Integration tests only run against a local database.');
}

export function pool(max = 30): pg.Pool {
  return new pg.Pool({ connectionString: DATABASE_URL, max });
}

export interface Claims {
  sub: string;
  role?: 'authenticated';
  is_anonymous?: boolean;
  aal?: 'aal1' | 'aal2';
}

/** Runs `fn` in a transaction as the `authenticated` role with the given JWT claims, as PostgREST would. */
export async function asUser<T>(
  db: pg.Pool,
  claims: Claims,
  fn: (c: pg.PoolClient) => Promise<T>,
): Promise<T> {
  const client = await db.connect();
  try {
    await client.query('begin');
    await client.query("select set_config('request.jwt.claims', $1, true)", [
      JSON.stringify({ role: 'authenticated', ...claims }),
    ]);
    await client.query('set local role authenticated');
    const result = await fn(client);
    await client.query('commit');
    return result;
  } catch (error) {
    await client.query('rollback');
    throw error;
  } finally {
    client.release();
  }
}
