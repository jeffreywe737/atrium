import { defineConfig, devices } from '@playwright/test';

// End-to-end journeys run against the static build (npm run build:static → out/).
// CHROME_PATH lets a machine use its own Chrome; CI installs Playwright's Chromium.
const launchOptions = {
  executablePath: process.env.CHROME_PATH || undefined,
  args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'],
};

export default defineConfig({
  testDir: './e2e',
  timeout: 120_000,
  expect: { timeout: 20_000 },
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL: 'http://localhost:4310', trace: 'retain-on-failure', screenshot: 'only-on-failure', launchOptions },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1366, height: 860 }, launchOptions } },
    { name: 'phone', use: { ...devices['Pixel 7'], launchOptions }, testMatch: /responsive|meetings/ },
  ],
  webServer: { command: 'node e2e/serve.mjs out 4310', port: 4310, reuseExistingServer: !process.env.CI },
});
