import { defineConfig } from '@playwright/test';

const url = 'http://localhost:4317/startan/';
// The installed Edge, so no browser has to be downloaded.
const edge = { channel: 'msedge' } as const;

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  reporter: 'list',
  use: { ...edge, baseURL: url, locale: 'en-GB' },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1440, height: 900 } } },
    { name: 'tablet', use: { viewport: { width: 1180, height: 820 }, hasTouch: true, isMobile: true } },
    { name: 'phone', use: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } },
  ],
  webServer: { command: 'npm run build && node e2e/serve.mjs', url, reuseExistingServer: false },
});
