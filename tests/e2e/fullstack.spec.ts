import { expect, test, type Browser, type Page } from '@playwright/test';
import pg from 'pg';
import { totp } from './support/totp';

/**
 * The whole platform against a local Supabase with the demo data (pnpm dev:setup, then build).
 * Runs only with FULLSTACK=1 (the CI database job). A customer orders in the store, staff
 * confirm it in the admin, and a product created in the admin appears in the store.
 */
const STORE = 'http://localhost:3000';
const ADMIN = 'http://localhost:3001';
const DB_URL =
  process.env.SUPABASE_DB_URL ?? 'postgresql://postgres:postgres@127.0.0.1:54322/postgres';
const OWNER = { email: 'owner@demo.local', password: 'Demo-Owner-2026!' };
// A fresh number per run: the store allows only a few orders per phone per day.
const PHONE = `077${String(Math.floor(Math.random() * 1e7)).padStart(7, '0')}`;

test.describe('full stack (store ↔ admin)', () => {
  test.describe.configure({ mode: 'serial', timeout: 90_000 });
  test.skip(!process.env.FULLSTACK, 'needs the local database with demo data (FULLSTACK=1)');

  let orderNumber = '';
  let admin: Page | undefined;

  test.beforeEach(({}, info) => {
    test.skip(info.project.name !== 'desktop', 'one browser is enough for the flow');
  });

  test.afterAll(async () => {
    await admin?.context().close();
  });

  test.beforeAll(async ({}, info) => {
    if (info.project.name !== 'desktop') return;
    // Test setup on the LOCAL database only: start the demo owner's 2FA enrolment afresh.
    if (!/127\.0\.0\.1|localhost/.test(DB_URL))
      throw new Error('refusing to touch a non-local database');
    const client = new pg.Client({ connectionString: DB_URL });
    await client.connect();
    await client.query(
      'delete from auth.mfa_factors where user_id = (select id from auth.users where email = $1)',
      [OWNER.email],
    );
    await client.end();
  });

  /** Signs the demo owner in once (password + authenticator code) and reuses that session. */
  async function staffPage(browser: Browser): Promise<Page> {
    if (admin) return admin;
    const page = await (await browser.newContext()).newPage();
    await page.goto(`${ADMIN}/login`);
    await page.fill('input[name=email]', OWNER.email);
    await page.fill('input[name=password]', OWNER.password);
    await page.click('button[type=submit]');
    await page.waitForURL(/\/mfa/);
    const secret = (await page.getByTestId('mfa-secret').textContent())!.trim();
    const dashboard = page.getByTestId('dashboard-tiles');
    // A code typed at the very end of its 30 s window can be refused: then use the next one.
    for (let attempt = 0; attempt < 2; attempt++) {
      await page.fill('input[name=code]', totp(secret));
      await page.click('button[type=submit]');
      const signedIn = await dashboard
        .waitFor({ timeout: 15_000 })
        .then(() => true)
        .catch(() => false);
      if (signedIn) break;
      await page.waitForTimeout(30_000 - (Date.now() % 30_000) + 500);
    }
    await expect(dashboard).toBeVisible();
    admin = page;
    return page;
  }

  test('a customer browses, fills the bag and places a cash-on-delivery order', async ({
    page,
  }) => {
    await page.goto(`${STORE}/ar/women`);
    await expect(page.getByTestId('notice-demo')).toBeVisible();
    await page.locator('main a[href*="/ar/p/"]').first().click();
    const sizes = page.locator('fieldset').first().locator('input[type=radio]:not([disabled])');
    if (await sizes.count()) await sizes.first().check({ force: true });
    await page.getByRole('button', { name: 'أضف إلى الحقيبة' }).click();
    await page.goto(`${STORE}/ar/cart`);
    await page.getByTestId('go-checkout').click();

    await page.fill('input[name=full_name]', 'زبون اختبار');
    await page.fill('input[name=phone]', PHONE);
    await page.selectOption('select[name=region]', { label: '16 الجزائر' });
    await expect(page.locator('select[name=municipality] option')).not.toHaveCount(1);
    await page.selectOption('select[name=municipality]', { index: 1 });
    await page.check('input[name=shipping_method][value=home]', { force: true });
    await page.fill('input[name=address_line]', 'حي الاختبار، عمارة 3');
    await expect(page.getByTestId('place-order')).toBeEnabled({ timeout: 10_000 });
    await page.getByTestId('place-order').click();

    await expect(page.getByTestId('order-placed')).toBeVisible({ timeout: 15_000 });
    orderNumber = (await page.getByTestId('order-number').textContent())!.trim();
    expect(orderNumber).toMatch(/^FC-\d{4}-\d{6}$/);
    // The bag is emptied once the order is placed.
    await page.goto(`${STORE}/ar/cart`);
    await expect(page.getByText('حقيبتك فارغة')).toBeVisible();
  });

  test('staff confirm that order in the admin, and the customer sees it when tracking', async ({
    page: customer,
    browser,
  }) => {
    const page = await staffPage(browser);
    await page.goto(`${ADMIN}/orders?q=${orderNumber}`);
    await page.getByTestId('order-link').first().click();
    await page.selectOption('select[name=to_status]', 'confirmed');
    await page.getByTestId('apply-status').click();
    await expect(page).toHaveURL(/ok=1/);

    await customer.goto(`${STORE}/ar/track?order=${orderNumber}&phone=${PHONE}`);
    await expect(customer.getByTestId('track-result')).toContainText('مؤكَّد');
  });

  test('a product created and published in the admin appears in the store', async ({
    page: customer,
    browser,
  }) => {
    const slug = `e2e-coat-${Date.now().toString(36)}`;
    const page = await staffPage(browser);
    await page.goto(`${ADMIN}/products/new`);
    await page.fill('input[name=name_ar]', 'معطف اختبار');
    await page.fill('input[name=slug]', slug);
    await page.fill('input[name=sku_prefix]', slug.toUpperCase().slice(-10));
    await page.selectOption('select[name=category_id]', { index: 1 });
    await page.fill('input[name=base_price]', '21000');
    await page.getByTestId('create-product').click();
    await expect(page).toHaveURL(/\/products\/[0-9a-f-]{36}\?ok=1/);
    const productUrl = page.url().split('?')[0]!;

    await page.locator('a[href^="/inventory?variant="]').first().click();
    await page.fill('input[name=quantity]', '4');
    await page.fill('input[name=unit_cost]', '9000');
    await page.getByTestId('receive-stock').click();
    await expect(page).toHaveURL(/ok=1/);

    await page.goto(productUrl);
    await page.getByTestId('status-published').click();
    await expect(page).toHaveURL(/ok=1/);

    await customer.goto(`${STORE}/ar/p/${slug}`);
    await expect(customer.getByRole('heading', { level: 1 })).toHaveText('معطف اختبار');
  });
});
