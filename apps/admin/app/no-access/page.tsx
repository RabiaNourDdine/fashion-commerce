import Link from 'next/link';
import type { Metadata } from 'next';
import { Alert } from '@fc/design-system';
import { AuthShell } from '../../components/AuthShell';
import { SignOutButton } from '../../components/SignOutButton';
import { adminText } from '../../lib/locale';

export const metadata: Metadata = { title: 'No access' };

export default async function NoAccess({ searchParams }: PageProps<'/no-access'>) {
  const { t } = await adminText();
  const { need } = await searchParams;
  return (
    <AuthShell title={t.noAccessTitle}>
      <Alert tone="warning" title={typeof need === 'string' ? t.noPermission : t.notStaff}>
        {typeof need === 'string' ? <code dir="ltr">{need}</code> : null}
      </Alert>
      <Link href="/" className="text-sm underline">
        {t.backToDashboard}
      </Link>
      <SignOutButton label={t.signOut} />
    </AuthShell>
  );
}
