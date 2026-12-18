import { Badge } from '@fc/design-system';
import { getMessages, type Locale } from '@fc/i18n';

const TONE: Record<string, 'neutral' | 'accent' | 'success' | 'warning' | 'danger'> = {
  pending: 'warning',
  confirmed: 'accent',
  preparing: 'accent',
  shipped: 'accent',
  out_for_delivery: 'accent',
  delivered: 'success',
  cancelled: 'danger',
  failed_delivery: 'danger',
  returned: 'neutral',
  partially_returned: 'neutral',
};

export function OrderStatusBadge({ status, locale }: { status: string; locale: Locale }) {
  const labels = getMessages(locale).orderStatus as Record<string, string>;
  return <Badge tone={TONE[status] ?? 'neutral'}>{labels[status] ?? status}</Badge>;
}
