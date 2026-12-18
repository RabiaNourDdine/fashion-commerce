import type { Metadata } from 'next';
import { revalidatePath } from 'next/cache';
import { Badge, Button, Checkbox, TextField } from '@fc/design-system';
import type { Json } from '@fc/db-types';
import { ActionFeedback } from '../../../components/Feedback';
import { PageHeader } from '../../../components/PageHeader';
import { done } from '../../../lib/feedback';
import { adminText } from '../../../lib/locale';
import { requirePermission, staffSession } from '../../../lib/session';

export const metadata: Metadata = { title: 'Settings' };

// Settings whose meaning is fixed by an owner decision or by code are shown but not edited here.
const LOCKED = new Set([
  'store.default_currency',
  'store.default_country',
  'orders.number_prefix',
  'inventory.costing_method',
  'store.demo_data',
]);

async function saveSetting(form: FormData) {
  'use server';
  const key = String(form.get('key'));
  const type = String(form.get('type'));
  if (LOCKED.has(key)) done('/settings', { message: 'forbidden' });
  const raw = String(form.get('value') ?? '').trim();
  let value: NonNullable<Json>;
  if (type === 'boolean') value = form.get('value') === 'on';
  else if (type === 'number') {
    if (!/^\d+$/.test(raw)) done('/settings', { message: 'invalid_request' });
    value = Number(raw);
  } else if (type === 'null') {
    // An undecided value stays undecided until someone enters one.
    if (raw === '') done('/settings');
    value = /^\d+$/.test(raw) ? Number(raw) : raw;
  } else value = raw;
  const { supabase } = await staffSession();
  const { error } = await supabase.from('store_settings').update({ value }).eq('key', key);
  revalidatePath('/settings');
  done('/settings', error);
}

export default async function Settings({ searchParams }: PageProps<'/settings'>) {
  const { supabase } = await requirePermission('settings.manage');
  const { t, locale } = await adminText();
  const { data } = await supabase
    .from('store_settings')
    .select('key, value, is_public, description')
    .order('key');
  const names = t.settings.names as Record<string, string>;

  return (
    <>
      <PageHeader title={t.nav.settings} description={t.settings.intro} />
      <div className="mb-4">
        <ActionFeedback locale={locale} params={await searchParams} />
      </div>
      <ul className="flex max-w-3xl flex-col divide-y divide-line border-y border-line">
        {(data ?? []).map((s) => {
          const type = s.value === null ? 'null' : typeof s.value;
          const locked = LOCKED.has(s.key);
          return (
            <li key={s.key} className="py-4">
              <form action={saveSetting} className="flex flex-wrap items-end justify-between gap-4">
                <input type="hidden" name="key" value={s.key} />
                <input type="hidden" name="type" value={type} />
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{names[s.key.replaceAll('.', '_')] ?? s.key}</p>
                  <p className="text-xs text-ink-muted" dir="ltr">
                    {s.key}
                  </p>
                  {s.is_public ? <Badge tone="neutral">{t.settings.public}</Badge> : null}
                </div>
                <fieldset disabled={locked} className="flex items-end gap-3">
                  {type === 'boolean' ? (
                    <Checkbox
                      label={t.settings.enabled}
                      name="value"
                      defaultChecked={s.value === true}
                    />
                  ) : (
                    <div className="w-40">
                      <TextField
                        label={t.settings.value}
                        name="value"
                        dir="ltr"
                        defaultValue={s.value === null ? '' : String(s.value)}
                      />
                    </div>
                  )}
                  {locked ? (
                    <span className="text-xs text-ink-muted">{t.settings.locked}</span>
                  ) : (
                    <Button type="submit" size="sm" variant="secondary">
                      {t.save}
                    </Button>
                  )}
                </fieldset>
              </form>
            </li>
          );
        })}
      </ul>
    </>
  );
}
