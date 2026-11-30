import { expect, test } from '@playwright/test';
import { go, signUp } from './helpers';

for (const path of ['/', '/search', '/listing/p01', '/visits', '/saved']) {
  test(`no sideways scrolling on ${path}`, async ({ page }) => {
    await signUp(page);
    await go(page, path);
    await page.waitForTimeout(800);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(1);
  });
}
