import { defineConfig, devices } from '@playwright/test';

const launchOptions = process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {};

export default defineConfig({
  testDir: 'tests',
  workers: 1,
  timeout: 30_000,
  use: { baseURL: 'http://localhost:3100', launchOptions },
  projects: [
    { name: 'phone', use: { ...devices['Pixel 7'], viewport: { width: 360, height: 740 } } },
    { name: 'desktop', use: { viewport: { width: 1280, height: 800 } }, grep: /@screen/ },
  ],
  webServer: {
    command: 'npm run build && npx next start -p 3100',
    url: 'http://localhost:3100/privacy',
    timeout: 180_000,
    reuseExistingServer: false,
  },
});
