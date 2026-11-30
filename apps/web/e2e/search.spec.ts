import { expect, test } from '@playwright/test';
import { go, signUp, watchErrors } from './helpers';

test('purpose filter, filter panel, and opening a listing', async ({ page }) => {
  const errors = watchErrors(page);
  await signUp(page);
  await go(page, '/search');
  const line = page.locator('.result-line span').first();
  await expect(line).toContainText('for sale or rent');
  const all = Number((await line.textContent())!.match(/\d+/)![0]);

  await page.selectOption('#deal', 'rent');
  await expect(line).toContainText('for rent');
  const rent = Number((await line.textContent())!.match(/\d+/)![0]);
  await page.selectOption('#deal', 'buy');
  const buy = Number((await line.textContent())!.match(/\d+/)![0]);
  expect(rent + buy).toBe(all);
  for (const tag of await page.locator('.card .deal-tag').allTextContents()) expect(tag).toBe('For sale');

  // filter panel: villas only
  const side = page.locator('.side-filters');
  await side.getByRole('button', { name: 'Villa', exact: true }).click().catch(async () => { await side.locator('text=Villa').first().click(); });
  await side.locator('.filters-f .btn.primary').click();
  await expect(page.locator('.card').first()).toBeVisible();
  for (const eyebrow of await page.locator('.card .card-eyebrow').allTextContents()) expect(eyebrow).toContain('Villa');

  await page.locator('.card h3').first().click();
  await expect(page.locator('.details')).toBeVisible();
  await expect(page.locator('.d-price')).toBeVisible();
  expect(errors).toEqual([]);
});

test('listing shows full information', async ({ page }) => {
  await signUp(page);
  await go(page, '/listing/p01');
  for (const h of ['Price context', 'Total buying cost', 'Listing transparency']) await expect(page.getByRole('heading', { name: h })).toBeVisible();
  await expect(page.locator('.live-cta')).toContainText('live 3D visit');
});

test('save a home and compare three', async ({ page }) => {
  await signUp(page);
  await go(page, '/search');
  const cards = page.locator('.card');
  await cards.nth(0).locator('.fav').click();
  await go(page, '/saved');
  await expect(page.locator('.card')).toHaveCount(1);
  await go(page, '/search');
  for (let i = 0; i < 3; i++) await page.locator('.card').nth(i).locator('.cmp-btn').first().click();
  await page.locator('.cmp-tray .btn.primary').click();
  // 3 homes + the row-label column + an "add a home" column
  await expect(page.locator('table.cmp thead th')).toHaveCount(5);
});
