import { z } from 'zod';
import { normalizeAlgerianMobile } from './phone';

/**
 * Checkout contracts shared by the Commerce API and its clients (web, Android).
 * Clients send intent only (variants, quantities, address, coupon). Prices and totals
 * are always computed by the database pricing engine (ADR-05); the only number a
 * client sends back is the total it was shown, so a changed price is refused, not charged.
 */

const variantLineSchema = z.object({
  variant_id: z.uuid(),
  quantity: z.int().min(1).max(99),
});

const phoneInputSchema = z.string().transform((value, ctx) => {
  const normalized = normalizeAlgerianMobile(value);
  if (!normalized) {
    ctx.addIssue({ code: 'custom', message: 'invalid_phone' });
    return z.NEVER;
  }
  return normalized;
});

export const checkoutAddressSchema = z.object({
  region_id: z.int().min(1).max(99),
  municipality_id: z.int().positive(),
  address_line: z.string().trim().min(3).max(300),
  landmark: z.string().trim().max(200).optional(),
});

export const quoteRequestSchema = z.object({
  locale: z.string().max(5).optional(),
  items: z.array(variantLineSchema).min(1).max(50),
  address: checkoutAddressSchema.pick({ region_id: true }).optional(),
  shipping_method: z
    .string()
    .regex(/^[a-z_]+$/)
    .max(40)
    .optional(),
  coupon_code: z.string().trim().max(32).optional(),
});
export type QuoteRequest = z.input<typeof quoteRequestSchema>;

export const placeOrderRequestSchema = z.object({
  locale: z.string().max(5).optional(),
  channel: z.enum(['web', 'android']).default('web'),
  items: z.array(variantLineSchema).min(1).max(50),
  contact: z.object({
    full_name: z.string().trim().min(2).max(120),
    phone: phoneInputSchema,
  }),
  address: checkoutAddressSchema,
  shipping_method: z
    .string()
    .regex(/^[a-z_]+$/)
    .max(40),
  pickup_point_id: z.uuid().optional(),
  coupon_code: z.string().trim().max(32).optional(),
  customer_note: z.string().trim().max(500).optional(),
  /** The total the customer saw in the last quote, in minor units. */
  expected_total_minor: z.int().nonnegative(),
});
export type PlaceOrderRequest = z.input<typeof placeOrderRequestSchema>;

export const trackOrderQuerySchema = z.object({
  order_number: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{1,6}-\d{4}-\d{6}$/),
  phone: phoneInputSchema,
});
export type TrackOrderQuery = z.input<typeof trackOrderQuerySchema>;

const quoteLineSchema = z.object({
  variant_id: z.uuid(),
  sku: z.string(),
  name: z.string().nullable(),
  variant_label: z.string().nullable(),
  image_path: z.string().nullable(),
  quantity: z.number(),
  unit_price_minor: z.number(),
  compare_at_price_minor: z.number().nullable(),
  line_subtotal_minor: z.number(),
  discount_minor: z.number(),
  line_total_minor: z.number(),
});

const quoteProblemSchema = z.looseObject({ code: z.string() });

export const quoteResponseSchema = z.object({
  currency: z.string(),
  lines: z.array(quoteLineSchema),
  subtotal_minor: z.number(),
  discount_minor: z.number(),
  shipping_minor: z.number(),
  total_minor: z.number(),
  coupon: z
    .object({
      code: z.string(),
      status: z.enum(['applied', 'rejected']),
      reason: z.string().optional(),
      discount_minor: z.number().optional(),
    })
    .nullable(),
  shipping: z
    .object({
      method: z.string(),
      charged_minor: z.number(),
      free_over_minor: z.number().nullable(),
      est_days_min: z.number().nullable(),
      est_days_max: z.number().nullable(),
      requires_pickup_point: z.boolean(),
    })
    .nullable(),
  errors: z.array(quoteProblemSchema),
  warnings: z.array(quoteProblemSchema),
});
export type QuoteResponse = z.infer<typeof quoteResponseSchema>;

export const placeOrderResponseSchema = z.object({
  order_id: z.uuid(),
  order_number: z.string(),
  status: z.string(),
  total_minor: z.number(),
  currency: z.string(),
  placed_at: z.string(),
  replayed: z.boolean(),
});
export type PlaceOrderResponse = z.infer<typeof placeOrderResponseSchema>;

export const trackOrderResponseSchema = z.object({
  order_number: z.string(),
  status: z.string(),
  placed_at: z.string(),
  total_minor: z.number(),
  currency: z.string(),
  item_count: z.number().nullable(),
  history: z.array(z.object({ status: z.string(), at: z.string() })).nullable(),
  tracking_numbers: z.array(z.string()).nullable(),
});
export type TrackOrderResponse = z.infer<typeof trackOrderResponseSchema>;
