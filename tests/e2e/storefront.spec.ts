import { expect, test } from '@playwright/test';

const STORE = 'http://localhost:3000';

// These checks hold with or without a database. Without one (the default CI job) the store
// must say so plainly; the connected flow is covered by fullstack.spec.ts.
test.describe('storefront', () => {
  test('root redirects to the default locale (Arabic, RTL) and shows the store chrome', async ({
    page,
  }) => {
    await page.goto(`${STORE}/`);
    await expect(page).toHaveURL(`${STORE}/ar`);
    await expect(page.locator('html')).toHaveAttribute('lang', 'ar');
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
    await expect(page.locator('header')).toBeVisible();
    await expect(page.locator('main#main')).toBeVisible();
    await expect(page.locator('footer')).toBeVisible();
  });

  test('says clearly whether it shows demo data or has no database', async ({ page }) => {
    await page.goto(`${STORE}/ar`);
    const notice = page.getByTestId('notice-offline').or(page.getByTestId('notice-demo'));
    await expect(notice.first()).toBeVisible();
  });

  test('English renders LTR and the language switch works', async ({ page }) => {
    await page.goto(`${STORE}/en`);
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
    const toArabic = page.getByRole('link', { name: 'العربية' });
    // On phones the language link sits in the menu.
    if (!(await toArabic.first().isVisible())) await page.locator('header summary').first().click();
    await toArabic.locator('visible=true').first().click();
    await expect(page).toHaveURL(`${STORE}/ar`);
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  });

  test('every store page answers', async ({ request }) => {
    for (const path of ['shop', 'women', 'men', 'cart', 'checkout', 'track', 'account']) {
      expect((await request.get(`${STORE}/ar/${path}`)).status(), path).toBe(200);
    }
    // A missing product is a 404; without a database the page says the catalog is unavailable.
    const missing = await request.get(`${STORE}/ar/p/no-such-product`);
    if (missing.status() !== 404) {
      expect(missing.status()).toBe(200);
      expect(await missing.text()).toContain('role="alert"');
    }
  });

  test('an empty bag says so and offers a way back to shopping', async ({ page }) => {
    await page.goto(`${STORE}/ar/cart`);
    await expect(page.getByText('حقيبتك فارغة')).toBeVisible();
    await expect(page.getByRole('link', { name: 'تابع التسوق' }).first()).toBeVisible();
  });

  test('unknown locales are 404', async ({ request }) => {
    expect((await request.get(`${STORE}/xx`)).status()).toBe(404);
  });

  test('site is not indexable yet and sends security headers', async ({ request, page }) => {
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
