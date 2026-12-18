import { Alert } from '@fc/design-system';
import { getMessages, type Locale } from '@fc/i18n';

/** Shows the result of the last form action (from ?ok= / ?error= in the URL). */
export function ActionFeedback({
  locale,
  params,
}: {
  locale: Locale;
  params: Record<string, string | string[] | undefined>;
}) {
  const m = getMessages(locale);
  const errors = m.errors as Record<string, string>;
  const extra = m.admin.errorCodes as Record<string, string>;
  if (typeof params.error === 'string') {
    const code = params.error;
    return <Alert tone="danger" title={extra[code] ?? errors[code] ?? errors.generic!} />;
  }
  if (params.ok) return <Alert tone="success" title={m.admin.saved} />;
  return null;
}
