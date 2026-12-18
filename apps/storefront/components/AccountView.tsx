'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import type { User } from '@supabase/supabase-js';
import {
  Alert,
  Badge,
  Button,
  ChoiceGroup,
  EmptyState,
  Skeleton,
  TextField,
  buttonClasses,
} from '@fc/design-system';
import { getMessages, type Locale } from '@fc/i18n';
import { Price } from '@fc/storefront-ui';
import { browserSupabase } from '../lib/supabase-browser';

interface OrderRow {
  id: string;
  order_number: string;
  status: string;
  total_minor: number;
  placed_at: string;
}

/** Sign in, create an account, and see your orders (read through RLS: only your own rows). */
export function AccountView({ locale }: { locale: Locale }) {
  const supabase = browserSupabase();
  const [user, setUser] = useState<User | null>();

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setUser(data.user ?? null));
    const { data } = supabase.auth.onAuthStateChange((_e, session) =>
      setUser(session?.user ?? null),
    );
    return () => data.subscription.unsubscribe();
  }, [supabase]);

  if (user === undefined) return <Skeleton className="h-64" />;
  if (!user || user.is_anonymous) return <SignIn locale={locale} />;
  return <Orders locale={locale} user={user} />;
}

function SignIn({ locale }: { locale: Locale }) {
  const t = getMessages(locale);
  const supabase = browserSupabase();
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState<string>();
  const [info, setInfo] = useState<string>();
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(undefined);
    setInfo(undefined);
    setBusy(true);
    try {
      if (mode === 'signin') {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) setError(t.store.signInFailed);
      } else {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { full_name: name.trim() } },
        });
        if (error)
          setError(
            error.message.includes('weak') || error.message.includes('characters')
              ? t.store.passwordRule
              : t.store.signUpFailed,
          );
        else if (!data.session) setInfo(t.store.checkEmail);
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6">
      <ChoiceGroup
        legend={t.store.accountMode}
        name="mode"
        value={mode}
        onChange={(v) => setMode(v as 'signin' | 'signup')}
        options={[
          { value: 'signin', label: t.store.signIn },
          { value: 'signup', label: t.store.createAccount },
        ]}
      />
      <form className="flex flex-col gap-4" onSubmit={submit}>
        {mode === 'signup' ? (
          <TextField
            label={t.shop.fullName}
            autoComplete="name"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        ) : null}
        <TextField
          label={t.store.email}
          type="email"
          autoComplete="email"
          dir="ltr"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <TextField
          label={t.store.password}
          type="password"
          autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
          dir="ltr"
          required
          minLength={10}
          hint={mode === 'signup' ? t.store.passwordRule : undefined}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <Button type="submit" loading={busy} loadingLabel={t.store.loading} block>
          {mode === 'signin' ? t.store.signIn : t.store.createAccount}
        </Button>
        {error ? <Alert tone="danger" title={error} /> : null}
        {info ? <Alert tone="success" title={info} /> : null}
      </form>
      <p className="text-sm text-ink-muted">{t.store.guestHint}</p>
    </div>
  );
}

function Orders({ locale, user }: { locale: Locale; user: User }) {
  const t = getMessages(locale);
  const status = t.orderStatus as Record<string, string>;
  const supabase = browserSupabase();
  const [orders, setOrders] = useState<OrderRow[]>();
  const [failed, setFailed] = useState(false);
  const date = new Intl.DateTimeFormat(locale === 'ar' ? 'ar-DZ' : 'en-GB', {
    dateStyle: 'medium',
  });

  const load = useCallback(() => {
    supabase
      .from('orders')
      .select('id, order_number, status, total_minor, placed_at')
      .eq('user_id', user.id)
      .order('placed_at', { ascending: false })
      .limit(50)
      .then(({ data, error }) => {
        if (error) setFailed(true);
        else setOrders(data as OrderRow[]);
      });
  }, [supabase, user.id]);
  useEffect(load, [load]);

  const fullName =
    typeof user.user_metadata?.full_name === 'string' ? user.user_metadata.full_name : '';

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-6">
        <div>
          <p className="text-lg text-ink">{fullName || user.email}</p>
          {fullName ? (
            <p className="text-sm text-ink-muted" dir="ltr">
              {user.email}
            </p>
          ) : null}
        </div>
        <Button variant="secondary" onClick={() => supabase.auth.signOut()}>
          {t.store.signOut}
        </Button>
      </div>
      <section className="flex flex-col gap-4" aria-labelledby="my-orders">
        <h2 id="my-orders" className="fc-display text-2xl text-ink">
          {t.store.myOrders}
        </h2>
        {failed ? (
          <Alert
            tone="danger"
            title={t.store.ordersError}
            action={
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  setFailed(false);
                  load();
                }}
              >
                {t.store.retry}
              </Button>
            }
          />
        ) : !orders ? (
          <Skeleton className="h-40" />
        ) : orders.length === 0 ? (
          <EmptyState
            title={t.store.noOrdersTitle}
            body={t.store.noOrdersBody}
            action={
              <Link href={`/${locale}/shop`} className={buttonClasses('primary')}>
                {t.shop.continueShopping}
              </Link>
            }
          />
        ) : (
          <ul
            className="flex flex-col divide-y divide-line border-y border-line"
            data-testid="my-orders"
          >
            {orders.map((o) => (
              <li key={o.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
                <div>
                  <p className="font-medium text-ink" dir="ltr">
                    {o.order_number}
                  </p>
                  <p className="text-sm text-ink-muted">{date.format(new Date(o.placed_at))}</p>
                </div>
                <div className="flex items-center gap-4">
                  <Badge
                    tone={
                      o.status === 'delivered'
                        ? 'success'
                        : o.status === 'cancelled'
                          ? 'danger'
                          : 'accent'
                    }
                  >
                    {status[o.status] ?? o.status}
                  </Badge>
                  <Price amountMinor={o.total_minor} locale={locale} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
