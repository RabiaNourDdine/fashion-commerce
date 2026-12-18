import type { Locale } from '@fc/i18n';
import type { GarmentKind } from '../components/GarmentArt';

/**
 * SAMPLE content for the Phase 3 design previews only. Not real products, prices or
 * delivery fees (those come from the catalog and from decisions Q17–Q19).
 */
type L = Record<Locale, string>;

export interface SampleColour {
  code: string;
  hex: string;
  name: L;
}

export interface SampleProduct {
  slug: string;
  kind: GarmentKind;
  name: L;
  priceMinor: number;
  compareAtMinor?: number;
  isNew?: boolean;
  stock: 'in_stock' | 'low_stock' | 'out_of_stock';
  colours: SampleColour[];
}

const c = (code: string, hex: string, ar: string, en: string): SampleColour => ({
  code,
  hex,
  name: { ar, en },
});

export const SAMPLE_PRODUCTS: SampleProduct[] = [
  {
    slug: 'linen-overshirt',
    kind: 'shirt',
    name: { ar: 'قميص كتان فضفاض', en: 'Linen overshirt' },
    priceMinor: 890_000,
    isNew: true,
    stock: 'in_stock',
    colours: [c('sand', '#c8b38e', 'رملي', 'Sand'), c('indigo', '#2b3a67', 'نيلي', 'Indigo')],
  },
  {
    slug: 'long-wool-coat',
    kind: 'coat',
    name: { ar: 'معطف صوف طويل', en: 'Long wool coat' },
    priceMinor: 2_450_000,
    compareAtMinor: 2_900_000,
    stock: 'low_stock',
    colours: [c('camel', '#a87b4f', 'جملي', 'Camel')],
  },
  {
    slug: 'silk-shirt-dress',
    kind: 'dress',
    name: { ar: 'فستان قميص من الحرير', en: 'Silk shirt dress' },
    priceMinor: 1_680_000,
    isNew: true,
    stock: 'in_stock',
    colours: [c('navy', '#1f2b4d', 'كحلي', 'Navy'), c('olive', '#6b6b3a', 'زيتي', 'Olive')],
  },
  {
    slug: 'pleated-trousers',
    kind: 'trousers',
    name: { ar: 'سروال بثنيات أمامية', en: 'Pleated trousers' },
    priceMinor: 740_000,
    stock: 'in_stock',
    colours: [c('charcoal', '#3b3d42', 'فحمي', 'Charcoal'), c('stone', '#b7ae9c', 'حجري', 'Stone')],
  },
  {
    slug: 'leather-loafers',
    kind: 'loafer',
    name: { ar: 'حذاء جلد بدون رباط', en: 'Leather loafers' },
    priceMinor: 1_290_000,
    stock: 'low_stock',
    colours: [c('brown', '#5a3825', 'بني', 'Brown')],
  },
  {
    slug: 'embroidered-velvet-jacket',
    kind: 'jacket',
    name: { ar: 'سترة مخملية مطرّزة', en: 'Embroidered velvet jacket' },
    priceMinor: 2_100_000,
    isNew: true,
    stock: 'in_stock',
    colours: [c('garnet', '#6e1f36', 'عنابي', 'Garnet')],
  },
  {
    slug: 'heavy-cotton-tee',
    kind: 'tee',
    name: { ar: 'قميص قطني سميك', en: 'Heavy cotton tee' },
    priceMinor: 290_000,
    stock: 'in_stock',
    colours: [c('white', '#ecebe6', 'أبيض', 'White'), c('black', '#26262a', 'أسود', 'Black')],
  },
  {
    slug: 'wool-blend-cardigan',
    kind: 'jacket',
    name: { ar: 'سترة صوف محبوكة', en: 'Wool-blend cardigan' },
    priceMinor: 960_000,
    compareAtMinor: 1_150_000,
    stock: 'out_of_stock',
    colours: [c('oat', '#d4c6a8', 'شوفاني', 'Oat')],
  },
];

export const SAMPLE_SIZES = [
  { code: 's', label: 'S', available: true },
  { code: 'm', label: 'M', available: true },
  { code: 'l', label: 'L', available: false },
  { code: 'xl', label: 'XL', available: true },
];

export const SAMPLE_WILAYAS: { id: number; ar: string; en: string }[] = [
  { id: 16, ar: '16 - الجزائر', en: '16 - Alger' },
  { id: 31, ar: '31 - وهران', en: '31 - Oran' },
  { id: 25, ar: '25 - قسنطينة', en: '25 - Constantine' },
  { id: 9, ar: '09 - البليدة', en: '09 - Blida' },
];

export const PREVIEW_COPY: Record<
  Locale,
  {
    notice: string;
    heroTitle: string;
    heroBody: string;
    shopWomen: string;
    shopMen: string;
    newIn: string;
    productSection: string;
    checkoutSection: string;
    trackSection: string;
    details: string;
    deliveryDetails: string;
    sampleOrder: string;
    styleGuide: string;
    preview: string;
  }
> = {
  ar: {
    notice: 'صفحة عيّنة لاتجاه التصميم «{direction}». المنتجات والأسعار ورسوم التوصيل أمثلة فقط.',
    heroTitle: 'ملابس يومية تُخاط لتدوم سنوات',
    heroBody:
      'تشكيلة الموسم للنساء والرجال، بأقمشة طبيعية وقصّات هادئة. الدفع عند الاستلام في كل الولايات المخدومة.',
    shopWomen: 'تسوّقي للنساء',
    shopMen: 'تسوّق للرجال',
    newIn: 'وصل حديثاً',
    productSection: 'صفحة المنتج',
    checkoutSection: 'الحقيبة وإتمام الطلب',
    trackSection: 'تتبّع الطلب',
    details:
      'كتان مغسول بنسبة 100٪. قصّة واسعة، أزرار من الصدف. يُغسل في الماء البارد ويُجفف في الظل.',
    deliveryDetails: 'نتصل بك لتأكيد الطلب قبل الشحن. يمكنك إلغاء طلبك قبل التأكيد.',
    sampleOrder: 'FC-2026-000128',
    styleGuide: 'دليل الأسلوب',
    preview: 'معاينة المتجر',
  },
  en: {
    notice:
      'Sample page for the “{direction}” design direction. Products, prices and delivery fees are examples only.',
    heroTitle: 'Everyday clothes, cut to last for years',
    heroBody:
      'The season’s pieces for women and men, in natural fabrics and quiet cuts. Cash on delivery in every wilaya we serve.',
    shopWomen: 'Shop women',
    shopMen: 'Shop men',
    newIn: 'New in',
    productSection: 'Product page',
    checkoutSection: 'Bag and checkout',
    trackSection: 'Order tracking',
    details:
      '100% washed linen. Relaxed fit, mother-of-pearl buttons. Wash cold, dry in the shade.',
    deliveryDetails:
      'We call you to confirm the order before shipping. You can cancel until it is confirmed.',
    sampleOrder: 'FC-2026-000128',
    styleGuide: 'Style guide',
    preview: 'Store preview',
  },
};
