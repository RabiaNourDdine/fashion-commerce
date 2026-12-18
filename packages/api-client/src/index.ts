import { apiErrorSchema, healthResponseSchema, type HealthResponse } from '@fc/validation';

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
}

export function createApiClient({
  baseUrl,
  fetch: fetchImpl = fetch,
  timeoutMs = 15000,
}: ApiClientOptions) {
  const root = `${baseUrl.replace(/\/+$/, '')}/api/v1`;

  async function request(path: string, init?: RequestInit): Promise<unknown> {
    let response: Response;
    try {
      response = await fetchImpl(`${root}${path}`, {
        ...init,
        headers: { Accept: 'application/json', ...init?.headers },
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
  };
}

export type ApiClient = ReturnType<typeof createApiClient>;
