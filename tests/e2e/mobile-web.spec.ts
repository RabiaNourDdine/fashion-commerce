import { expect, test } from '@playwright/test';

// The Android app's bundled UI, exercised in a browser. Native behaviour is tested on an emulator.
const APP = 'http://localhost:4173';

test.describe('android app bundle (web layer)', () => {
  test('renders the shared screen in Arabic, toggles to English LTR', async ({ page }) => {
    await page.goto(APP);
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
    await expect(page.getByTestId('coming-soon')).toHaveText('المتجر قيد الإنشاء');
    await page.getByRole('button', { name: 'English' }).click();
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
    await expect(page.getByTestId('coming-soon')).toHaveText('The store is under construction');
  });

  test('shows an explicit state when no API is configured', async ({ page }) => {
    await page.goto(APP);
    await expect(page.getByTestId('api-state')).toHaveText('API: not-configured');
  });

  test('opens the shared design preview inside the app bundle', async ({ page }) => {
    await page.goto(APP);
    await page.getByRole('button', { name: /الكاراكو/ }).click();
    await expect(page.locator('[data-direction="karakou"]')).toBeVisible();
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await page.getByRole('button', { name: 'رجوع' }).click();
    await expect(page.getByTestId('coming-soon')).toBeVisible();
  });
});
