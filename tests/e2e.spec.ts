import { expect, test, type Page } from '@playwright/test';

async function fresh(page: Page) {
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
}

async function chooseRole(page: Page, role: 'Guest' | 'Demo Customer' | 'Demo Main Admin') {
  await page.locator('.role-trigger').click();
  await page.locator('.role-panel').getByRole('button', { name: new RegExp(role) }).click();
}

async function enterVendor(page: Page, vendorName: string) {
  await page.locator('.role-trigger').click();
  await page.locator('.role-panel select').selectOption({ label: vendorName });
  await page.locator('.role-panel').getByRole('button', { name: 'Enter' }).click();
}

async function noHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
}

test('storefront renders without horizontal overflow', async ({ page }) => {
  await fresh(page);
  await expect(page.locator('.store-header')).toBeVisible();
  await expect(page.locator('.card').first()).toBeAttached();
  await noHorizontalOverflow(page);
  await page.locator('#collection').scrollIntoViewIfNeeded();
  await noHorizontalOverflow(page);
});

test('admin back-office is isolated from storefront chrome', async ({ page }) => {
  await fresh(page);
  await chooseRole(page, 'Demo Main Admin');
  await expect(page.locator('.office')).toBeVisible();
  await expect(page.locator('.store-header, .hero, .catalog, .drawer-root, .cursor')).toHaveCount(0);
  await expect(page.getByRole('button', { name: /Exit to storefront/i })).toBeVisible();
  await page.getByRole('link', { name: 'All watches' }).click();
  await expect(page.locator('.table tbody tr')).toHaveCount(16);
  await noHorizontalOverflow(page);
});

test('vendor sees only its own SKUs and sub-orders', async ({ page }) => {
  await fresh(page);
  await enterVendor(page, 'Vespera Horology');
  await expect(page.locator('.office-header__title')).toHaveText('Vespera Horology');
  await page.getByRole('link', { name: 'My watches' }).click();
  await expect(page.locator('.table tbody tr')).toHaveCount(3);
  await expect(page.getByRole('link', { name: 'Vendors' })).toHaveCount(0);
  await page.getByRole('link', { name: 'My sub-orders' }).click();
  await expect(page.locator('.queue__sub')).toHaveCount(1);
  await expect(page.locator('.queue')).not.toContainText('Abyssal 200');
});

test('vendor sold-out toggle syncs to the storefront', async ({ page }) => {
  await fresh(page);
  await enterVendor(page, 'Marrow & Tide');
  await page.getByRole('link', { name: 'My watches' }).click();
  await page.getByRole('checkbox', { name: 'Mark Abyssal 200 as sold out' }).check({ force: true });
  await page.getByRole('button', { name: /Exit to storefront/i }).click();
  await page.goto('/#/watch/mt-abyssal-200');
  await expect(page.getByRole('button', { name: 'Sold out' })).toBeDisabled();
});

test('customer checks out a multi-vendor bag and sees it in order history', async ({ page }) => {
  await fresh(page);
  await chooseRole(page, 'Demo Customer');
  for (const id of ['hh-field-38', 'mt-reefline-36']) {
    await page.goto(`/#/watch/${id}`);
    await page.getByRole('button', { name: 'Add to bag' }).click();
  }
  await page.locator('[data-bag-target]').click();
  const drawer = page.getByRole('dialog', { name: /Your bag/ });
  await expect(drawer.locator('.bag-group')).toHaveCount(2);
  await drawer.getByText('Apply').click();
  await drawer.getByRole('button', { name: /Checkout/ }).click();
  await page.getByLabel('Demo Card').check();
  await page.getByRole('button', { name: /^Pay/ }).click();
  const heading = page.getByRole('heading', { name: /Your order is HRC-/ });
  await expect(heading).toBeVisible({ timeout: 5000 });
  const orderId = (await heading.locator('.num').textContent())!;
  await page.getByRole('button', { name: 'Track in order history' }).click();
  await expect(page.locator('.order').first()).toContainText(orderId);
  await page.reload();
  await expect(page.locator('.order').first()).toContainText(orderId);
  await expect(page.locator('.order').first()).toContainText('Demo Card');
});

test('bag drawer traps focus and closes on Escape', async ({ page }) => {
  await fresh(page);
  await page.locator('[data-bag-target]').click();
  const drawer = page.getByRole('dialog', { name: /Your bag/ });
  await expect(drawer).toBeVisible();
  for (let i = 0; i < 4; i++) await page.keyboard.press('Tab');
  expect(await page.evaluate(() => !!document.activeElement?.closest('.drawer'))).toBe(true);
  await page.keyboard.press('Escape');
  await expect(page.locator('.drawer-root')).not.toHaveClass(/is-open/);
});
