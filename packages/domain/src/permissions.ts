/**
 * Permission codes. The authoritative assignment of permissions to roles lives in the
 * database (roles / role_permissions, ADR-10); these codes are the shared vocabulary.
 * Hiding a button is never authorization: the database re-checks every permission.
 */
export const PERMISSIONS = [
  'catalog.view',
  'catalog.create',
  'catalog.edit',
  'catalog.publish',
  'catalog.delete',
  'costs.view',
  'inventory.view',
  'inventory.adjust',
  'inventory.receive',
  'orders.view',
  'orders.update_status',
  'orders.cancel',
  'orders.edit',
  'orders.refund',
  'customers.view',
  'customers.view_pii',
  'customers.edit',
  'suppliers.view',
  'suppliers.manage',
  'purchasing.manage',
  'marketing.manage',
  'shipping.manage',
  'content.manage',
  'analytics.view',
  'analytics.view_financials',
  'staff.manage',
  'settings.manage',
  'audit.view',
] as const;

export type Permission = (typeof PERMISSIONS)[number];

export function isPermission(value: string): value is Permission {
  return (PERMISSIONS as readonly string[]).includes(value);
}
