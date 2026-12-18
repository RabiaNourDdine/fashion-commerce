import { notFound } from 'next/navigation';
import {
  Alert,
  Badge,
  Button,
  ChoiceGroup,
  DIRECTIONS,
  DIRECTION_INFO,
  DataTable,
  SelectField,
  TextAreaField,
  TextField,
  brand,
  isDirection,
} from '@fc/design-system';

export const dynamicParams = false;
export const metadata = { title: 'Design preview' };

export function generateStaticParams() {
  return DIRECTIONS.map((direction) => ({ direction }));
}

// SAMPLE data for the Phase 3 design review. The real orders screen is built in Phase 5.
const ORDERS = [
  {
    n: 'FC-2026-000131',
    name: 'Yacine M.',
    wilaya: '31 Oran',
    items: 2,
    status: 'pending',
    total: '13,100',
  },
  {
    n: 'FC-2026-000130',
    name: 'Sara K.',
    wilaya: '16 Alger',
    items: 3,
    status: 'confirmed',
    total: '25,100',
  },
  {
    n: 'FC-2026-000129',
    name: 'Nadia B.',
    wilaya: '25 Constantine',
    items: 1,
    status: 'shipped',
    total: '9,500',
  },
  {
    n: 'FC-2026-000128',
    name: 'Amine T.',
    wilaya: '09 Blida',
    items: 4,
    status: 'delivered',
    total: '32,700',
  },
  {
    n: 'FC-2026-000127',
    name: 'Lina H.',
    wilaya: '16 Alger',
    items: 1,
    status: 'failed',
    total: '7,400',
  },
] as const;

const TONE = {
  pending: 'warning',
  confirmed: 'accent',
  shipped: 'neutral',
  delivered: 'success',
  failed: 'danger',
} as const;
const LABEL = {
  pending: 'Awaiting call',
  confirmed: 'Confirmed',
  shipped: 'Shipped',
  delivered: 'Delivered',
  failed: 'Delivery failed',
};

export default async function AdminDesignPreview({ params }: PageProps<'/design/[direction]'>) {
  const { direction } = await params;
  if (!isDirection(direction)) notFound();
  return (
    <div data-direction={direction} className="min-h-screen bg-canvas text-ink">
      <p role="note" className="bg-ink px-4 py-2 text-center text-sm text-canvas">
        Sample staff screen in the “{DIRECTION_INFO[direction].en}” direction. Orders are examples.
      </p>
      <div className="grid md:grid-cols-[14rem_1fr]">
        <nav
          aria-label="Admin"
          className="hidden flex-col gap-1 border-e border-line bg-surface p-4 text-sm md:flex"
        >
          <p className="fc-display mb-4 text-lg">{brand.name}</p>
          {[
            'Overview',
            'Orders',
            'Products',
            'Inventory',
            'Customers',
            'Coupons',
            'Delivery',
            'Staff',
            'Settings',
          ].map((l) => (
            <a
              key={l}
              href="#"
              aria-current={l === 'Orders' ? 'page' : undefined}
              className="rounded-control px-3 py-2 text-ink hover:bg-raised aria-[current=page]:bg-accent-soft aria-[current=page]:font-medium aria-[current=page]:text-accent"
            >
              {l}
            </a>
          ))}
        </nav>
        <main className="flex flex-col gap-6 p-4 md:p-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="fc-display text-3xl">Orders</h1>
              <p className="text-sm text-ink-muted">5 orders, 1 waiting for a confirmation call</p>
            </div>
            <Button variant="secondary" size="sm">
              Export CSV
            </Button>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <TextField label="Search" placeholder="Order number or phone" />
            <SelectField label="Status" defaultValue="all">
              <option value="all">All statuses</option>
              <option>Awaiting call</option>
              <option>Confirmed</option>
            </SelectField>
            <SelectField label="Wilaya" defaultValue="all">
              <option value="all">All wilayas</option>
              <option>16 Alger</option>
              <option>31 Oran</option>
            </SelectField>
          </div>
          <DataTable
            caption="Orders"
            rows={[...ORDERS]}
            rowKey={(r) => r.n}
            columns={[
              {
                key: 'n',
                header: 'Order',
                cell: (r) => (
                  <a href="#" className="font-medium underline">
                    {r.n}
                  </a>
                ),
              },
              { key: 'c', header: 'Customer', cell: (r) => r.name },
              { key: 'w', header: 'Wilaya', cell: (r) => r.wilaya, hideOnMobile: true },
              { key: 'i', header: 'Items', cell: (r) => r.items, align: 'end', hideOnMobile: true },
              {
                key: 's',
                header: 'Status',
                cell: (r) => <Badge tone={TONE[r.status]}>{LABEL[r.status]}</Badge>,
              },
              { key: 't', header: 'Total (DZD)', cell: (r) => r.total, align: 'end' },
            ]}
          />
          <section
            aria-labelledby="call-title"
            className="grid gap-6 border border-line bg-surface p-6 md:grid-cols-2"
          >
            <div className="flex flex-col gap-4">
              <h2 id="call-title" className="fc-display text-2xl">
                Confirmation call, FC-2026-000131
              </h2>
              <Alert tone="warning" title="Second attempt">
                The first call at 10:40 had no answer. The order expires in 41 hours if not
                confirmed.
              </Alert>
              <ChoiceGroup
                legend="Call outcome"
                name="outcome"
                value="confirmed"
                options={[
                  { value: 'confirmed', label: 'Confirmed by the customer' },
                  { value: 'no_answer', label: 'No answer' },
                  { value: 'refused', label: 'Refused the order' },
                  { value: 'wrong_number', label: 'Wrong number' },
                ]}
              />
            </div>
            <div className="flex flex-col gap-4">
              <TextAreaField label="Note" optionalLabel="optional" hint="Visible to staff only." />
              <div className="flex flex-wrap gap-3">
                <Button>Save call and confirm order</Button>
                <Button variant="danger">Cancel order</Button>
              </div>
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}
