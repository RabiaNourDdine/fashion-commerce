import { randomUUID } from 'node:crypto';
import {
  idempotencyKeySchema,
  placeOrderRequestSchema,
  quoteRequestSchema,
  trackOrderQuerySchema,
} from '@fc/validation';
import type { ServerEnv } from './env';
import { type RateLimiter, createMemoryRateLimiter } from './rate-limit';

/**
 * Commerce API v1 handlers (ADR-04). They validate input, apply rate limits and call the
 * database command functions through PostgREST *as the caller*: the user's JWT is forwarded
 * and the public anon key is used. No service-role key is involved (ADR-06), so RLS and the
 * functions' own checks decide what is allowed.
 */

export interface CommerceDeps {
  readonly env: Pick<ServerEnv, 'SUPABASE_URL' | 'SUPABASE_ANON_KEY'>;
  readonly fetch?: typeof fetch;
  readonly limiter?: RateLimiter;
}

/** Database error codes (raised as "code: message") mapped to HTTP statuses. */
const STATUS_BY_CODE: Record<string, number> = {
  auth_required: 401,
  account_required: 401,
  forbidden: 403,
  customer_blocked: 403,
  not_found: 404,
  price_changed: 409,
  insufficient_stock: 409,
  unavailable_product: 409,
  idempotency_conflict: 422,
  coupon_rejected: 422,
  shipping_unavailable: 422,
  pickup_point_required: 422,
  quantity_limit: 422,
  order_quantity_limit: 422,
  currency_mismatch: 422,
  invalid_transition: 422,
  rate_limited: 429,
};

/** Messages safe to show to customers; internal details are never echoed. */
const PUBLIC_MESSAGE: Record<string, string> = {
  price_changed: 'Prices or delivery fees changed. Please review the new total.',
  insufficient_stock: 'Some items are no longer available in the requested quantity.',
  idempotency_conflict: 'This order request was already used for different content.',
  rate_limited: 'Too many requests. Please try again later.',
};

function json(body: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return Response.json(body, {
    status,
    headers: { 'Cache-Control': 'no-store', ...headers },
  });
}

export function apiError(
  status: number,
  code: string,
  message: string,
  correlationId: string = randomUUID(),
  details?: unknown,
): Response {
  return json(
    { error: { code, message, correlationId, ...(details === undefined ? {} : { details }) } },
    status,
    { 'X-Correlation-Id': correlationId },
  );
}

function bearer(request: Request): string | null {
  const header = request.headers.get('authorization');
  const match = header?.match(/^Bearer\s+([A-Za-z0-9._-]+)$/);
  return match?.[1] ?? null;
}

/** Client address for rate limiting. Behind Vercel, x-forwarded-for is set by the platform. */
function clientKey(request: Request): string {
  return request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
}

async function readJson(request: Request): Promise<unknown> {
  const length = Number(request.headers.get('content-length') ?? 0);
  if (length > 32_768) throw new BadRequest('payload_too_large');
  try {
    return await request.json();
  } catch {
    throw new BadRequest('invalid_json');
  }
}

class BadRequest extends Error {}

type RpcResult = { ok: true; data: unknown } | { ok: false; code: string; status: number };

async function rpc(
  deps: CommerceDeps,
  fn: string,
  args: Record<string, unknown>,
  accessToken: string | null,
): Promise<RpcResult> {
  const { SUPABASE_URL, SUPABASE_ANON_KEY } = deps.env;
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
    return { ok: false, code: 'not_configured', status: 503 };
  }
  const response = await (deps.fetch ?? fetch)(
    `${SUPABASE_URL.replace(/\/+$/, '')}/rest/v1/rpc/${fn}`,
    {
      method: 'POST',
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${accessToken ?? SUPABASE_ANON_KEY}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(args),
      signal: AbortSignal.timeout(10_000),
    },
  );
  const body: unknown = await response.json().catch(() => null);
  if (response.ok) return { ok: true, data: body };

  // Our functions raise SQLSTATE P0001 with "code: message" (private.fail). Only those codes
  // are passed through; any other database error is reported as a generic upstream error.
  const record = body && typeof body === 'object' ? (body as Record<string, unknown>) : {};
  const code =
    record.code === 'P0001' ? /^([a-z_]+):/.exec(String(record.message ?? ''))?.[1] : undefined;
  if (code && (code in STATUS_BY_CODE || code.startsWith('invalid_') || code === 'empty_cart')) {
    return { ok: false, code, status: STATUS_BY_CODE[code] ?? 400 };
  }
  if (response.status === 401 || response.status === 403) {
    return { ok: false, code: 'auth_required', status: 401 };
  }
  return { ok: false, code: 'upstream_error', status: 502 };
}

function rpcError(result: Extract<RpcResult, { ok: false }>): Response {
  if (result.code === 'not_configured') {
    return apiError(503, 'not_configured', 'The commerce backend is not configured.');
  }
  if (result.code === 'upstream_error') {
    return apiError(502, 'upstream_error', 'The service is temporarily unavailable.');
  }
  return apiError(result.status, result.code, PUBLIC_MESSAGE[result.code] ?? result.code);
}

export function createCommerceHandlers(deps: CommerceDeps) {
  const limiter = deps.limiter ?? createMemoryRateLimiter();

  async function guard(
    request: Request,
    bucket: string,
    limit: number,
    windowMs: number,
  ): Promise<Response | null> {
    const decision = await limiter.hit(`${bucket}:${clientKey(request)}`, limit, windowMs);
    if (decision.allowed) return null;
    return json(
      {
        error: {
          code: 'rate_limited',
          message: PUBLIC_MESSAGE.rate_limited,
          correlationId: randomUUID(),
        },
      },
      429,
      { 'Retry-After': String(Math.ceil(decision.retryAfterMs / 1000)) },
    );
  }

  return {
    /** POST /api/v1/checkout/quote — prices a cart. Works without a session. */
    async quote(request: Request): Promise<Response> {
      const limited = await guard(request, 'quote', 60, 60_000);
      if (limited) return limited;
      try {
        const parsed = quoteRequestSchema.safeParse(await readJson(request));
        if (!parsed.success) {
          return apiError(400, 'invalid_request', 'Invalid quote request.', undefined, {
            fields: parsed.error.issues.map((i) => i.path.join('.')),
          });
        }
        const result = await rpc(
          deps,
          'checkout_quote',
          { p_request: parsed.data },
          bearer(request),
        );
        return result.ok ? json(result.data) : rpcError(result);
      } catch (error) {
        if (error instanceof BadRequest)
          return apiError(400, error.message, 'Invalid request body.');
        throw error;
      }
    },

    /** POST /api/v1/orders — places a COD order. Requires a (possibly anonymous) session and an Idempotency-Key header. */
    async placeOrder(request: Request): Promise<Response> {
      const limited = await guard(request, 'orders', 10, 60_000);
      if (limited) return limited;
      const token = bearer(request);
      if (!token) return apiError(401, 'auth_required', 'A session is required to place an order.');
      const key = idempotencyKeySchema.safeParse(request.headers.get('idempotency-key'));
      if (!key.success) {
        return apiError(400, 'invalid_request', 'An Idempotency-Key header (UUID) is required.');
      }
      try {
        const parsed = placeOrderRequestSchema.safeParse(await readJson(request));
        if (!parsed.success) {
          return apiError(400, 'invalid_request', 'Invalid order request.', undefined, {
            fields: parsed.error.issues.map((i) => i.path.join('.')),
          });
        }
        const result = await rpc(
          deps,
          'checkout_place_order',
          { p_request: { ...parsed.data, idempotency_key: key.data } },
          token,
        );
        if (!result.ok) return rpcError(result);
        const replayed = (result.data as { replayed?: boolean }).replayed === true;
        return json(result.data, replayed ? 200 : 201, { 'Idempotent-Replayed': String(replayed) });
      } catch (error) {
        if (error instanceof BadRequest)
          return apiError(400, error.message, 'Invalid request body.');
        throw error;
      }
    },

    /** GET /api/v1/orders/track?order_number=&phone= — public tracking with minimal data. */
    async track(request: Request): Promise<Response> {
      // Tight limit: number + phone must not be guessable by brute force.
      const limited = await guard(request, 'track', 10, 60_000);
      if (limited) return limited;
      const params = new URL(request.url).searchParams;
      const parsed = trackOrderQuerySchema.safeParse({
        order_number: params.get('order_number') ?? '',
        phone: params.get('phone') ?? '',
      });
      // Same answer for a malformed and an unknown pair: nothing to enumerate.
      if (!parsed.success) return apiError(404, 'not_found', 'No order matches these details.');
      const result = await rpc(
        deps,
        'order_track',
        { p_order_number: parsed.data.order_number, p_phone: parsed.data.phone },
        null,
      );
      if (!result.ok) return rpcError(result);
      if (result.data === null)
        return apiError(404, 'not_found', 'No order matches these details.');
      return json(result.data);
    },
  };
}

export type CommerceHandlers = ReturnType<typeof createCommerceHandlers>;
