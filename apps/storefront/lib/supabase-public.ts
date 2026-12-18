import 'server-only';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@fc/db-types';

let client: SupabaseClient<Database> | undefined;

/**
 * Server-side client with the PUBLIC anon key and no user session: reads the published
 * catalog through the catalog_v1_* functions (ADR-12). Returns null when the store is
 * not connected to a backend (missing env), so pages can show a clear state.
 */
export function publicSupabase(): SupabaseClient<Database> | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? process.env.SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  client ??= createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  return client;
}
