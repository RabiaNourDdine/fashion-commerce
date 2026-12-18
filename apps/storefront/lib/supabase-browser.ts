'use client';

import { createBrowserClient } from '@supabase/ssr';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@fc/db-types';

let client: SupabaseClient<Database> | undefined;

/** Browser client (public anon key). Holds the customer's session: signed in or guest. */
export function browserSupabase(): SupabaseClient<Database> {
  client ??= createBrowserClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  );
  return client;
}

/** The current session's access token; starts a guest (anonymous) session when there is none. */
export async function accessToken(createGuest: boolean): Promise<string | null> {
  const supabase = browserSupabase();
  const { data } = await supabase.auth.getSession();
  if (data.session) return data.session.access_token;
  if (!createGuest) return null;
  const { data: guest, error } = await supabase.auth.signInAnonymously();
  if (error) throw error;
  return guest.session?.access_token ?? null;
}
