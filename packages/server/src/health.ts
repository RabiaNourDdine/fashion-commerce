import type { HealthResponse } from '@fc/validation';

export function getHealth(
  service: string,
  version: string,
  now: Date = new Date(),
): HealthResponse {
  return { status: 'ok', service, version, time: now.toISOString() };
}
