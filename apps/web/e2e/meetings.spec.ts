import { expect, test } from '@playwright/test';
import { go, signUp, watchErrors } from './helpers';

test('book a live 3D visit, see it in Visits, join and follow the agent', async ({ page }) => {
  test.slow();
  const errors = watchErrors(page);
  await signUp(page);
  await go(page, '/listing/p01');
  await page.locator('.live-cta .btn').click();
  await expect(page.locator('.bm-kind.on')).toContainText('Live 3D visit');
  await page.locator('.slots .slot').first().click();
  await page.locator('.modal .btn.primary').click();
  await page.locator('.modal button[type=submit]').click();
  await expect(page.locator('.bm-done')).toContainText(/:/);
  await page.locator('.bm-done .btn.primary').click();

  const card = page.locator('.mt-card').first();
  await expect(card.locator('.mt-kind')).toContainText('Live 3D visit');
  await expect(card.locator('.pill')).toHaveText('Confirmed');

  await card.locator('.mt-act .btn.primary').click();
  await expect(page.locator('.live-panel')).toBeVisible();
  await expect(page.locator('.tour-loading')).toHaveCount(0, { timeout: 60_000 });
  await expect(page.locator('.lp-caps li').first()).toContainText(/Welcome to/);
  // the agent walks to the next room and the visitor follows
  await expect(page.locator('.tour-title b')).not.toHaveText('Entrance hall', { timeout: 60_000 });
  const ask = page.locator('.lp-ask .chip').first();
  if (await ask.isVisible()) { await ask.click(); await expect(page.locator('.lp-caps')).toContainText('You'); }
  expect(errors).toEqual([]);
});

test('the same slot cannot be booked twice for one agent', async ({ page, context }) => {
  await signUp(page, 'first@example.com');
  await go(page, '/listing/p01');
  await page.locator('.live-cta .btn').click();
  const first = await page.locator('.slots .slot').first().textContent();
  await page.locator('.slots .slot').first().click();
  await page.locator('.modal .btn.primary').click();
  await page.locator('.modal button[type=submit]').click();
  await expect(page.locator('.bm-done')).toBeVisible();

  // second account on the same device sees that time as taken for this agent
  await page.evaluate(() => { localStorage.removeItem('atrium.auth'); sessionStorage.clear(); });
  await signUp(page, 'second@example.com');
  await go(page, '/listing/p01');
  await page.locator('.live-cta .btn').click();
  await expect(page.locator('.slots .slot').first()).not.toHaveText(first!);
});
