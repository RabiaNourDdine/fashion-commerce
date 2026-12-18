import { z } from 'zod';

/**
 * Server environment. Secrets (service-role key) are read ONLY here, on the server.
 * Nothing in this file may be prefixed NEXT_PUBLIC_ or VITE_ (see SECURITY_MODEL.md).
 * Optional during Phase 1: the backend is connected in Phase 2.
 */
const serverEnvSchema = z.object({
  APP_VERSION: z.string().default('0.0.0'),
  SUPABASE_URL: z.url().optional(),
  SUPABASE_ANON_KEY: z.string().min(1).optional(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1).optional(),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

export function readServerEnv(source: Record<string, string | undefined> = process.env): ServerEnv {
  const parsed = serverEnvSchema.safeParse(source);
  if (!parsed.success) {
    // Report which variables are wrong, never their values.
    const names = parsed.error.issues.map((i) => i.path.join('.')).join(', ');
    throw new Error(`Invalid server environment variables: ${names}`);
  }
  return parsed.data;
}
