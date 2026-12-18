import { expect, test } from '@playwright/test';

const STORE = 'http://localhost:3000';

test.describe('storefront foundation', () => {
  test('root redirects to the default locale (Arabic, RTL)', async ({ page }) => {
    await page.goto(`${STORE}/`);
    await expect(page).toHaveURL(`${STORE}/ar`);
    await expect(page.locator('html')).toHaveAttribute('lang', 'ar');
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
    await expect(page.getByTestId('coming-soon')).toHaveText('المتجر قيد الإنشاء');
  });

  test('English renders LTR and the language switch works', async ({ page }) => {
    await page.goto(`${STORE}/en`);
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
    await page.getByRole('link', { name: 'العربية' }).click();
    await expect(page).toHaveURL(`${STORE}/ar`);
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  });

  test('unknown locales are 404', async ({ request }) => {
    expect((await request.get(`${STORE}/xx`)).status()).toBe(404);
  });

  test('placeholder site is not indexable and sends security headers', async ({
    request,
    page,
  }) => {
    const res = await request.get(`${STORE}/ar`);
    expect(res.headers()['x-content-type-options']).toBe('nosniff');
    expect(res.headers()['x-powered-by']).toBeUndefined();
    await page.goto(`${STORE}/ar`);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
  });

  test('Commerce API health endpoint honours the shared contract', async ({ request }) => {
    const res = await request.get(`${STORE}/api/v1/health`);
    expect(res.status()).toBe(200);
    expect(res.headers()['cache-control']).toContain('no-store');
    const body = await res.json();
    expect(body).toMatchObject({ status: 'ok', service: 'storefront' });
    expect(Number.isNaN(Date.parse(body.time))).toBe(false);
  });
});
