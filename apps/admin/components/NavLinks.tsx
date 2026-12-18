'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cx } from '@fc/design-system';

export function NavLinks({ items }: { items: { href: string; label: string }[] }) {
  const path = usePathname();
  return (
    <ul className="flex flex-col gap-0.5">
      {items.map((item) => {
        const active =
          item.href === '/' ? path === '/' : path === item.href || path.startsWith(item.href + '/');
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={active ? 'page' : undefined}
              className={cx(
                'flex min-h-10 items-center rounded-control px-3 text-sm',
                active ? 'bg-accent-soft font-medium text-accent' : 'text-ink hover:bg-raised',
              )}
            >
              {item.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
