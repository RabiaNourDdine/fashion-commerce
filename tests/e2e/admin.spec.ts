import { expect, test } from '@playwright/test';

const ADMIN = 'http://localhost:3001';

test.describe('admin', () => {
  test('signed-out visitors land on the staff sign-in (Arabic by default)', async ({ page }) => {
    await page.goto(`${ADMIN}/orders`);
    await expect(page).toHaveURL(/\/login/);
    await expect(page.getByTestId('admin-title')).toHaveText('الإدارة');
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  });

  test('staff sections are never served without a session', async ({ request }) => {
    for (const path of ['/', '/orders', '/products', '/inventory', '/settings']) {
      const res = await request.get(`${ADMIN}${path}`, { maxRedirects: 0 });
      expect(res.status(), path).toBe(307);
      expect(res.headers()['location']).toContain('/login');
    }
  });

  test('is hardened against indexing, framing and caching', async ({ request }) => {
    const res = await request.get(`${ADMIN}/login`);
    const h = res.headers();
    expect(h['x-robots-tag']).toContain('noindex');
    expect(h['x-frame-options']).toBe('DENY');
    expect(h['cache-control']).toContain('no-store');
    expect(h['referrer-policy']).toBe('no-referrer');
    const robots = await (await request.get(`${ADMIN}/robots.txt`)).text();
    expect(robots).toContain('Disallow: /');
  });
});
