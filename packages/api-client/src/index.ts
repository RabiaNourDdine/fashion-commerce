import {
  apiErrorSchema,
  healthResponseSchema,
  placeOrderResponseSchema,
  quoteResponseSchema,
  trackOrderResponseSchema,
  type HealthResponse,
  type PlaceOrderRequest,
  type PlaceOrderResponse,
  type QuoteRequest,
  type QuoteResponse,
  type TrackOrderQuery,
  type TrackOrderResponse,
} from '@fc/validation';

export class ApiClientError extends Error {
  override name = 'ApiClientError';
  constructor(
    message: string,
    readonly status: number | null,
    readonly code: string,
  ) {
    super(message);
  }
}

export interface ApiClientOptions {
  /** e.g. https://www.example.dz — no trailing /api/v1. */
  readonly baseUrl: string;
  readonly fetch?: typeof fetch;
  readonly timeoutMs?: number;
  /** Returns the current Supabase access token (signed-in or anonymous guest), if any. */
  readonly getAccessToken?: () => Promise<string | null> | string | null;
}

export function createApiClient({
  baseUrl,
  fetch: fetchImpl = fetch,
  timeoutMs = 15000,
  getAccessToken,
}: ApiClientOptions) {
  const root = `${baseUrl.replace(/\/+$/, '')}/api/v1`;

  async function request(
    path: string,
    init?: RequestInit & { headers?: Record<string, string> },
  ): Promise<unknown> {
    const token = getAccessToken ? await getAccessToken() : null;
    let response: Response;
    try {
      response = await fetchImpl(`${root}${path}`, {
        ...init,
        headers: {
          Accept: 'application/json',
          ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          ...init?.headers,
        },
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch (cause) {
      // Network failure / timeout: callers show an offline/retry state.
      throw new ApiClientError(
        cause instanceof Error ? cause.message : 'Network error',
        null,
        'network_error',
      );
    }
    const body: unknown = await response.json().catch(() => null);
    if (!response.ok) {
      const parsed = apiErrorSchema.safeParse(body);
      throw new ApiClientError(
        parsed.success ? parsed.data.error.message : `HTTP ${response.status}`,
        response.status,
        parsed.success ? parsed.data.error.code : 'http_error',
      );
    }
    return body;
  }

  return {
    async health(): Promise<HealthResponse> {
      return healthResponseSchema.parse(await request('/health'));
    },

    /** Prices a cart on the server. Problems (stock, limits) come back in `errors`, not as HTTP errors. */
    async quote(body: QuoteRequest): Promise<QuoteResponse> {
      return quoteResponseSchema.parse(
        await request('/checkout/quote', { method: 'POST', body: JSON.stringify(body) }),
      );
    },

    /**
     * Places a COD order. Generate `idempotencyKey` once per checkout attempt (crypto.randomUUID())
     * and reuse it for every retry of that attempt: the server then returns the same order.
     */
    async placeOrder(body: PlaceOrderRequest, idempotencyKey: string): Promise<PlaceOrderResponse> {
      return placeOrderResponseSchema.parse(
        await request('/orders', {
          method: 'POST',
          body: JSON.stringify(body),
          headers: { 'Idempotency-Key': idempotencyKey },
        }),
      );
    },

    async trackOrder(query: TrackOrderQuery): Promise<TrackOrderResponse> {
      const params = new URLSearchParams({ order_number: query.order_number, phone: query.phone });
      return trackOrderResponseSchema.parse(await request(`/orders/track?${params}`));
    },
  };
}

export type ApiClient = ReturnType<typeof createApiClient>;
