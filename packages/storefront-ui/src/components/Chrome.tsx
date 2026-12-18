import { brand, Icon } from '@fc/design-system';
import { getMessages, interpolate, type Locale } from '@fc/i18n';

export function SiteHeader({
  locale,
  bagCount = 0,
  languageHref,
}: {
  locale: Locale;
  bagCount?: number;
  languageHref?: string;
}) {
  const t = getMessages(locale).shop;
  const other = locale === 'ar' ? 'English' : 'العربية';
  return (
    <header className="border-b border-line bg-canvas">
      <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-3 md:px-8">
        <button
          type="button"
          className="flex size-11 items-center justify-center md:hidden"
          aria-label={t.menu}
        >
          <Icon name="menu" />
        </button>
        <a href="#" className="fc-display text-lg whitespace-nowrap text-ink md:text-2xl">
          {brand.name}
        </a>
        <nav aria-label={t.menu} className="ms-6 hidden gap-6 text-sm md:flex">
          {[t.women, t.men, t.newIn, t.sale].map((label) => (
            <a key={label} href="#" className="py-2 text-ink hover:underline">
              {label}
            </a>
          ))}
        </nav>
        <div className="ms-auto flex items-center gap-1">
          {languageHref ? (
            <a
              href={languageHref}
              hrefLang={locale === 'ar' ? 'en' : 'ar'}
              className="me-2 hidden text-sm text-ink-muted underline sm:inline"
            >
              {other}
            </a>
          ) : null}
          <a
            href="#"
            className="flex size-11 items-center justify-center text-ink"
            aria-label={t.search}
          >
            <Icon name="search" />
          </a>
          <a
            href="#"
            className="hidden size-11 items-center justify-center text-ink sm:flex"
            aria-label={t.account}
          >
            <Icon name="user" />
          </a>
          <a
            href="#"
            className="relative flex size-11 items-center justify-center text-ink"
            aria-label={interpolate(t.bagCount, { count: bagCount })}
          >
            <Icon name="bag" />
            {bagCount > 0 ? (
              <span
                aria-hidden
                className="absolute end-1 top-1 flex size-4.5 items-center justify-center rounded-full bg-accent text-[0.65rem] font-medium text-accent-ink"
              >
                {bagCount}
              </span>
            ) : null}
          </a>
        </div>
      </div>
    </header>
  );
}

export function SiteFooter({ locale }: { locale: Locale }) {
  const t = getMessages(locale).shop;
  return (
    <footer className="mt-24 border-t border-line bg-surface">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 md:grid-cols-3 md:px-8">
        <p className="fc-display text-2xl text-ink">{brand.name}</p>
        <nav aria-label={t.footerHelp} className="flex flex-col gap-2 text-sm">
          {[t.footerContact, t.footerReturns, t.trackTitle].map((l) => (
            <a key={l} href="#" className="w-fit py-1 text-ink hover:underline">
              {l}
            </a>
          ))}
        </nav>
        <nav aria-label={t.footerTerms} className="flex flex-col gap-2 text-sm">
          {[t.footerTerms, t.footerPrivacy].map((l) => (
            <a key={l} href="#" className="w-fit py-1 text-ink hover:underline">
              {l}
            </a>
          ))}
        </nav>
      </div>
    </footer>
  );
}
