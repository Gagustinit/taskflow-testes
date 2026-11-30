'use strict';

const { defineConfig, devices } = require('@playwright/test');

const PORT = 3100;

module.exports = defineConfig({
  testDir: './tests/e2e',
  // O estado do servidor é compartilhado (repositório em memória), então os testes rodam em série.
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: [
    ['list'],
    ['json', { outputFile: 'reports/playwright.json' }],
    ['html', { open: 'never', outputFolder: 'reports/playwright-html' }],
  ],
  outputDir: 'reports/playwright-artifacts',
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'node src/server.js',
    url: `http://localhost:${PORT}/api/health`,
    env: { PORT: String(PORT), ENABLE_TEST_ROUTES: '1' },
    reuseExistingServer: !process.env.CI,
    timeout: 15_000,
  },
});
