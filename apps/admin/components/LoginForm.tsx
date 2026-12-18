'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { Alert, Button, TextField } from '@fc/design-system';
import { getMessages, type Locale } from '@fc/i18n';
import { browserSupabase } from '../lib/supabase-browser';

export function LoginForm({ locale, next }: { locale: Locale; next: string }) {
  const t = getMessages(locale).admin;
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(undefined);
    const { error } = await browserSupabase().auth.signInWithPassword({ email, password });
    setBusy(false);
    if (error) return setError(t.loginFailed);
    router.replace(`/mfa?next=${encodeURIComponent(next)}`);
    router.refresh();
  }

  return (
    <form className="flex flex-col gap-4" onSubmit={submit}>
      <TextField
        label={t.email}
        name="email"
        type="email"
        dir="ltr"
        autoComplete="username"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />
      <TextField
        label={t.password}
        name="password"
        type="password"
        dir="ltr"
        autoComplete="current-password"
        required
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />
      <Button type="submit" block loading={busy} loadingLabel={t.signingIn}>
        {t.signIn}
      </Button>
      {error ? <Alert tone="danger" title={error} /> : null}
    </form>
  );
}
