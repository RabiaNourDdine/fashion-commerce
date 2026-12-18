import { defineConfig } from 'vitest/config';

// Runs against the local Supabase stack (pnpm db:start). Not part of `pnpm test`.
export default defineConfig({
  test: {
    include: ['tests/integration/**/*.test.ts'],
    testTimeout: 30_000,
    hookTimeout: 30_000,
    fileParallelism: false,
  },
});
