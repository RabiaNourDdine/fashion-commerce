import type { Metadata } from 'next';
import { Alert } from '@fc/design-system';
import { AuthShell } from '../../components/AuthShell';
import { LanguageSwitch } from '../../components/LanguageSwitch';
import { LoginForm } from '../../components/LoginForm';
import { adminText } from '../../lib/locale';
import { isConfigured } from '../../lib/supabase';

export const metadata: Metadata = { title: 'Sign in' };

export default async function LoginPage({ searchParams }: PageProps<'/login'>) {
  const { t, locale } = await adminText();
  const { next } = await searchParams;
  const target =
    typeof next === 'string' && next.startsWith('/') && !next.startsWith('//') ? next : '/';
  return (
    <AuthShell title={t.title} subtitle={t.restricted}>
      {isConfigured() ? (
        <LoginForm locale={locale} next={target} />
      ) : (
        <Alert tone="warning" title={t.notConfigured} />
      )}
      <p className="text-sm text-ink-muted">{t.twoFactorNote}</p>
      <LanguageSwitch locale={locale} />
    </AuthShell>
  );
}
