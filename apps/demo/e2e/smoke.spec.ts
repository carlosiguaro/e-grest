import { expect, test } from '@playwright/test';

test('demo carga la pantalla inicial base', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle(/E-GREST/);
  await expect(page.getByRole('heading', { name: 'E-GREST' })).toBeVisible();
});
