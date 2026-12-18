import Link from 'next/link';
import { EmptyState, buttonClasses } from '@fc/design-system';

export default function NotFound() {
  return (
    <EmptyState
      title="غير موجود · Not found"
      body="العنصر المطلوب غير موجود أو حُذف. · The item does not exist or was removed."
      action={
        <Link href="/" className={buttonClasses('secondary')}>
          لوحة القيادة · Dashboard
        </Link>
      }
    />
  );
}
