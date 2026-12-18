import { expect, test } from '@playwright/test';

const ADMIN = 'http://localhost:3001';

test.describe('admin foundation', () => {
  test('renders the private placeholder', async ({ page }) => {
    await page.goto(ADMIN);
    await expect(page.getByTestId('admin-title')).toHaveText('Administration');
  });

  test('is hardened against indexing, framing and caching', async ({ request }) => {
    const res = await request.get(ADMIN);
    const h = res.headers();
    expect(h['x-robots-tag']).toContain('noindex');
    expect(h['x-frame-options']).toBe('DENY');
    expect(h['cache-control']).toContain('no-store');
    expect(h['referrer-policy']).toBe('no-referrer');
    const robots = await (await request.get(`${ADMIN}/robots.txt`)).text();
    expect(robots).toContain('Disallow: /');
  });
});
