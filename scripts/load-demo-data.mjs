// Loads the demo store (supabase/seed/dev/*.sql) into the LOCAL database only.
// Run after `pnpm db:reset`. Refuses any database that is not on this machine.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import pg from 'pg';

const url =
  process.env.DEMO_DATABASE_URL ?? 'postgresql://postgres:postgres@127.0.0.1:54322/postgres';
if (!/@(127\.0\.0\.1|localhost):/.test(url)) {
  console.error('load-demo-data: refusing a non-local database.');
  process.exit(1);
}

const dir = join(import.meta.dirname, '..', 'supabase', 'seed', 'dev');
const files = readdirSync(dir)
  .filter((f) => f.endsWith('.sql'))
  .sort();
const client = new pg.Client({ connectionString: url });
await client.connect();
try {
  const { rows } = await client.query(
    "select exists (select 1 from public.store_settings where key = 'store.demo_data') as loaded",
  );
  if (rows[0].loaded) {
    console.log(
      'load-demo-data: demo data is already loaded (run `pnpm db:reset` first to reload).',
    );
  } else {
    await client.query('begin');
    for (const f of files) {
      await client.query(readFileSync(join(dir, f), 'utf8'));
      console.log(`load-demo-data: ${f}`);
    }
    await client.query('commit');
    console.log('load-demo-data: done.');
  }
} catch (error) {
  await client.query('rollback').catch(() => {});
  console.error(`load-demo-data: ${error.message}`);
  process.exitCode = 1;
} finally {
  await client.end();
}
