import type { ReactNode } from 'react';
import { brand, Icon } from '@fc/design-system';
import { getMessages, interpolate, type Locale } from '@fc/i18n';

/** Where the header and footer link to. Defaults to '#' for the design previews. */
export interface StoreLinks {
  home: string;
  women: string;
  men: string;
  newIn: string;
  search: string;
  account: string;
  bag: string;
  track: string;
  staff?: string;
}

const PREVIEW_LINKS: StoreLinks = {
  home: '#',
  women: '#',
  men: '#',
  newIn: '#',
  search: '#',
  account: '#',
  bag: '#',
  track: '#',
};

export function SiteHeader({
  locale,
  bagCount = 0,
  bag,
  languageHref,
  links = PREVIEW_LINKS,
  current,
}: {
  locale: Locale;
  bagCount?: number;
  /** Replaces the bag link (e.g. a client component that reads the live cart). */
  bag?: ReactNode;
  languageHref?: string;
  links?: StoreLinks;
  /** The nav entry for the current page, for aria-current. */
  current?: 'women' | 'men' | 'newIn';
}) {
  const t = getMessages(locale).shop;
  const other = locale === 'ar' ? 'English' : 'العربية';
  const nav = [
    { key: 'women', label: t.women, href: links.women },
    { key: 'men', label: t.men, href: links.men },
    { key: 'newIn', label: t.newIn, href: links.newIn },
  ] as const;
  return (
    <header className="relative border-b border-line bg-canvas">
      <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-3 md:px-8">
        {/* Phone menu: native details/summary, works without JavaScript. */}
        <details className="group md:hidden">
          <summary
            className="flex size-11 cursor-pointer list-none items-center justify-center [&::-webkit-details-marker]:hidden"
            aria-label={t.menu}
          >
            <Icon name="menu" className="group-open:hidden" />
            <Icon name="close" className="hidden group-open:block" />
          </summary>
          <nav
            aria-label={t.menu}
            className="absolute inset-x-0 top-full z-20 flex flex-col border-b border-line bg-canvas px-4 py-2 shadow-sm"
          >
            {nav.map((n) => (
              <a
                key={n.key}
                href={n.href}
                aria-current={current === n.key ? 'page' : undefined}
                className="flex min-h-12 items-center border-b border-line text-lg text-ink last:border-0 aria-[current=page]:font-medium"
              >
                {n.label}
              </a>
            ))}
            <a href={links.account} className="flex min-h-12 items-center text-ink">
              {t.account}
            </a>
            <a href={links.track} className="flex min-h-12 items-center text-ink">
              {t.trackTitle}
            </a>
            {languageHref ? (
              <a
                href={languageHref}
                hrefLang={locale === 'ar' ? 'en' : 'ar'}
                className="flex min-h-12 items-center text-ink-muted underline"
              >
                {other}
              </a>
            ) : null}
          </nav>
        </details>
        <a href={links.home} className="fc-display text-lg whitespace-nowrap text-ink md:text-2xl">
          {brand.name}
        </a>
        <nav aria-label={t.menu} className="ms-6 hidden gap-6 text-sm md:flex">
          {nav.map((n) => (
            <a
              key={n.key}
              href={n.href}
              aria-current={current === n.key ? 'page' : undefined}
              className="py-2 text-ink underline-offset-8 hover:underline aria-[current=page]:underline"
            >
              {n.label}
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
            href={links.search}
            className="flex size-11 items-center justify-center text-ink"
            aria-label={t.search}
          >
            <Icon name="search" />
          </a>
          <a
            href={links.account}
            className="hidden size-11 items-center justify-center text-ink sm:flex"
            aria-label={t.account}
          >
            <Icon name="user" />
          </a>
          {bag ?? <BagLink href={links.bag} count={bagCount} label={t.bagCount} />}
        </div>
      </div>
    </header>
  );
}

export function BagLink({ href, count, label }: { href: string; count: number; label: string }) {
  return (
    <a
      href={href}
      className="relative flex size-11 items-center justify-center text-ink"
      aria-label={interpolate(label, { count })}
    >
      <Icon name="bag" />
      {count > 0 ? (
        <span
          aria-hidden
          className="absolute end-1 top-1 flex size-4.5 items-center justify-center rounded-full bg-accent text-[0.65rem] font-medium text-accent-ink"
        >
          {count}
        </span>
      ) : null}
    </a>
  );
}

export function SiteFooter({
  locale,
  links = PREVIEW_LINKS,
}: {
  locale: Locale;
  links?: StoreLinks;
}) {
  const t = getMessages(locale).shop;
  const groups = [
    {
      label: t.footerShop,
      items: [
        { label: t.women, href: links.women },
        { label: t.men, href: links.men },
        { label: t.newIn, href: links.newIn },
      ],
    },
    {
      label: t.footerHelp,
      items: [
        { label: t.trackTitle, href: links.track },
        { label: t.account, href: links.account },
        ...(links.staff ? [{ label: t.footerStaff, href: links.staff }] : []),
      ],
    },
  ];
  return (
    <footer className="mt-24 border-t border-line bg-surface">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 md:grid-cols-3 md:px-8">
        <div className="flex flex-col gap-2">
          <p className="fc-display text-2xl text-ink">{brand.name}</p>
          <p className="text-sm text-ink-muted">{t.codNote}</p>
        </div>
        {groups.map((g) => (
          <nav key={g.label} aria-label={g.label} className="flex flex-col gap-1 text-sm">
            <p className="mb-1 font-medium text-ink">{g.label}</p>
            {g.items.map((l) => (
              <a key={l.label} href={l.href} className="w-fit py-1.5 text-ink hover:underline">
                {l.label}
              </a>
            ))}
          </nav>
        ))}
      </div>
    </footer>
  );
}
