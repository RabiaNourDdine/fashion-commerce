import { getHealth, readServerEnv } from '@fc/server';

export const dynamic = 'force-dynamic';

export function GET() {
  const env = readServerEnv();
  return Response.json(getHealth('storefront', env.APP_VERSION), {
    headers: { 'Cache-Control': 'no-store' },
  });
}
