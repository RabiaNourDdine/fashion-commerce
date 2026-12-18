import { Button } from '@fc/design-system';
import { signOut } from '../lib/actions';

export function SignOutButton({ label, quiet = true }: { label: string; quiet?: boolean }) {
  return (
    <form action={signOut}>
      <Button type="submit" variant={quiet ? 'quiet' : 'secondary'} size="sm">
        {label}
      </Button>
    </form>
  );
}
