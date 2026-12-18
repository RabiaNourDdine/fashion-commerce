import { notFound } from 'next/navigation';
import { DIRECTIONS, DIRECTION_INFO } from '@fc/design-system';
import { isLocale } from '@fc/i18n';

export const metadata = { title: 'Design directions' };

/** Phase 3 review index: the two proposed directions, each as a style guide and a store preview. */
export default async function DesignIndex({ params }: PageProps<'/[locale]/design'>) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const ar = locale === 'ar';
  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-10 px-6 py-16">
      <h1 className="fc-display text-4xl">
        {ar ? 'اتجاهات التصميم المقترحة' : 'Proposed design directions'}
      </h1>
      <p className="text-ink-muted">
        {ar
          ? 'اختر اتجاهاً واحداً. الاتجاه المختار يصبح هوية المتجر والتطبيق.'
          : 'Choose one direction. The chosen one becomes the identity of the store and the app.'}
      </p>
      <ul className="flex flex-col gap-8">
        {DIRECTIONS.map((d) => (
          <li key={d} className="flex flex-col gap-2 border-t border-line pt-6">
            <h2 className="fc-display text-2xl">{DIRECTION_INFO[d][locale]}</h2>
            <p className="text-ink-muted">
              {ar ? DIRECTION_INFO[d].summaryAr : DIRECTION_INFO[d].summaryEn}
            </p>
            <p className="flex gap-6">
              <a className="underline" href={`/${locale}/preview/${d}`}>
                {ar ? 'معاينة المتجر' : 'Store preview'}
              </a>
              <a className="underline" href={`/${locale}/design/${d}`}>
                {ar ? 'دليل الأسلوب' : 'Style guide'}
              </a>
            </p>
          </li>
        ))}
      </ul>
    </main>
  );
}
