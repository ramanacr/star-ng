import { withGuidepup } from '@guidepup/playwright';
import { defineConfig, devices } from '@playwright/test';
import { docsWebServer } from './playwright.server';

const PORT = Number(process.env['E2E_PORT'] ?? 4200);
const BASE_URL = process.env['E2E_BASE_URL'] ?? `http://localhost:${PORT}`;

/**
 * Tests with a real screen reader (#36), run by `.github/workflows/screen-reader.yml`. Guidepup
 * starts the screen reader of the operating system and records what it speaks:
 *
 * - Windows: NVDA, with Chromium (Chrome for Testing).
 * - macOS: VoiceOver, with WebKit.
 * - Linux: Orca (Ubuntu 26.04 or Debian 13 and later), with Chromium.
 *
 * A screen reader is one per machine, so `withGuidepup` runs one test at a time and with a
 * visible browser. The machine needs `guidepup setup` first (it changes system settings), so do
 * not run these tests on your own computer unless you know what that does; the workflow runs them
 * on throw-away CI machines. The spoken phrases of each test are attached to its result.
 */
const browser = process.platform === 'darwin' ? 'webkit' : 'chromium';
const device = browser === 'webkit' ? devices['Desktop Safari'] : devices['Desktop Chrome'];

export default defineConfig(
  withGuidepup({
    testDir: './e2e/screen-reader',
    forbidOnly: !!process.env['CI'],
    retries: process.env['CI'] ? 1 : 0,
    // A screen reader is slow: each step waits until the speech ends.
    timeout: 180_000,
    expect: { timeout: 15_000 },
    reporter: process.env['CI']
      ? [
          ['github'],
          ['line'],
          ['json', { outputFile: 'results/screen-reader.json' }],
          ['html', { open: 'never' }],
        ]
      : 'list',
    use: {
      baseURL: BASE_URL,
      trace: 'retain-on-failure',
      screenshot: 'only-on-failure',
      video: 'retain-on-failure',
    },
    projects: [
      {
        name: browser,
        use: {
          ...device,
          // The accessibility tree of Chromium is built only when an assistive technology asks
          // for it. Guidepup starts the screen reader after the browser, so turn it on here.
          launchOptions: browser === 'chromium' ? { args: ['--force-renderer-accessibility'] } : {},
        },
      },
    ],
    webServer: docsWebServer(PORT, BASE_URL),
  }),
);
