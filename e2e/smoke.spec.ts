import { test, expect } from '@playwright/test';

test('la app arranca y muestra el placeholder', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('Leblanc Editor')).toBeVisible();
});
