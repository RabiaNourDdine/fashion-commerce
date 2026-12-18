import 'server-only';
import { cache } from 'react';
import { redirect } from 'next/navigation';
import { isConfigured, serverSupabase, type Db } from './supabase';

export interface StaffSession {
  supabase: Db;
  userId: string;
  email: string;
  fullName: string;
  permissions: Set<string>;
}

/**
 * Who is signed in to the admin. Staff need an active staff record AND a two-factor (aal2)
 * session (ADR-07); otherwise the database returns no permissions and refuses every write.
 */
export const staffSession = cache(async (): Promise<StaffSession> => {
  if (!isConfigured()) redirect('/login');
  const supabase = await serverSupabase();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect('/login');

  const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (aal?.currentLevel !== 'aal2') redirect('/mfa');

  const { data: perms } = await supabase.rpc('my_permissions');
  const permissions = new Set<string>((perms as string[] | null) ?? []);
  if (permissions.size === 0) redirect('/no-access');

  const { data: member } = await supabase
    .from('staff_members')
    .select('full_name')
    .eq('user_id', auth.user.id)
    .maybeSingle();

  return {
    supabase,
    userId: auth.user.id,
    email: auth.user.email ?? '',
    fullName: member?.full_name ?? auth.user.email ?? '',
    permissions,
  };
});

/** Stops the page when the staff member lacks a permission (the database would refuse anyway). */
export async function requirePermission(code: string): Promise<StaffSession> {
  const session = await staffSession();
  if (!session.permissions.has(code)) redirect('/no-access?need=' + encodeURIComponent(code));
  return session;
}
