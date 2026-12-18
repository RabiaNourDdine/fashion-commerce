import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { AuthShell } from '../../components/AuthShell';
import { MfaStep } from '../../components/MfaStep';
import { SignOutButton } from '../../components/SignOutButton';
import { adminText } from '../../lib/locale';
import { serverSupabase } from '../../lib/supabase';

export const metadata: Metadata = { title: '2FA' };

export default async function MfaPage({ searchParams }: PageProps<'/mfa'>) {
  const { t, locale } = await adminText();
  const { data } = await (await serverSupabase()).auth.getUser();
  if (!data.user) redirect('/login');
  const { next } = await searchParams;
  const target =
    typeof next === 'string' && next.startsWith('/') && !next.startsWith('//') ? next : '/';
  return (
    <AuthShell title={t.mfaTitle} subtitle={data.user.email}>
      <MfaStep locale={locale} next={target} />
      <SignOutButton label={t.signOut} />
    </AuthShell>
  );
}
