'use client';

import { ApiClientError, createApiClient } from '@fc/api-client';
import { getMessages, type Locale } from '@fc/i18n';
import { accessToken } from './supabase-browser';

/** Commerce API client for the browser. Same origin; a guest session is created on first order. */
export function storeApi(options: { createGuest: boolean } = { createGuest: false }) {
  return createApiClient({
    baseUrl: window.location.origin,
    getAccessToken: () => accessToken(options.createGuest),
  });
}

/** A customer-facing message for an API or quote problem code. */
export function problemMessage(locale: Locale, code: string): string {
  const errors = getMessages(locale).errors as Record<string, string>;
  return errors[code] ?? errors.generic!;
}

export function errorCode(error: unknown): string {
  return error instanceof ApiClientError ? error.code : 'generic';
}
