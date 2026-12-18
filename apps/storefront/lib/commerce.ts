import { createCommerceHandlers, readServerEnv, type CommerceHandlers } from '@fc/server';

let handlers: CommerceHandlers | undefined;

/** One handler set per server instance (keeps the in-memory rate limiter warm). */
export function commerce(): CommerceHandlers {
  handlers ??= createCommerceHandlers({ env: readServerEnv() });
  return handlers;
}
