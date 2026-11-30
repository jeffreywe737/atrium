import { expect, test } from '@playwright/test';
import { signUp, watchErrors } from './helpers';

test('sign up, sign out, wrong password, sign in again', async ({ page }) => {
  const errors = watchErrors(page);
  const email = await signUp(page);
  await page.goto('/#/profile');
  await page.getByRole('button', { name: /log out/i }).first().click();
  const confirm = page.locator('.modal .btn.primary, .modal .btn.danger');
  if (await confirm.count()) await confirm.first().click();
  await expect(page.locator('.auth')).toBeVisible();
  await page.fill('#au-email', email);
  await page.fill('#au-password', 'wrong-password');
  await page.click('button[type=submit]');
  await expect(page.getByText(/don’t match an account/)).toBeVisible();
  await page.fill('#au-password', 'Cedar2026!');
  await page.click('button[type=submit]');
  await expect(page.locator('.topnav')).toBeVisible();
  expect(errors).toEqual([]);
});

test('Google and Apple buttons are present (connected in phase 1)', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('button', { name: /google/i })).toBeVisible();
  await expect(page.getByRole('button', { name: /apple/i })).toBeVisible();
});
