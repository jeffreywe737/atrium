import { expect, type Page } from '@playwright/test';

/** Create an account (simulated sign-up, stored in this browser). */
export async function signUp(page: Page, email = `maya.${Date.now()}@example.com`) {
  await page.goto('/');
  await page.getByRole('radio', { name: 'Create account' }).click();
  await page.fill('#au-name', 'Maya Haddad');
  await page.fill('#au-email', email);
  await page.fill('#au-password', 'Cedar2026!');
  await page.fill('#au-confirm', 'Cedar2026!');
  await page.check('#au-terms');
  await page.click('button[type=submit]');
  await expect(page.locator('.topnav, .bottomnav').first()).toBeVisible();
  return email;
}

/** Go to a route in the hash-routed prototype, e.g. go(page, '/listing/p01'). */
export async function go(page: Page, path: string) {
  await page.goto('/#' + path);
}

/** Collect console errors and uncaught exceptions during a test. */
export function watchErrors(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text())) errors.push(m.text()); });
  return errors;
}
