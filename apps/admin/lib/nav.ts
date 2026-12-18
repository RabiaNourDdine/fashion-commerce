import type { Messages } from '@fc/i18n';

type AdminText = Messages['admin'];

export interface NavItem {
  href: string;
  label: keyof AdminText['nav'];
  permission?: string;
}

/** Sidebar sections. Each one shows only when the staff member holds its permission. */
export const NAV: NavItem[] = [
  { href: '/', label: 'dashboard' },
  { href: '/orders', label: 'orders', permission: 'orders.view' },
  { href: '/products', label: 'products', permission: 'catalog.view' },
  { href: '/categories', label: 'categories', permission: 'catalog.view' },
  { href: '/inventory', label: 'inventory', permission: 'inventory.view' },
  { href: '/customers', label: 'customers', permission: 'customers.view' },
  { href: '/shipping', label: 'shipping', permission: 'shipping.manage' },
  { href: '/promotions', label: 'promotions', permission: 'marketing.manage' },
  { href: '/staff', label: 'staff', permission: 'staff.manage' },
  { href: '/settings', label: 'settings', permission: 'settings.manage' },
];
