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

/* ---------------- Photography, hero orbit, cursor, reduced motion ---------------- */

/** Scroll the whole page so every lazy image loads, then report any image that has not decoded. */
async function brokenImages(page: Page) {
  await page.evaluate(async () => {
    const step = innerHeight * 0.8;
    for (let y = 0; y < document.documentElement.scrollHeight; y += step) {
      scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 60));
    }
    scrollTo(0, 0);
    // Lazy images that never enter the viewport (sideways rail, touch-hidden alt angles) must still decode.
    document.querySelectorAll('img').forEach((i) => (i.loading = 'eager'));
  });
  await page.waitForFunction(() => [...document.images].every((i) => i.complete), null, { timeout: 20000 });
  return page.evaluate(() => [...document.images].filter((i) => i.naturalWidth === 0).map((i) => i.currentSrc || i.src));
}

test('every image loads: real photos, no SVG artwork, no broken frames', async ({ page }) => {
  const failed: string[] = [];
  page.on('response', (r) => {
    if (r.request().resourceType() === 'image' && r.status() >= 400) failed.push(r.url());
  });
  await fresh(page);
  expect(await brokenImages(page)).toEqual([]);
  await expect(page.locator('.photo--empty')).toHaveCount(0);
  // No procedural watch illustrations remain (UI icons are the only SVGs).
  await expect(page.locator('main svg:not(.icon)')).toHaveCount(0);
  await page.locator('.card__link').first().click();
  await expect(page.locator('.gallery__stage img')).toBeVisible();
  expect(await brokenImages(page)).toEqual([]);
  expect(failed).toEqual([]);
});

test('hero angle switcher changes the photo and the caption', async ({ page }) => {
  await fresh(page);
  const tabs = page.getByRole('tablist', { name: 'Showcase angle' }).getByRole('tab');
  await expect(tabs).toHaveText(['Front', '3/4', 'Caseback', 'Strap']);
  const caption = page.locator('.showcase__caption');
  const before = await caption.textContent();
  await tabs.nth(2).click();
  await expect(tabs.nth(2)).toHaveAttribute('aria-selected', 'true');
  await expect(caption).not.toHaveText(before ?? '');
  await expect(page.locator('.showcase__photo.is-active img')).toHaveCount(1);
});

test('desktop: pointer orbit tilts the hero and the cursor takes context labels', async ({ page, isMobile }, info) => {
  test.skip(info.project.name !== 'desktop' || !!isMobile, 'fine-pointer only');
  await fresh(page);
  const stage = page.locator('.showcase__stage');
  await expect(stage).toHaveAttribute('data-orbit', 'on');
  const box = (await stage.boundingBox())!;
  await page.mouse.move(box.x + box.width * 0.9, box.y + box.height * 0.15, { steps: 8 });
  await expect.poll(async () => stage.evaluate((el) => parseFloat(getComputedStyle(el).getPropertyValue('--ry')) || 0)).toBeGreaterThan(3);
  await expect(page.locator('.cursor')).toHaveAttribute('data-state', 'label');
  await expect(page.locator('.cursor__label')).toHaveText('Orbit');
  // Cursor hides over inputs.
  await page.locator('#collection').scrollIntoViewIfNeeded();
  const search = page.locator('.catalog select').first();
  if (await search.count()) {
    await search.hover();
    await expect(page.locator('.cursor')).toHaveAttribute('data-state', 'hidden');
  }
});

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });
  test('sections render statically and the orbit stays off', async ({ page }) => {
    await fresh(page);
    await expect(page.locator('.showcase__stage')).not.toHaveAttribute('data-orbit', 'on');
    await expect(page.locator('.reveal-line').first()).toBeVisible();
    // Pinned sections collapse to normal flow: no sticky calibre or heritage panels.
    expect(await page.locator('.caliber__sticky').evaluate((el) => getComputedStyle(el).position)).toBe('static');
    expect(await page.locator('.hvm__sticky').evaluate((el) => getComputedStyle(el).position)).not.toBe('sticky');
    // Both calibre panels are readable.
    await expect(page.locator('.caliber__panel')).toHaveCount(2);
    expect(await page.locator('.caliber__panel--sizing').evaluate((el) => getComputedStyle(el).visibility)).toBe('visible');
    await noHorizontalOverflow(page);
  });
});
