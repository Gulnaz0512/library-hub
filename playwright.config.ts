import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: false,
  workers: 1,
  reporter: 'list',
  use: {
    baseURL: process.env.LIBRARYHUB_TEST_APP_URL ?? 'http://localhost:3000',
    trace: 'off',
    screenshot: 'off',
    ...(process.env.LIBRARYHUB_BROWSER_EXECUTABLE
      ? { launchOptions: { executablePath: process.env.LIBRARYHUB_BROWSER_EXECUTABLE } }
      : {}),
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
});
