'use client';

import { Alert, Button } from '@fc/design-system';

// Shown in both languages: the error boundary cannot read the language cookie.
export default function PanelError({ reset }: { error: Error; reset: () => void }) {
  return (
    <Alert
      tone="danger"
      title="تعذّر عرض هذه الصفحة · This page could not be shown"
      action={
        <Button variant="secondary" size="sm" onClick={reset}>
          إعادة المحاولة · Try again
        </Button>
      }
    >
      <span lang="en">Check the database connection, then try again.</span>
    </Alert>
  );
}
