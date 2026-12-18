import { commerce } from '../../../../../lib/commerce';

export const dynamic = 'force-dynamic';

export function GET(request: Request) {
  return commerce().track(request);
}
