import type { Locale } from '@fc/i18n';
import { setLanguage } from '../lib/actions';

export function LanguageSwitch({ locale }: { locale: Locale }) {
  const other = locale === 'ar' ? 'en' : 'ar';
  return (
    <form action={setLanguage}>
      <input type="hidden" name="locale" value={other} />
      <button
        type="submit"
        className="text-sm text-ink-muted underline underline-offset-4"
        lang={other}
      >
        {other === 'ar' ? 'العربية' : 'English'}
      </button>
    </form>
  );
}
