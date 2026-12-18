import { useSyncExternalStore } from 'react';
import type { GarmentKind } from '@fc/storefront-ui';

/* Sample data for the browser demo only. Everything is kept in this browser (localStorage). */

export type Gender = 'women' | 'men';
export type Status = 'pending' | 'confirmed' | 'shipped' | 'delivered' | 'cancelled';
export interface Colour {
  code: string;
  hex: string;
  name: { ar: string; en: string };
}
export interface Product {
  id: string;
  name: string;
  gender: Gender;
  category: string;
  kind: GarmentKind;
  priceMinor: number;
  compareAtMinor?: number;
  colours: Colour[];
  stock: Record<string, number>;
  published: boolean;
  isNew?: boolean;
  description: string;
}
export interface CartLine {
  productId: string;
  size: string;
  colour: string;
  qty: number;
}
export interface OrderLine {
  productId: string;
  name: string;
  size: string;
  colour: string;
  qty: number;
  unitMinor: number;
}
export interface Order {
  number: string;
  createdAt: string;
  customer: { name: string; phone: string; wilaya: number; commune: string; address: string };
  lines: OrderLine[];
  subtotal: number;
  shipping: number;
  discount: number;
  total: number;
  coupon?: string;
  status: Status;
  history: { status: Status; at: string; note?: string }[];
}
export interface Coupon {
  code: string;
  percent: number;
  active: boolean;
}
export interface State {
  products: Product[];
  orders: Order[];
  cart: CartLine[];
  coupons: Coupon[];
  rates: Record<number, number>;
  seq: number;
  staff: boolean;
}

export const CATEGORIES: Record<string, string> = {
  dresses: 'فساتين',
  shirts: 'قمصان',
  tops: 'تيشيرتات',
  trousers: 'سراويل',
  outerwear: 'معاطف وسترات',
  shoes: 'أحذية',
};
export const KIND_FOR: Record<string, GarmentKind> = {
  dresses: 'dress',
  shirts: 'shirt',
  tops: 'tee',
  trousers: 'trousers',
  outerwear: 'coat',
  shoes: 'loafer',
};
export const SIZES = ['S', 'M', 'L', 'XL'];
export const WILAYAS: { id: number; name: string }[] = [
  { id: 16, name: '16 - الجزائر' },
  { id: 31, name: '31 - وهران' },
  { id: 25, name: '25 - قسنطينة' },
  { id: 9, name: '09 - البليدة' },
  { id: 47, name: '47 - غرداية' },
];
export const STATUS_AR: Record<Status, string> = {
  pending: 'بانتظار التأكيد',
  confirmed: 'مؤكَّد',
  shipped: 'مع شركة التوصيل',
  delivered: 'تم التسليم',
  cancelled: 'ملغى',
};
export const NEXT: Record<Status, Status[]> = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['shipped', 'cancelled'],
  shipped: ['delivered'],
  delivered: [],
  cancelled: [],
};

const c = (code: string, hex: string, ar: string, en: string): Colour => ({
  code,
  hex,
  name: { ar, en },
});
const stock = (s: number, m: number, l: number, xl: number) => ({ S: s, M: m, L: l, XL: xl });

function seed(): State {
  const p = (
    x: Omit<Product, 'kind' | 'published' | 'description'> & { description?: string },
  ): Product => ({
    ...x,
    kind: x.category === 'outerwear' && x.gender === 'men' ? 'jacket' : KIND_FOR[x.category],
    published: true,
    description:
      x.description ?? 'قطعة من مجموعة الموسم، خامة طبيعية وقصّة هادئة. الدفع عند الاستلام.',
  });
  return {
    products: [
      p({
        id: 'p1',
        name: 'فستان قميص من الحرير',
        gender: 'women',
        category: 'dresses',
        priceMinor: 1_680_000,
        isNew: true,
        colours: [c('navy', '#1f2b4d', 'كحلي', 'Navy'), c('olive', '#6b6b3a', 'زيتي', 'Olive')],
        stock: stock(3, 5, 0, 2),
      }),
      p({
        id: 'p2',
        name: 'معطف صوف طويل',
        gender: 'women',
        category: 'outerwear',
        priceMinor: 2_450_000,
        compareAtMinor: 2_900_000,
        colours: [c('camel', '#a87b4f', 'جملي', 'Camel')],
        stock: stock(1, 2, 1, 0),
      }),
      p({
        id: 'p3',
        name: 'قميص كتان فضفاض',
        gender: 'men',
        category: 'shirts',
        priceMinor: 890_000,
        isNew: true,
        colours: [c('sand', '#c8b38e', 'رملي', 'Sand'), c('indigo', '#2b3a67', 'نيلي', 'Indigo')],
        stock: stock(4, 6, 6, 3),
      }),
      p({
        id: 'p4',
        name: 'سروال بثنيات أمامية',
        gender: 'men',
        category: 'trousers',
        priceMinor: 740_000,
        colours: [
          c('charcoal', '#3b3d42', 'فحمي', 'Charcoal'),
          c('stone', '#b7ae9c', 'حجري', 'Stone'),
        ],
        stock: stock(5, 5, 4, 2),
      }),
      p({
        id: 'p5',
        name: 'حذاء جلد بدون رباط',
        gender: 'men',
        category: 'shoes',
        priceMinor: 1_290_000,
        colours: [c('brown', '#5a3825', 'بني', 'Brown')],
        stock: stock(2, 2, 1, 1),
      }),
      p({
        id: 'p6',
        name: 'سترة مخملية مطرّزة',
        gender: 'women',
        category: 'outerwear',
        priceMinor: 2_100_000,
        isNew: true,
        colours: [c('garnet', '#6e1f36', 'عنابي', 'Garnet')],
        stock: stock(2, 3, 2, 1),
      }),
      p({
        id: 'p7',
        name: 'قميص قطني سميك',
        gender: 'women',
        category: 'tops',
        priceMinor: 290_000,
        colours: [c('white', '#ecebe6', 'أبيض', 'White'), c('black', '#26262a', 'أسود', 'Black')],
        stock: stock(8, 10, 8, 5),
      }),
      p({
        id: 'p8',
        name: 'سترة صوف محبوكة',
        gender: 'men',
        category: 'outerwear',
        priceMinor: 960_000,
        compareAtMinor: 1_150_000,
        colours: [c('oat', '#d4c6a8', 'شوفاني', 'Oat')],
        stock: stock(0, 0, 0, 0),
      }),
    ],
    orders: [],
    cart: [],
    coupons: [{ code: 'DEMO10', percent: 10, active: true }],
    rates: { 16: 40_000, 31: 60_000, 25: 60_000, 9: 45_000, 47: 80_000 },
    seq: 0,
    staff: false,
  };
}

const KEY = 'fc.demo.v1';
let state: State = load();
const listeners = new Set<() => void>();

function load(): State {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw) as State;
  } catch {
    /* storage unavailable: start from the sample data */
  }
  return seed();
}

export function update(fn: (s: State) => State) {
  state = fn(state);
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* ignore */
  }
  listeners.forEach((l) => l());
}

export function reset() {
  update(() => seed());
}

export function useStore(): State {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state,
  );
}

export const totalStock = (p: Product) => Object.values(p.stock).reduce((a, b) => a + b, 0);
export const stockLevel = (p: Product) => {
  const t = totalStock(p);
  return t === 0 ? 'out_of_stock' : t <= 4 ? 'low_stock' : 'in_stock';
};
export const now = () => new Date().toISOString();
export const dzd = (minor: number) =>
  `${new Intl.NumberFormat('ar-DZ-u-nu-latn').format(Math.round(minor / 100))} د.ج`;
export const when = (iso: string) =>
  new Intl.DateTimeFormat('ar-DZ-u-nu-latn', { dateStyle: 'medium', timeStyle: 'short' }).format(
    new Date(iso),
  );

/** Prices are recomputed from the product list on every quote, never taken from the cart. */
export function quote(s: State, wilaya: number | null, couponCode?: string) {
  const lines = s.cart
    .map((l) => {
      const p = s.products.find((x) => x.id === l.productId);
      return p ? { line: l, product: p, ok: p.published && (p.stock[l.size] ?? 0) >= l.qty } : null;
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);
  const subtotal = lines.reduce((a, x) => a + x.product.priceMinor * x.line.qty, 0);
  const coupon = s.coupons.find((c) => c.active && c.code === couponCode?.trim().toUpperCase());
  const discount = coupon ? Math.round((subtotal * coupon.percent) / 100) : 0;
  const shipping = wilaya ? (s.rates[wilaya] ?? 0) : 0;
  return { lines, subtotal, discount, shipping, total: subtotal - discount + shipping, coupon };
}
