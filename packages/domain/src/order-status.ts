/**
 * Status vocabularies (see docs/BUSINESS_RULES.md). Which transitions are allowed is
 * data in the database (order_status_transitions, ADR-10), not code in this package.
 */
export const ORDER_STATUSES = [
  'pending',
  'confirmed',
  'preparing',
  'shipped',
  'out_for_delivery',
  'delivered',
  'cancelled',
  'failed_delivery',
  'returned',
  'partially_returned',
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const PAYMENT_STATUSES = [
  'unpaid',
  'paid',
  'failed',
  'partially_refunded',
  'refunded',
] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const SALES_CHANNELS = ['web', 'android', 'admin'] as const;
export type SalesChannel = (typeof SALES_CHANNELS)[number];
