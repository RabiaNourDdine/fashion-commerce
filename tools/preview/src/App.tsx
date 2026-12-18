import { useEffect, useState, type ReactNode } from 'react';
import {
  Alert,
  Badge,
  Button,
  EmptyState,
  Icon,
  TextField,
  SelectField,
  buttonClasses,
  brand,
  cx,
} from '@fc/design-system';
import {
  ColourPicker,
  GarmentArt,
  OrderSummary,
  Price,
  ProductCard,
  QuantityStepper,
  SiteFooter,
  SiteHeader,
  SizePicker,
  TrackingTimeline,
  type StoreLinks,
} from '@fc/storefront-ui';
import {
  CATEGORIES,
  KIND_FOR,
  NEXT,
  SIZES,
  STATUS_AR,
  WILAYAS,
  dzd,
  now,
  quote,
  reset,
  stockLevel,
  totalStock,
  update,
  useStore,
  when,
  type Gender,
  type Order,
  type Product,
  type Status,
} from './store';

/* ---------- hash router ---------- */
function useRoute() {
  const [hash, setHash] = useState(() => location.hash.slice(1) || '/admin');
  useEffect(() => {
    const on = () => {
      setHash(location.hash.slice(1) || '/admin');
      window.scrollTo(0, 0);
    };
    addEventListener('hashchange', on);
    return () => removeEventListener('hashchange', on);
  }, []);
  const [path, qs] = hash.split('?');
  return { parts: path.split('/').filter(Boolean), query: new URLSearchParams(qs) };
}
const go = (to: string) => (location.hash = to);

export function App() {
  const { parts, query } = useRoute();
  const admin = parts[0] === 'admin';
  return (
    <div className="min-h-screen bg-canvas text-ink">
      <DemoBar admin={admin} />
      {admin ? <Admin parts={parts.slice(1)} /> : <Store parts={parts} query={query} />}
    </div>
  );
}

function DemoBar({ admin }: { admin: boolean }) {
  return (
    <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 bg-ink px-4 py-2 text-center text-sm text-canvas">
      <span>نسخة تجريبية: البيانات وهمية وتُحفظ في متصفحك فقط.</span>
      <a href={admin ? '#/store' : '#/admin'} className="font-medium underline">
        {admin ? 'افتح المتجر' : 'افتح لوحة الإدارة'}
      </a>
      <button
        className="underline opacity-80"
        onClick={() => {
          if (confirm('إرجاع كل البيانات التجريبية إلى البداية؟')) {
            reset();
            go('/admin');
          }
        }}
      >
        إعادة البيانات
      </button>
    </div>
  );
}

/* =====================================================================
   STORE
   ===================================================================== */
const LINKS: StoreLinks = {
  home: '#/store',
  women: '#/women',
  men: '#/men',
  newIn: '#/shop?sort=new',
  search: '#/shop',
  account: '#/track',
  bag: '#/cart',
  track: '#/track',
  staff: '#/admin',
};

function Store({ parts, query }: { parts: string[]; query: URLSearchParams }) {
  const s = useStore();
  const count = s.cart.reduce((a, l) => a + l.qty, 0);
  const page = parts[0] === 'store' ? '' : (parts[0] ?? '');
  let body: ReactNode;
  if (page === '') body = <Home />;
  else if (page === 'women' || page === 'men') body = <Listing gender={page} query={query} />;
  else if (page === 'shop') body = <Listing query={query} />;
  else if (page === 'p') body = <ProductPage id={parts[1]} />;
  else if (page === 'cart') body = <Cart />;
  else if (page === 'checkout') body = <Checkout />;
  else if (page === 'done') body = <Done number={parts[1]} />;
  else if (page === 'track') body = <Track initial={parts[1]} />;
  else body = <NotFound />;
  return (
    <>
      <SiteHeader
        locale="ar"
        bagCount={count}
        links={LINKS}
        current={page === 'women' ? 'women' : page === 'men' ? 'men' : undefined}
      />
      <main className="min-h-[60vh]">{body}</main>
      <SiteFooter locale="ar" links={LINKS} />
    </>
  );
}

const card = (p: Product) => ({
  name: p.name,
  href: `#/p/${p.id}`,
  kind: p.kind,
  colourHexes: p.colours.map((c) => c.hex),
  colourNames: p.colours.map((c) => c.name.ar),
  priceMinor: p.priceMinor,
  compareAtMinor: p.compareAtMinor ?? null,
  isNew: p.isNew,
  stock: stockLevel(p),
});

function Grid({ items }: { items: Product[] }) {
  if (!items.length)
    return <EmptyState title="لا توجد منتجات هنا" body="جرّب قسماً آخر أو امسح البحث." />;
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 lg:grid-cols-4">
      {items.map((p) => (
        <ProductCard key={p.id} product={card(p)} locale="ar" />
      ))}
    </div>
  );
}

function Home() {
  const s = useStore();
  const latest = s.products
    .filter((p) => p.published)
    .slice(-8)
    .reverse();
  return (
    <>
      <section className="mx-auto grid max-w-7xl items-center gap-8 px-4 py-10 md:grid-cols-[1fr_1.1fr] md:gap-16 md:px-8 md:py-16">
        <div className="fc-frame order-first aspect-[3/4] max-h-[70vh] w-full bg-raised md:order-last">
          <GarmentArt kind="coat" colour="#D8C8AE" label="" />
        </div>
        <div className="flex flex-col gap-6">
          <h1 className="fc-display text-4xl leading-tight md:text-6xl">
            قطع الموسم، بخامات طبيعية
          </h1>
          <p className="max-w-prose text-lg text-ink-muted">
            ملابس للنساء والرجال بقصّات هادئة. الدفع عند الاستلام في كل الولايات التي نخدمها.
          </p>
          <div className="flex flex-wrap gap-3">
            <a href="#/women" className={buttonClasses('primary', 'lg')}>
              تسوّقي للنساء
            </a>
            <a href="#/men" className={buttonClasses('secondary', 'lg')}>
              تسوّق للرجال
            </a>
          </div>
        </div>
      </section>
      <section className="mx-auto max-w-7xl px-4 py-10 md:px-8">
        <div className="mb-8 flex items-baseline justify-between">
          <h2 className="fc-display text-3xl">وصل حديثاً</h2>
          <a href="#/shop" className="text-sm underline">
            عرض الكل
          </a>
        </div>
        <Grid items={latest} />
      </section>
      <section className="mx-auto max-w-7xl px-4 py-10 md:px-8">
        <h2 className="fc-display mb-6 text-3xl">الأقسام</h2>
        <div className="flex flex-wrap gap-3">
          {Object.entries(CATEGORIES).map(([k, v]) => (
            <a key={k} href={`#/shop?cat=${k}`} className={buttonClasses('secondary', 'md')}>
              {v}
            </a>
          ))}
        </div>
      </section>
    </>
  );
}

function Listing({ gender, query }: { gender?: Gender; query: URLSearchParams }) {
  const s = useStore();
  const [q, setQ] = useState(query.get('q') ?? '');
  const cat = query.get('cat') ?? '';
  const sort = query.get('sort') ?? 'new';
  const base = gender ? `#/${gender}` : '#/shop';
  const qsFor = (k: string, v: string) => {
    const n = new URLSearchParams(query);
    if (v) n.set(k, v);
    else n.delete(k);
    return `${base}?${n}`;
  };
  let items = s.products.filter(
    (p) =>
      p.published &&
      (!gender || p.gender === gender) &&
      (!cat || p.category === cat) &&
      (!q.trim() || p.name.includes(q.trim())),
  );
  if (sort === 'price_asc') items = [...items].sort((a, b) => a.priceMinor - b.priceMinor);
  else if (sort === 'price_desc') items = [...items].sort((a, b) => b.priceMinor - a.priceMinor);
  else items = [...items].reverse();
  const title = gender === 'women' ? 'النساء' : gender === 'men' ? 'الرجال' : 'كل المنتجات';
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 md:px-8">
      <h1 className="fc-display mb-6 text-4xl">{title}</h1>
      <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end">
        <div className="md:w-72">
          <TextField
            label="بحث"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="مثلاً: قميص"
          />
        </div>
        <div className="md:w-56">
          <SelectField
            label="القسم"
            value={cat}
            onChange={(e) => go(qsFor('cat', e.target.value).slice(1))}
          >
            <option value="">الكل</option>
            {Object.entries(CATEGORIES).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </SelectField>
        </div>
        <div className="md:w-56">
          <SelectField
            label="الترتيب"
            value={sort}
            onChange={(e) => go(qsFor('sort', e.target.value).slice(1))}
          >
            <option value="new">الأحدث</option>
            <option value="price_asc">السعر: من الأقل</option>
            <option value="price_desc">السعر: من الأعلى</option>
          </SelectField>
        </div>
        <p className="text-sm text-ink-muted md:ms-auto">{items.length} منتج</p>
      </div>
      <Grid items={items} />
    </div>
  );
}

function ProductPage({ id }: { id?: string }) {
  const s = useStore();
  const p = s.products.find((x) => x.id === id && x.published);
  const [size, setSize] = useState<string | null>(null);
  const [colour, setColour] = useState(p?.colours[0]?.code ?? '');
  const [qty, setQty] = useState(1);
  const [err, setErr] = useState('');
  const [added, setAdded] = useState(false);
  if (!p) return <NotFound />;
  const left = size ? (p.stock[size] ?? 0) : 0;
  const add = () => {
    if (!size) return setErr('اختر المقاس');
    if (left < qty) return setErr('الكمية غير متوفرة لهذا المقاس');
    update((st) => {
      const i = st.cart.findIndex(
        (l) => l.productId === p.id && l.size === size && l.colour === colour,
      );
      const cart = [...st.cart];
      if (i >= 0) cart[i] = { ...cart[i], qty: Math.min(cart[i].qty + qty, left) };
      else cart.push({ productId: p.id, size, colour, qty });
      return { ...st, cart };
    });
    setAdded(true);
  };
  return (
    <div className="mx-auto grid max-w-7xl gap-8 px-4 py-8 md:grid-cols-2 md:gap-16 md:px-8">
      <div className="fc-frame aspect-[3/4] w-full bg-raised">
        <GarmentArt
          kind={p.kind}
          colour={p.colours.find((c) => c.code === colour)?.hex ?? '#ccc'}
          label={p.name}
        />
      </div>
      <div className="flex flex-col gap-6">
        <a href={`#/${p.gender}`} className="text-sm text-ink-muted underline">
          {p.gender === 'women' ? 'النساء' : 'الرجال'} / {CATEGORIES[p.category]}
        </a>
        <h1 className="fc-display text-4xl">{p.name}</h1>
        <Price amountMinor={p.priceMinor} compareAtMinor={p.compareAtMinor} locale="ar" size="lg" />
        <p className="text-ink-muted">{p.description}</p>
        {totalStock(p) === 0 ? (
          <Alert tone="warning" title="نفدت الكمية">
            سيعود هذا المنتج قريباً.
          </Alert>
        ) : null}
        <ColourPicker locale="ar" colours={p.colours} value={colour} onChange={setColour} />
        <SizePicker
          locale="ar"
          sizes={SIZES.map((code) => ({ code, label: code, available: (p.stock[code] ?? 0) > 0 }))}
          value={size}
          onChange={(c) => {
            setSize(c);
            setErr('');
            setAdded(false);
          }}
          error={err || undefined}
        />
        {size && left > 0 && left <= 2 ? (
          <p className="text-sm text-warning">بقي {left} فقط بهذا المقاس</p>
        ) : null}
        <QuantityStepper
          locale="ar"
          value={qty}
          max={Math.max(1, Math.min(10, left || 10))}
          onChange={setQty}
        />
        <Button size="lg" onClick={add} disabled={totalStock(p) === 0}>
          <Icon name="bag" className="size-5" /> أضف إلى الحقيبة
        </Button>
        {added ? (
          <Alert tone="success" title="أُضيف إلى الحقيبة">
            <a href="#/cart" className="underline">
              اذهب إلى الحقيبة
            </a>
          </Alert>
        ) : null}
        <ul className="flex flex-col gap-2 border-t border-line pt-4 text-sm text-ink-muted">
          <li className="flex items-center gap-2">
            <Icon name="cash" className="size-4" /> الدفع نقداً عند الاستلام
          </li>
          <li className="flex items-center gap-2">
            <Icon name="truck" className="size-4" /> التوصيل حسب الولاية
          </li>
        </ul>
      </div>
    </div>
  );
}

function Cart() {
  const s = useStore();
  const [code, setCode] = useState(() => sessionStorage.getItem('fc.demo.coupon') ?? '');
  const q = quote(s, null, code);
  if (!s.cart.length)
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <EmptyState
          title="حقيبتك فارغة"
          body="أضف قطعاً من المتجر لتراها هنا."
          action={
            <a href="#/shop" className={buttonClasses('primary', 'md')}>
              تابع التسوق
            </a>
          }
        />
      </div>
    );
  const setQty = (i: number, qty: number) =>
    update((st) => ({
      ...st,
      cart:
        qty <= 0
          ? st.cart.filter((_, j) => j !== i)
          : st.cart.map((l, j) => (j === i ? { ...l, qty } : l)),
    }));
  return (
    <div className="mx-auto grid max-w-6xl gap-10 px-4 py-8 md:grid-cols-[1fr_22rem] md:px-8">
      <section>
        <h1 className="fc-display mb-6 text-4xl">الحقيبة</h1>
        <ul className="flex flex-col divide-y divide-line border-y border-line">
          {q.lines.map(({ line, product, ok }, i) => (
            <li key={i} className="flex gap-4 py-4">
              <div className="fc-frame aspect-[3/4] w-20 shrink-0 bg-raised">
                <GarmentArt
                  kind={product.kind}
                  colour={product.colours.find((c) => c.code === line.colour)?.hex ?? '#ccc'}
                  label=""
                />
              </div>
              <div className="flex flex-1 flex-col gap-1">
                <a href={`#/p/${product.id}`} className="font-medium">
                  {product.name}
                </a>
                <span className="text-sm text-ink-muted">
                  المقاس {line.size} ·{' '}
                  {product.colours.find((c) => c.code === line.colour)?.name.ar}
                </span>
                {!ok ? <span className="text-sm text-danger">الكمية غير متوفرة الآن</span> : null}
                <div className="mt-2 flex items-center gap-4">
                  <QuantityStepper
                    locale="ar"
                    value={line.qty}
                    max={product.stock[line.size] ?? 1}
                    onChange={(v) => setQty(i, v)}
                  />
                  <button className="text-sm underline" onClick={() => setQty(i, 0)}>
                    إزالة
                  </button>
                </div>
              </div>
              <Price amountMinor={product.priceMinor * line.qty} locale="ar" />
            </li>
          ))}
        </ul>
      </section>
      <aside className="flex flex-col gap-4 self-start border border-line bg-surface p-5">
        <form
          className="flex items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            sessionStorage.setItem('fc.demo.coupon', code.trim().toUpperCase());
            setCode(code.trim().toUpperCase());
          }}
        >
          <div className="flex-1">
            <TextField
              label="كوبون الخصم"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              hint="جرّب DEMO10"
            />
          </div>
          <Button variant="secondary" type="submit">
            تطبيق
          </Button>
        </form>
        {code && !q.coupon ? <p className="text-sm text-danger">الكوبون غير صالح</p> : null}
        <OrderSummary
          locale="ar"
          lines={[
            { label: 'المجموع الفرعي', amountMinor: q.subtotal },
            ...(q.discount
              ? [{ label: `خصم ${q.coupon?.code}`, amountMinor: q.discount, negative: true }]
              : []),
            {
              label: 'الإجمالي (دون التوصيل)',
              amountMinor: q.subtotal - q.discount,
              emphasis: true,
            },
          ]}
        />
        <a
          href="#/checkout"
          className={cx(
            buttonClasses('primary', 'lg'),
            q.lines.some((l) => !l.ok) && 'pointer-events-none opacity-50',
          )}
        >
          إتمام الطلب
        </a>
      </aside>
    </div>
  );
}

function Checkout() {
  const s = useStore();
  const coupon = sessionStorage.getItem('fc.demo.coupon') ?? '';
  const [f, setF] = useState({ name: '', phone: '', wilaya: '', commune: '', address: '' });
  const [err, setErr] = useState<Record<string, string>>({});
  const [problem, setProblem] = useState('');
  const q = quote(s, f.wilaya ? Number(f.wilaya) : null, coupon);
  if (!s.cart.length) return <Cart />;
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) =>
    setF({ ...f, [k]: e.target.value });
  const submit = () => {
    const e: Record<string, string> = {};
    if (f.name.trim().length < 3) e.name = 'اكتب الاسم الكامل';
    if (!/^0[5-7]\d{8}$/.test(f.phone.replace(/\s/g, '')))
      e.phone = 'رقم هاتف جزائري من 10 أرقام يبدأ بـ 05 أو 06 أو 07';
    if (!f.wilaya) e.wilaya = 'اختر الولاية';
    if (!f.commune.trim()) e.commune = 'اكتب البلدية';
    if (f.address.trim().length < 5) e.address = 'اكتب العنوان';
    setErr(e);
    if (Object.keys(e).length) return;
    if (q.lines.some((l) => !l.ok))
      return setProblem('بعض القطع لم تعد متوفرة بالكمية المطلوبة. راجع الحقيبة.');
    let number = '';
    update((st) => {
      const seq = st.seq + 1;
      number = `FC-2026-${String(seq).padStart(6, '0')}`;
      const fresh = quote(st, Number(f.wilaya), coupon);
      const order: Order = {
        number,
        createdAt: now(),
        customer: {
          name: f.name.trim(),
          phone: f.phone.replace(/\s/g, ''),
          wilaya: Number(f.wilaya),
          commune: f.commune,
          address: f.address,
        },
        lines: fresh.lines.map(({ line, product }) => ({
          productId: product.id,
          name: product.name,
          size: line.size,
          colour: line.colour,
          qty: line.qty,
          unitMinor: product.priceMinor,
        })),
        subtotal: fresh.subtotal,
        shipping: fresh.shipping,
        discount: fresh.discount,
        total: fresh.total,
        coupon: fresh.coupon?.code,
        status: 'pending',
        history: [{ status: 'pending', at: now() }],
      };
      const products = st.products.map((p) => {
        const mine = order.lines.filter((l) => l.productId === p.id);
        if (!mine.length) return p;
        const stock = { ...p.stock };
        mine.forEach((l) => (stock[l.size] -= l.qty));
        return { ...p, stock };
      });
      return { ...st, seq, orders: [order, ...st.orders], cart: [], products };
    });
    sessionStorage.removeItem('fc.demo.coupon');
    go(`/done/${number}`);
  };
  return (
    <div className="mx-auto grid max-w-6xl gap-10 px-4 py-8 md:grid-cols-[1fr_22rem] md:px-8">
      <section className="flex flex-col gap-5">
        <h1 className="fc-display text-4xl">إتمام الطلب</h1>
        {problem ? (
          <Alert tone="danger" title="تعذّر إرسال الطلب">
            {problem}
          </Alert>
        ) : null}
        <TextField
          label="الاسم الكامل"
          value={f.name}
          onChange={set('name')}
          error={err.name}
          required
        />
        <TextField
          label="رقم الهاتف"
          inputMode="tel"
          value={f.phone}
          onChange={set('phone')}
          error={err.phone}
          required
          hint="مثال: 0550123456"
        />
        <SelectField
          label="الولاية"
          value={f.wilaya}
          onChange={set('wilaya')}
          error={err.wilaya}
          required
        >
          <option value="">اختر</option>
          {WILAYAS.map((w) => (
            <option key={w.id} value={w.id}>
              {w.name}
            </option>
          ))}
        </SelectField>
        <TextField
          label="البلدية"
          value={f.commune}
          onChange={set('commune')}
          error={err.commune}
          required
        />
        <TextField
          label="العنوان"
          value={f.address}
          onChange={set('address')}
          error={err.address}
          required
        />
        <Alert tone="neutral" title="الدفع نقداً عند الاستلام">
          سنتصل بك لتأكيد الطلب قبل الشحن.
        </Alert>
      </section>
      <aside className="flex flex-col gap-4 self-start border border-line bg-surface p-5">
        <h2 className="font-medium">ملخص الطلب</h2>
        <ul className="flex flex-col gap-1 text-sm text-ink-muted">
          {q.lines.map(({ line, product }, i) => (
            <li key={i}>
              {product.name} ({line.size}) × {line.qty}
            </li>
          ))}
        </ul>
        <OrderSummary
          locale="ar"
          lines={[
            { label: 'المجموع الفرعي', amountMinor: q.subtotal },
            ...(q.discount ? [{ label: 'الخصم', amountMinor: q.discount, negative: true }] : []),
            { label: f.wilaya ? 'التوصيل' : 'التوصيل (اختر الولاية)', amountMinor: q.shipping },
            { label: 'الإجمالي', amountMinor: q.total, emphasis: true },
          ]}
        />
        <Button size="lg" onClick={submit}>
          تأكيد الطلب
        </Button>
      </aside>
    </div>
  );
}

function Done({ number }: { number?: string }) {
  const s = useStore();
  const o = s.orders.find((x) => x.number === number);
  if (!o) return <NotFound />;
  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6 px-4 py-12">
      <Alert tone="success" title="تم استلام طلبك">
        رقم الطلب: <strong>{o.number}</strong>. سنتصل بك على {o.customer.phone} للتأكيد.
      </Alert>
      <OrderSummary
        locale="ar"
        lines={[
          { label: 'المجموع الفرعي', amountMinor: o.subtotal },
          ...(o.discount ? [{ label: 'الخصم', amountMinor: o.discount, negative: true }] : []),
          { label: 'التوصيل', amountMinor: o.shipping },
          { label: 'الإجمالي', amountMinor: o.total, emphasis: true },
        ]}
      />
      <div className="flex flex-wrap gap-3">
        <a href={`#/track/${o.number}`} className={buttonClasses('primary', 'md')}>
          تتبّع الطلب
        </a>
        <a href="#/admin/orders" className={buttonClasses('secondary', 'md')}>
          شاهده في لوحة الإدارة
        </a>
      </div>
    </div>
  );
}

function Track({ initial }: { initial?: string }) {
  const s = useStore();
  const [num, setNum] = useState(initial ?? s.orders[0]?.number ?? '');
  const [shown, setShown] = useState(initial ?? '');
  const o = s.orders.find((x) => x.number === shown.trim().toUpperCase());
  const order: Status[] = ['pending', 'confirmed', 'shipped', 'delivered'];
  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6 px-4 py-10">
      <h1 className="fc-display text-4xl">تتبّع الطلب</h1>
      <form
        className="flex items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          setShown(num);
        }}
      >
        <div className="flex-1">
          <TextField
            label="رقم الطلب"
            value={num}
            onChange={(e) => setNum(e.target.value)}
            placeholder="FC-2026-000001"
          />
        </div>
        <Button type="submit">بحث</Button>
      </form>
      {shown && !o ? (
        <Alert tone="warning" title="لم نجد هذا الطلب">
          تحقّق من الرقم.
        </Alert>
      ) : null}
      {o ? (
        o.status === 'cancelled' ? (
          <Alert tone="danger" title="الطلب ملغى">
            {o.number}
          </Alert>
        ) : (
          <TrackingTimeline
            locale="ar"
            steps={order.map((st) => {
              const h = o.history.find((x) => x.status === st);
              return { label: STATUS_AR[st], at: h ? when(h.at) : undefined, done: !!h };
            })}
          />
        )
      ) : null}
    </div>
  );
}

function NotFound() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-16">
      <EmptyState
        title="الصفحة غير موجودة"
        body="ربما حُذف المنتج أو تغيّر الرابط."
        action={
          <a href="#/store" className={buttonClasses('primary', 'md')}>
            الرئيسية
          </a>
        }
      />
    </div>
  );
}

/* =====================================================================
   ADMIN
   ===================================================================== */
const NAV: [string, string][] = [
  ['', 'لوحة التحكم'],
  ['orders', 'الطلبات'],
  ['products', 'المنتجات'],
  ['categories', 'الأقسام'],
  ['inventory', 'المخزون'],
  ['customers', 'الزبائن'],
  ['shipping', 'التوصيل'],
  ['promotions', 'العروض'],
  ['staff', 'الموظفون'],
  ['settings', 'الإعدادات'],
];

function Admin({ parts }: { parts: string[] }) {
  const s = useStore();
  if (!s.staff) return <AdminLogin />;
  const sec = parts[0] ?? '';
  const nav = (
    <nav className="flex flex-col gap-1">
      {NAV.map(([k, label]) => (
        <a
          key={k}
          href={`#/admin/${k}`}
          aria-current={sec === k ? 'page' : undefined}
          className={cx(
            'rounded-control px-3 py-2 text-sm',
            sec === k ? 'bg-ink text-canvas' : 'text-ink hover:bg-raised',
          )}
        >
          {label}
        </a>
      ))}
      <a
        href="#/store"
        className="mt-4 flex items-center gap-2 border-t border-line px-3 pt-4 text-sm"
      >
        <Icon name="bag" className="size-4" /> عرض المتجر
      </a>
    </nav>
  );
  let body: ReactNode;
  if (sec === '') body = <Dashboard />;
  else if (sec === 'orders') body = parts[1] ? <OrderDetail number={parts[1]} /> : <Orders />;
  else if (sec === 'products')
    body =
      parts[1] === 'new' ? (
        <ProductForm />
      ) : parts[1] ? (
        <ProductForm id={parts[1]} />
      ) : (
        <Products />
      );
  else if (sec === 'categories') body = <Categories />;
  else if (sec === 'inventory') body = <Inventory />;
  else if (sec === 'customers') body = <Customers />;
  else if (sec === 'shipping') body = <Shipping />;
  else if (sec === 'promotions') body = <Promotions />;
  else if (sec === 'staff') body = <Staff />;
  else if (sec === 'settings') body = <Settings />;
  else body = <NotFound />;
  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <header className="flex items-center justify-between gap-4 border-b border-line bg-surface px-4 py-3 md:px-6">
        <div className="flex items-center gap-3">
          <details className="relative md:hidden">
            <summary
              className="flex size-10 cursor-pointer list-none items-center justify-center rounded-control border border-line"
              aria-label="القائمة"
            >
              <Icon name="menu" className="size-5" />
            </summary>
            <div className="absolute start-0 top-12 z-20 w-64 border border-line bg-surface p-3 shadow-lg">
              {nav}
            </div>
          </details>
          <a href="#/admin" className="fc-display text-xl">
            {brand.name}
          </a>
          <span className="hidden text-sm text-ink-muted sm:inline">الإدارة</span>
        </div>
        <div className="flex items-center gap-4 text-sm">
          <span className="hidden text-ink-muted md:inline">صاحب المتجر (تجريبي)</span>
          <button className="underline" onClick={() => update((st) => ({ ...st, staff: false }))}>
            خروج
          </button>
        </div>
      </header>
      <div className="flex flex-1">
        <aside className="hidden w-56 shrink-0 border-e border-line bg-surface p-4 md:block">
          {nav}
        </aside>
        <main className="min-w-0 flex-1 p-4 md:p-8">{body}</main>
      </div>
    </div>
  );
}

function AdminLogin() {
  const [step, setStep] = useState<'pw' | 'otp'>('pw');
  const [code, setCode] = useState('');
  return (
    <div className="flex min-h-[80vh] items-center justify-center px-4">
      <div className="flex w-full max-w-sm flex-col gap-5 border border-line bg-surface p-6">
        <h1 className="fc-display text-3xl">الإدارة</h1>
        {step === 'pw' ? (
          <form
            className="flex flex-col gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              setStep('otp');
            }}
          >
            <TextField label="البريد الإلكتروني" defaultValue="owner@demo.local" dir="ltr" />
            <TextField
              label="كلمة السر"
              type="password"
              defaultValue="Demo-Owner-2026!"
              dir="ltr"
            />
            <Button type="submit">دخول</Button>
          </form>
        ) : (
          <form
            className="flex flex-col gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              update((st) => ({ ...st, staff: true }));
            }}
          >
            <p className="text-sm text-ink-muted">
              التحقق بخطوتين إلزامي للموظفين. في المنصة الحقيقية تكتب الرمز من تطبيق المصادقة. هنا
              اكتب أي 6 أرقام.
            </p>
            <TextField
              label="رمز التحقق"
              inputMode="numeric"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              dir="ltr"
            />
            <Button type="submit" disabled={code.length !== 6}>
              تحقّق
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}

function H({ title, action }: { title: string; action?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
      <h1 className="fc-display text-3xl">{title}</h1>
      {action}
    </div>
  );
}
function Table({ head, rows, empty }: { head: string[]; rows: ReactNode[][]; empty?: string }) {
  if (!rows.length) return <EmptyState title={empty ?? 'لا يوجد شيء بعد'} body="" />;
  return (
    <div className="overflow-x-auto border border-line bg-surface">
      <table className="w-full text-sm">
        <thead className="bg-raised text-start text-ink-muted">
          <tr>
            {head.map((h) => (
              <th key={h} className="px-3 py-2 text-start font-medium">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-t border-line">
              {r.map((c, j) => (
                <td key={j} className="px-3 py-2 align-middle">
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
const tone = (st: Status) =>
  st === 'pending'
    ? 'warning'
    : st === 'cancelled'
      ? 'danger'
      : st === 'delivered'
        ? 'success'
        : 'accent';
const StatusBadge = ({ s }: { s: Status }) => <Badge tone={tone(s)}>{STATUS_AR[s]}</Badge>;

function Dashboard() {
  const s = useStore();
  const today = new Date().toDateString();
  const todayOrders = s.orders.filter((o) => new Date(o.createdAt).toDateString() === today);
  const tiles = [
    ['طلبات اليوم', String(todayOrders.length)],
    ['بانتظار التأكيد', String(s.orders.filter((o) => o.status === 'pending').length)],
    [
      'مبيعات اليوم',
      dzd(todayOrders.filter((o) => o.status !== 'cancelled').reduce((a, o) => a + o.total, 0)),
    ],
    ['منتجات قليلة المخزون', String(s.products.filter((p) => stockLevel(p) !== 'in_stock').length)],
  ];
  return (
    <>
      <H title="لوحة التحكم" />
      <div className="mb-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {tiles.map(([l, v]) => (
          <div key={l} className="border border-line bg-surface p-4">
            <div className="text-2xl font-medium">{v}</div>
            <div className="text-sm text-ink-muted">{l}</div>
          </div>
        ))}
      </div>
      <h2 className="mb-3 font-medium">آخر الطلبات</h2>
      <OrdersTable orders={s.orders.slice(0, 5)} />
    </>
  );
}

function OrdersTable({ orders }: { orders: Order[] }) {
  return (
    <Table
      head={['الرقم', 'الزبون', 'الولاية', 'الإجمالي', 'الحالة', 'التاريخ']}
      empty="لا توجد طلبات بعد. اطلب شيئاً من المتجر وسيظهر هنا."
      rows={orders.map((o) => [
        <a href={`#/admin/orders/${o.number}`} className="font-medium underline" dir="ltr">
          {o.number}
        </a>,
        o.customer.name,
        WILAYAS.find((w) => w.id === o.customer.wilaya)?.name,
        dzd(o.total),
        <StatusBadge s={o.status} />,
        when(o.createdAt),
      ])}
    />
  );
}

function Orders() {
  const s = useStore();
  const [f, setF] = useState<string>('');
  const [q, setQ] = useState('');
  const list = s.orders.filter(
    (o) =>
      (!f || o.status === f) &&
      (!q ||
        o.number.includes(q.toUpperCase()) ||
        o.customer.phone.includes(q) ||
        o.customer.name.includes(q)),
  );
  return (
    <>
      <H title="الطلبات" />
      <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-end">
        <div className="md:w-64">
          <TextField
            label="بحث (رقم، هاتف، اسم)"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
        <div className="md:w-56">
          <SelectField label="الحالة" value={f} onChange={(e) => setF(e.target.value)}>
            <option value="">الكل</option>
            {Object.entries(STATUS_AR).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </SelectField>
        </div>
      </div>
      <OrdersTable orders={list} />
    </>
  );
}

function OrderDetail({ number }: { number: string }) {
  const s = useStore();
  const [note, setNote] = useState('');
  const o = s.orders.find((x) => x.number === number);
  if (!o) return <NotFound />;
  const move = (to: Status) =>
    update((st) => ({
      ...st,
      orders: st.orders.map((x) =>
        x.number === o.number
          ? {
              ...x,
              status: to,
              history: [...x.history, { status: to, at: now(), note: note || undefined }],
            }
          : x,
      ),
      // A cancelled order gives its items back to stock.
      products:
        to === 'cancelled'
          ? st.products.map((p) => {
              const mine = o.lines.filter((l) => l.productId === p.id);
              if (!mine.length) return p;
              const stock = { ...p.stock };
              mine.forEach((l) => (stock[l.size] = (stock[l.size] ?? 0) + l.qty));
              return { ...p, stock };
            })
          : st.products,
    }));
  const label: Record<Status, string> = {
    confirmed: 'تأكيد الطلب',
    shipped: 'تسليم لشركة التوصيل',
    delivered: 'تم التسليم',
    cancelled: 'إلغاء',
    pending: '',
  };
  return (
    <>
      <a href="#/admin/orders" className="text-sm underline">
        ← الطلبات
      </a>
      <H title={o.number} action={<StatusBadge s={o.status} />} />
      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <div className="flex flex-col gap-6">
          <Table
            head={['المنتج', 'المقاس', 'الكمية', 'سعر الوحدة', 'المجموع']}
            rows={o.lines.map((l) => [
              l.name,
              l.size,
              l.qty,
              dzd(l.unitMinor),
              dzd(l.unitMinor * l.qty),
            ])}
          />
          <OrderSummary
            locale="ar"
            lines={[
              { label: 'المجموع الفرعي', amountMinor: o.subtotal },
              ...(o.discount
                ? [{ label: `الخصم ${o.coupon ?? ''}`, amountMinor: o.discount, negative: true }]
                : []),
              { label: 'التوصيل', amountMinor: o.shipping },
              { label: 'الإجمالي', amountMinor: o.total, emphasis: true },
            ]}
          />
          <div>
            <h2 className="mb-2 font-medium">سجلّ الطلب</h2>
            <ul className="flex flex-col gap-1 text-sm">
              {o.history.map((h, i) => (
                <li key={i}>
                  {when(h.at)}: {STATUS_AR[h.status]}
                  {h.note ? ` (${h.note})` : ''}
                </li>
              ))}
            </ul>
          </div>
        </div>
        <aside className="flex flex-col gap-4 self-start border border-line bg-surface p-4">
          <div className="text-sm">
            <div className="font-medium">{o.customer.name}</div>
            <div dir="ltr" className="text-end">
              {o.customer.phone}
            </div>
            <div className="text-ink-muted">
              {WILAYAS.find((w) => w.id === o.customer.wilaya)?.name}، {o.customer.commune}
            </div>
            <div className="text-ink-muted">{o.customer.address}</div>
          </div>
          {NEXT[o.status].length ? (
            <>
              <TextField
                label="ملاحظة (اختيارية)"
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
              {NEXT[o.status].map((to) => (
                <Button
                  key={to}
                  variant={to === 'cancelled' ? 'danger' : 'primary'}
                  onClick={() => {
                    move(to);
                    setNote('');
                  }}
                >
                  {label[to]}
                </Button>
              ))}
            </>
          ) : (
            <p className="text-sm text-ink-muted">لا خطوات أخرى لهذا الطلب.</p>
          )}
          <a href={`#/track/${o.number}`} className="text-sm underline">
            كيف يراه الزبون
          </a>
        </aside>
      </div>
    </>
  );
}

function Products() {
  const s = useStore();
  return (
    <>
      <H
        title="المنتجات"
        action={
          <a href="#/admin/products/new" className={buttonClasses('primary', 'md')}>
            منتج جديد
          </a>
        }
      />
      <Table
        head={['المنتج', 'القسم', 'السعر', 'المخزون', 'الحالة']}
        rows={[...s.products].reverse().map((p) => [
          <a href={`#/admin/products/${p.id}`} className="font-medium underline">
            {p.name}
          </a>,
          `${p.gender === 'women' ? 'نساء' : 'رجال'} / ${CATEGORIES[p.category]}`,
          dzd(p.priceMinor),
          totalStock(p),
          p.published ? <Badge tone="success">منشور</Badge> : <Badge>مسودة</Badge>,
        ])}
      />
    </>
  );
}

function ProductForm({ id }: { id?: string }) {
  const s = useStore();
  const existing = s.products.find((p) => p.id === id);
  const [f, setF] = useState({
    name: existing?.name ?? '',
    gender: existing?.gender ?? 'women',
    category: existing?.category ?? '',
    price: existing ? String(existing.priceMinor / 100) : '',
    compare: existing?.compareAtMinor ? String(existing.compareAtMinor / 100) : '',
    colour: existing?.colours[0]?.hex ?? '#8a6d4b',
    description: existing?.description ?? '',
  });
  const [err, setErr] = useState('');
  const [ok, setOk] = useState('');
  if (id && !existing) return <NotFound />;
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) =>
    setF({ ...f, [k]: e.target.value });
  const save = (publish?: boolean) => {
    const price = Math.round(Number(f.price) * 100);
    if (f.name.trim().length < 2) return setErr('اكتب اسم المنتج بالعربية');
    if (!f.category) return setErr('اختر القسم: لا يمكن نشر منتج بدون قسم');
    if (!(price > 0)) return setErr('اكتب سعراً صحيحاً');
    setErr('');
    const compare = f.compare ? Math.round(Number(f.compare) * 100) : undefined;
    const base = {
      name: f.name.trim(),
      gender: f.gender as Gender,
      category: f.category,
      kind: f.category === 'outerwear' && f.gender === 'men' ? 'jacket' : KIND_FOR[f.category],
      priceMinor: price,
      compareAtMinor: compare && compare > price ? compare : undefined,
      colours: [{ code: 'main', hex: f.colour, name: { ar: 'اللون الأساسي', en: 'Main' } }],
      description: f.description || 'قطعة جديدة من المتجر.',
    } as const;
    if (existing) {
      update((st) => ({
        ...st,
        products: st.products.map((p) =>
          p.id === existing.id ? { ...p, ...base, published: publish ?? p.published } : p,
        ),
      }));
      setOk(
        publish === true
          ? 'نُشر المنتج وأصبح ظاهراً في المتجر'
          : publish === false
            ? 'أُخفي المنتج من المتجر'
            : 'حُفظت التغييرات',
      );
    } else {
      const nid = `p${Date.now()}`;
      update((st) => ({
        ...st,
        products: [
          ...st.products,
          { id: nid, ...base, stock: { S: 0, M: 0, L: 0, XL: 0 }, published: false, isNew: true },
        ],
      }));
      go(`/admin/products/${nid}`);
    }
  };
  return (
    <>
      <a href="#/admin/products" className="text-sm underline">
        ← المنتجات
      </a>
      <H
        title={existing ? existing.name : 'منتج جديد'}
        action={
          existing ? (
            existing.published ? (
              <Badge tone="success">منشور</Badge>
            ) : (
              <Badge>مسودة</Badge>
            )
          ) : undefined
        }
      />
      <div className="grid max-w-4xl gap-6 md:grid-cols-[1fr_14rem]">
        <div className="flex flex-col gap-4">
          {err ? (
            <Alert tone="danger" title="لم يُحفظ">
              {err}
            </Alert>
          ) : null}
          {ok ? (
            <Alert tone="success" title={ok}>
              {existing?.published ? (
                <a href={`#/p/${existing.id}`} className="underline">
                  شاهده في المتجر
                </a>
              ) : null}
            </Alert>
          ) : null}
          <TextField label="الاسم (بالعربية)" value={f.name} onChange={set('name')} required />
          <div className="grid gap-4 sm:grid-cols-2">
            <SelectField label="لمن" value={f.gender} onChange={set('gender')}>
              <option value="women">نساء</option>
              <option value="men">رجال</option>
            </SelectField>
            <SelectField label="القسم" value={f.category} onChange={set('category')} required>
              <option value="">اختر القسم</option>
              {Object.entries(CATEGORIES).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </SelectField>
            <TextField
              label="السعر (د.ج)"
              inputMode="numeric"
              value={f.price}
              onChange={set('price')}
              required
            />
            <TextField
              label="السعر قبل التخفيض (اختياري)"
              inputMode="numeric"
              value={f.compare}
              onChange={set('compare')}
            />
          </div>
          <label className="flex items-center gap-3 text-sm">
            اللون
            <input
              type="color"
              value={f.colour}
              onChange={set('colour')}
              className="h-9 w-14 border border-line"
            />
          </label>
          <TextField label="الوصف" value={f.description} onChange={set('description')} />
          <div className="flex flex-wrap gap-3">
            <Button onClick={() => save()}>{existing ? 'حفظ' : 'إنشاء (كمسودة)'}</Button>
            {existing && !existing.published ? (
              <Button variant="secondary" onClick={() => save(true)}>
                نشر في المتجر
              </Button>
            ) : null}
            {existing?.published ? (
              <Button variant="quiet" onClick={() => save(false)}>
                إخفاء من المتجر
              </Button>
            ) : null}
          </div>
          {existing ? <StockEditor product={existing} /> : null}
        </div>
        <div className="fc-frame aspect-[3/4] bg-raised">
          <GarmentArt
            kind={
              f.category
                ? f.category === 'outerwear' && f.gender === 'men'
                  ? 'jacket'
                  : KIND_FOR[f.category]
                : 'shirt'
            }
            colour={f.colour}
            label=""
          />
        </div>
      </div>
    </>
  );
}

function StockEditor({ product }: { product: Product }) {
  const [qty, setQty] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState('');
  const receive = () => {
    const add = Object.fromEntries(
      SIZES.map((sz) => [sz, Math.max(0, Math.floor(Number(qty[sz] || 0)))]),
    );
    if (!Object.values(add).some((n) => n > 0)) return setMsg('اكتب كمية في مقاس واحد على الأقل');
    update((st) => ({
      ...st,
      products: st.products.map((p) =>
        p.id === product.id
          ? {
              ...p,
              stock: Object.fromEntries(SIZES.map((sz) => [sz, (p.stock[sz] ?? 0) + add[sz]])),
            }
          : p,
      ),
    }));
    setQty({});
    setMsg('أُضيفت الكمية إلى المخزون');
  };
  return (
    <section className="mt-4 border-t border-line pt-4">
      <h2 className="mb-1 font-medium">المخزون حسب المقاس</h2>
      <p className="mb-3 text-sm text-ink-muted">
        المخزون الحالي: {SIZES.map((sz) => `${sz}: ${product.stock[sz] ?? 0}`).join('، ')}
      </p>
      <div className="grid grid-cols-4 gap-2">
        {SIZES.map((sz) => (
          <TextField
            key={sz}
            label={`استلام ${sz}`}
            inputMode="numeric"
            value={qty[sz] ?? ''}
            onChange={(e) => setQty({ ...qty, [sz]: e.target.value })}
          />
        ))}
      </div>
      <Button variant="secondary" className="mt-3" onClick={receive}>
        استلام مخزون
      </Button>
      {msg ? <p className="mt-2 text-sm">{msg}</p> : null}
    </section>
  );
}

function Categories() {
  const s = useStore();
  return (
    <>
      <H title="الأقسام" />
      <Table
        head={['القسم', 'منتجات منشورة']}
        rows={Object.entries(CATEGORIES).map(([k, v]) => [
          v,
          s.products.filter((p) => p.category === k && p.published).length,
        ])}
      />
    </>
  );
}

function Inventory() {
  const s = useStore();
  return (
    <>
      <H title="المخزون" />
      <p className="mb-4 text-sm text-ink-muted">
        لا يتغيّر المخزون إلا بطلب، أو إلغاء طلب، أو استلام كمية من صفحة المنتج.
      </p>
      <Table
        head={['المنتج', ...SIZES, 'المجموع', '']}
        rows={s.products.map((p) => [
          p.name,
          ...SIZES.map((sz) => (
            <span className={(p.stock[sz] ?? 0) === 0 ? 'text-danger' : ''}>
              {p.stock[sz] ?? 0}
            </span>
          )),
          totalStock(p),
          <a href={`#/admin/products/${p.id}`} className="underline">
            استلام
          </a>,
        ])}
      />
    </>
  );
}

function Customers() {
  const s = useStore();
  const map = new Map<string, { name: string; phone: string; orders: number; total: number }>();
  s.orders.forEach((o) => {
    const c = map.get(o.customer.phone) ?? {
      name: o.customer.name,
      phone: o.customer.phone,
      orders: 0,
      total: 0,
    };
    c.orders++;
    if (o.status !== 'cancelled') c.total += o.total;
    map.set(o.customer.phone, c);
  });
  return (
    <>
      <H title="الزبائن" />
      <Table
        head={['الاسم', 'الهاتف', 'الطلبات', 'المشتريات']}
        empty="لا يوجد زبائن بعد."
        rows={[...map.values()].map((c) => [
          c.name,
          <span dir="ltr">{c.phone}</span>,
          c.orders,
          dzd(c.total),
        ])}
      />
    </>
  );
}

function Shipping() {
  const s = useStore();
  return (
    <>
      <H title="التوصيل" />
      <p className="mb-4 text-sm text-ink-muted">
        أسعار تجريبية. الأسعار الحقيقية وشركة التوصيل يحدّدها صاحب المتجر.
      </p>
      <Table
        head={['الولاية', 'سعر التوصيل (د.ج)']}
        rows={WILAYAS.map((w) => [
          w.name,
          <input
            className="w-28 border border-line bg-canvas px-2 py-1"
            inputMode="numeric"
            defaultValue={(s.rates[w.id] ?? 0) / 100}
            onBlur={(e) => {
              const v = Math.round(Number(e.target.value) * 100);
              if (v >= 0) update((st) => ({ ...st, rates: { ...st.rates, [w.id]: v } }));
            }}
          />,
        ])}
      />
    </>
  );
}

function Promotions() {
  const s = useStore();
  const [code, setCode] = useState('');
  const [pct, setPct] = useState('10');
  return (
    <>
      <H title="العروض والخصومات" />
      <form
        className="mb-6 flex flex-wrap items-end gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          const c = code.trim().toUpperCase();
          const p = Number(pct);
          if (!c || !(p > 0 && p <= 90) || s.coupons.some((x) => x.code === c)) return;
          update((st) => ({
            ...st,
            coupons: [...st.coupons, { code: c, percent: p, active: true }],
          }));
          setCode('');
        }}
      >
        <TextField
          label="رمز الكوبون"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          dir="ltr"
        />
        <TextField
          label="نسبة الخصم %"
          value={pct}
          onChange={(e) => setPct(e.target.value)}
          inputMode="numeric"
        />
        <Button type="submit">إضافة</Button>
      </form>
      <Table
        head={['الرمز', 'الخصم', 'الحالة', '']}
        rows={s.coupons.map((c) => [
          <span dir="ltr">{c.code}</span>,
          `${c.percent}%`,
          c.active ? <Badge tone="success">فعّال</Badge> : <Badge>متوقف</Badge>,
          <button
            className="underline"
            onClick={() =>
              update((st) => ({
                ...st,
                coupons: st.coupons.map((x) =>
                  x.code === c.code ? { ...x, active: !x.active } : x,
                ),
              }))
            }
          >
            {c.active ? 'إيقاف' : 'تفعيل'}
          </button>,
        ])}
      />
    </>
  );
}

function Staff() {
  return (
    <>
      <H title="الموظفون والصلاحيات" />
      <Table
        head={['الاسم', 'الدور', 'التحقق بخطوتين', 'الحالة']}
        rows={[
          [
            'صاحب المتجر',
            'المالك (كل الصلاحيات)',
            <Badge tone="success">مفعّل</Badge>,
            <Badge tone="success">نشط</Badge>,
          ],
        ]}
      />
      <p className="mt-4 text-sm text-ink-muted">
        الأدوار المتاحة: المالك، المدير، موظف الطلبات، موظف المخزون، موظف الكتالوج. دعوة موظفين جدد
        لم تُبنَ بعد.
      </p>
    </>
  );
}

function Settings() {
  return (
    <>
      <H title="الإعدادات" />
      <Table
        head={['الإعداد', 'القيمة']}
        rows={[
          ['العملة', 'الدينار الجزائري (DZD)'],
          ['طريقة الدفع', 'نقداً عند الاستلام'],
          ['أقصى عدد طلبات لنفس الهاتف في اليوم', '3'],
          ['لغات المتجر', 'العربية، الإنجليزية'],
        ]}
      />
    </>
  );
}
