import { expect, test } from '@playwright/test';
import { go, signUp, watchErrors } from './helpers';

test('walk the 3D tour: rooms, keyboard, dollhouse', async ({ page }) => {
  test.slow();
  const errors = watchErrors(page);
  await signUp(page);
  await go(page, '/tour/p01');
  await page.getByRole('radio', { name: /3D Walk/ }).click();
  await expect(page.locator('.tour-loading')).toHaveCount(0, { timeout: 60_000 });

  const title = page.locator('.tour-title b');
  await page.locator('.tour-rooms button', { hasText: 'Kitchen' }).click();
  await expect(title).toHaveText(/Kitchen/, { timeout: 30_000 });

  const dot = page.locator('circle.p-dot');
  const before = await dot.getAttribute('cx');
  await page.locator('.tour-stage canvas').first().focus();
  await page.keyboard.down('w'); await page.waitForTimeout(900); await page.keyboard.up('w');
  await expect.poll(async () => dot.getAttribute('cx')).not.toBe(before);

  await page.getByRole('radio', { name: /Dollhouse/ }).click();
  await expect(title).toHaveText('Dollhouse view');
  expect(errors).toEqual([]);
});
