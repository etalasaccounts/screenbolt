import { defineConfig, devices } from '@playwright/test';
import { databaseUrl } from './tests/database-setup';

const port = 3100;
const baseURL = `http://localhost:${port}`;

/** Runs the last production build against the test database. */
export default defineConfig({
  testDir: 'tests/browser',
  globalSetup: './tests/database-setup.ts',
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  use: { baseURL, screenshot: 'only-on-failure' },
  projects: [{ name: 'chromium', use: devices['Desktop Chrome'] }],
  webServer: {
    command: 'npm run start',
    url: `${baseURL}/login`,
    env: { PORT: String(port), DATABASE_URL: databaseUrl, AUTH_SECRET: 'only-for-tests', NEXTAUTH_URL: baseURL },
  },
});
