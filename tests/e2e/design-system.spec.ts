import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

// Phase 3 gate: both proposed directions, in Arabic (RTL) and English (LTR), on desktop and
// phone viewports (the two Playwright projects). WCAG 2.1 A/AA rules via axe-core.
const STORE = 'http://localhost:3000';
const ADMIN = 'http://localhost:3001';
const DIRECTIONS = ['casbah', 'karakou'] as const;
const LOCALES = ['ar', 'en'] as const;

async function expectNoA11yViolations(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  const summary = results.violations.map(
    (v) => `${v.id} (${v.impact}): ${v.nodes.length} × ${v.nodes[0]?.target.join(' ')}`,
  );
  expect(summary).toEqual([]);
}

for (const direction of DIRECTIONS) {
  for (const locale of LOCALES) {
    test.describe(`${direction} / ${locale}`, () => {
      test('store preview: direction, fonts and accessibility', async ({ page }) => {
        await page.goto(`${STORE}/${locale}/preview/${direction}`);
        await expect(page.locator('html')).toHaveAttribute('dir', locale === 'ar' ? 'rtl' : 'ltr');
        await expect(page.locator(`[data-direction="${direction}"]`)).toBeVisible();
        await page.evaluate(() => document.fonts.ready);
        const display = await page.locator('h1').evaluate((el) => getComputedStyle(el).fontFamily);
        expect(display).toContain(direction === 'casbah' ? 'Jost' : 'Cormorant Garamond');
        await expectNoA11yViolations(page);
      });

      test('style guide is accessible', async ({ page }) => {
        await page.goto(`${STORE}/${locale}/design/${direction}`);
        await expectNoA11yViolations(page);
      });
    });
  }

  test(`admin sample (${direction}) is accessible`, async ({ page }) => {
    await page.goto(`${ADMIN}/design/${direction}`);
    await expect(page.getByRole('table', { name: 'Orders' })).toBeVisible();
    await expectNoA11yViolations(page);
  });
}

test('product picker works with the keyboard and asks for a size first', async ({ page }) => {
  await page.goto(`${STORE}/en/preview/casbah`);
  const addToBag = page.getByRole('button', { name: 'Add to bag' });
  await addToBag.click();
  await expect(page.getByText('Choose a size')).toBeVisible();
  const sizes = page.getByRole('group', { name: 'Size' });
  await expect(sizes.getByRole('radio', { name: 'L, sold out' })).toBeDisabled();
  // Radios are visually hidden inside their labels: pick S by its label, then move with the keyboard.
  await sizes.getByText('S', { exact: true }).click();
  await page.keyboard.press('ArrowRight');
  await expect(sizes.getByRole('radio', { name: 'M' })).toBeChecked();
  await addToBag.click();
  await expect(page.getByRole('link', { name: 'Bag, 3 items' })).toBeVisible();
});

test('checkout preview validates the Algerian mobile number', async ({ page }) => {
  await page.goto(`${STORE}/ar/preview/karakou`);
  const phone = page.getByRole('textbox', { name: 'رقم الهاتف المحمول' }).first();
  await expect(page.getByText('أدخل رقماً يبدأ بـ 05 أو 06 أو 07.')).toBeVisible();
  await phone.fill('0661 23 45 67');
  await expect(page.getByText('أدخل رقماً يبدأ بـ 05 أو 06 أو 07.')).toHaveCount(0);
  await expect(phone).not.toHaveAttribute('aria-invalid', 'true');
});

test('arched frame (Casbah) and stitched frame (Karakou) are applied', async ({ page }) => {
  await page.goto(`${STORE}/en/preview/casbah`);
  const arch = await page
    .locator('.fc-frame')
    .first()
    .evaluate((el) => getComputedStyle(el).borderTopLeftRadius);
  expect(arch).not.toBe('0px');
  await page.goto(`${STORE}/en/preview/karakou`);
  const stitch = await page
    .locator('.fc-frame')
    .first()
    .evaluate((el) => getComputedStyle(el, '::after').borderTopStyle);
  expect(stitch).toBe('solid');
});
