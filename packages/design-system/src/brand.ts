/**
 * TEMPORARY brand identity (decision Q1 pending). Every app reads the brand from here,
 * so the final name/logo can be swapped in one place without touching screens.
 */
export const brand = {
  name: 'Maison Placeholder',
  shortName: 'MP',
  isPlaceholder: true,
  supportEmail: 'support@example.com',
} as const;

export type Brand = typeof brand;
