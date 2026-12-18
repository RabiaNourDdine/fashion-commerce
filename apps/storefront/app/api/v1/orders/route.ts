import { commerce } from '../../../../lib/commerce';

export const dynamic = 'force-dynamic';

export function POST(request: Request) {
  return commerce().placeOrder(request);
}
