import { defineConfig, devices } from '@playwright/test';

/**
 * E2E runs against PRODUCTION builds (`pnpm build` first): storefront :3000, admin :3001,
 * Android web bundle via `vite preview` :4173. PLAYWRIGHT_CHROMIUM_EXECUTABLE lets
 * environments with a pre-installed browser reuse it.
 */
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || undefined;
const isCI = !!process.env.CI;

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 1 : 0,
  reporter: isCI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    trace: 'off',
    launchOptions: executablePath ? { executablePath } : {},
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'phone', use: { ...devices['Pixel 7'] } },
  ],
  webServer: [
    {
      command: 'pnpm --filter @fc/storefront start',
      url: 'http://localhost:3000/api/v1/health',
      reuseExistingServer: !isCI,
    },
    {
      command: 'pnpm --filter @fc/admin start',
      url: 'http://localhost:3001',
      reuseExistingServer: !isCI,
    },
    {
      command: 'pnpm --filter @fc/mobile preview',
      url: 'http://localhost:4173',
      reuseExistingServer: !isCI,
    },
  ],
});
