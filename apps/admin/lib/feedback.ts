import 'server-only';
import { redirect } from 'next/navigation';

/** Turns a database error ("code: detail") into a short code the page can explain. */
export function errorCodeOf(error: { message?: string; code?: string } | null): string {
  const message = error?.message ?? '';
  const constraint = /check constraint "([a-z_]+)"/.exec(message)?.[1];
  if (constraint) return constraint;
  const head = message.split(':')[0]?.trim() ?? '';
  if (/^[a-z_]+$/.test(head)) return head;
  if (error?.code === '42501') return 'forbidden';
  if (error?.code === '23505') return 'duplicate';
  return 'generic';
}

/** Ends a form action: back to `path` with ?ok=1 or ?error=<code>. Plain forms, no client state. */
export function done(path: string, error?: { message?: string; code?: string } | null): never {
  const sep = path.includes('?') ? '&' : '?';
  redirect(error ? `${path}${sep}error=${errorCodeOf(error)}` : `${path}${sep}ok=1`);
}
