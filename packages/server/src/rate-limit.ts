/**
 * Rate limiting behind an interface so production can use a shared store.
 * The in-memory implementation is per server instance: on serverless hosting each
 * instance counts separately, so it is a first line of defence only. The database
 * limits (orders per phone per day, quantity caps) are the authoritative ones.
 */
export interface RateLimitDecision {
  readonly allowed: boolean;
  readonly remaining: number;
  readonly retryAfterMs: number;
}

export interface RateLimiter {
  hit(key: string, limit: number, windowMs: number): Promise<RateLimitDecision>;
}

/** Fixed-window counter kept in memory. */
export function createMemoryRateLimiter(
  now: () => number = Date.now,
  maxKeys = 10_000,
): RateLimiter {
  const windows = new Map<string, { start: number; count: number }>();
  return {
    async hit(key, limit, windowMs) {
      const t = now();
      let w = windows.get(key);
      if (!w || t - w.start >= windowMs) {
        if (windows.size >= maxKeys) {
          // Drop expired windows; if still full, drop the oldest entry.
          for (const [k, v] of windows) if (t - v.start >= windowMs) windows.delete(k);
          if (windows.size >= maxKeys) windows.delete(windows.keys().next().value as string);
        }
        w = { start: t, count: 0 };
        windows.set(key, w);
      }
      w.count += 1;
      const allowed = w.count <= limit;
      return {
        allowed,
        remaining: Math.max(0, limit - w.count),
        retryAfterMs: allowed ? 0 : w.start + windowMs - t,
      };
    },
  };
}
