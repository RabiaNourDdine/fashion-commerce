'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';
import { Alert, Button, Skeleton, TextField } from '@fc/design-system';
import { getMessages, type Locale } from '@fc/i18n';
import { browserSupabase } from '../lib/supabase-browser';

type Step =
  | { kind: 'loading' }
  | { kind: 'enroll'; factorId: string; qr: string; secret: string }
  | { kind: 'verify'; factorId: string }
  | { kind: 'failed' };

/** Two-factor sign-in (TOTP). First visit: scan a QR code with an authenticator app. */
export function MfaStep({ locale, next }: { locale: Locale; next: string }) {
  const t = getMessages(locale).admin;
  const router = useRouter();
  const supabase = browserSupabase();
  const [step, setStep] = useState<Step>({ kind: 'loading' });
  const [code, setCode] = useState('');
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let live = true;
    (async () => {
      const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
      if (aal?.currentLevel === 'aal2') {
        router.replace(next);
        return;
      }
      const { data: factors } = await supabase.auth.mfa.listFactors();
      const verified = factors?.totp.find((f) => f.status === 'verified');
      if (verified) {
        if (live) setStep({ kind: 'verify', factorId: verified.id });
        return;
      }
      // Remove half-finished enrolments, then start a fresh one.
      for (const f of factors?.all ?? []) {
        if (f.status === 'unverified') await supabase.auth.mfa.unenroll({ factorId: f.id });
      }
      const { data, error } = await supabase.auth.mfa.enroll({
        factorType: 'totp',
        friendlyName: 'Admin',
      });
      if (!live) return;
      if (error || !data) setStep({ kind: 'failed' });
      else
        setStep({
          kind: 'enroll',
          factorId: data.id,
          qr: data.totp.qr_code,
          secret: data.totp.secret,
        });
    })();
    return () => {
      live = false;
    };
  }, [supabase, router, next]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (step.kind !== 'enroll' && step.kind !== 'verify') return;
    setBusy(true);
    setError(undefined);
    const { error } = await supabase.auth.mfa.challengeAndVerify({
      factorId: step.factorId,
      code: code.trim(),
    });
    setBusy(false);
    if (error) return setError(t.mfaWrongCode);
    router.replace(next);
    router.refresh();
  }

  if (step.kind === 'loading') return <Skeleton className="h-48" />;
  if (step.kind === 'failed') return <Alert tone="danger" title={t.mfaFailed} />;

  return (
    <form className="flex flex-col gap-4" onSubmit={submit}>
      {step.kind === 'enroll' ? (
        <div className="flex flex-col gap-3">
          <p className="text-sm text-ink">{t.mfaEnrollBody}</p>
          {/* Supabase returns the QR code as an SVG data URL. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={step.qr} alt={t.mfaQrAlt} className="size-48 self-center bg-white p-2" />
          <p className="text-xs text-ink-muted">
            {t.mfaSecretLabel}{' '}
            <code dir="ltr" className="break-all" data-testid="mfa-secret">
              {step.secret}
            </code>
          </p>
        </div>
      ) : (
        <p className="text-sm text-ink">{t.mfaVerifyBody}</p>
      )}
      <TextField
        label={t.mfaCode}
        name="code"
        inputMode="numeric"
        autoComplete="one-time-code"
        dir="ltr"
        maxLength={6}
        required
        value={code}
        onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
      />
      <Button type="submit" block loading={busy} loadingLabel={t.signingIn}>
        {t.mfaConfirm}
      </Button>
      {error ? <Alert tone="danger" title={error} /> : null}
    </form>
  );
}
