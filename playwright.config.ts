import { defineConfig, devices } from '@playwright/test';
import { docsWebServer } from './playwright.server';

const PORT = Number(process.env['E2E_PORT'] ?? 4200);
const BASE_URL = process.env['E2E_BASE_URL'] ?? `http://localhost:${PORT}`;

/**
 * The projects `firefox` and `webkit` run only the tests tagged `@cross-browser` (the CI job
 * `e2e-cross-browser` installs these browsers). They exist only when E2E_CROSS_BROWSER is set or
 * a `--project` flag names them, so a plain local or CI run (`pnpm e2e`) is Chromium only and
 * never needs a browser that is not installed. The flag check sets the variable, so the test
 * workers (which load this file again) see the same project list.
 */
const namesCrossBrowserProject = process.argv.some(
  (arg, i, args) =>
    /^--project=(firefox|webkit)$/.test(arg) ||
    ((arg === '--project' || arg === '-p') && /^(firefox|webkit)$/.test(args[i + 1] ?? '')),
);
if (namesCrossBrowserProject) process.env['E2E_CROSS_BROWSER'] = '1';
const CROSS_BROWSER = !!process.env['E2E_CROSS_BROWSER'];
/**
 * E2E_CROSS_BROWSER_ALL runs the WHOLE suite in Firefox and WebKit, not only the tests tagged
 * `@cross-browser` (the workflow `cross-browser-audit.yml`, run by hand).
 */
const CROSS_BROWSER_GREP = process.env['E2E_CROSS_BROWSER_ALL'] ? {} : { grep: /@cross-browser/ };
/**
 * E2E_FIREFOX_PREFS: extra Firefox preferences as a JSON object (the `firefox_prefs` input of
 * `cross-browser-audit.yml`), to find out which browser feature a Firefox failure depends on.
 */
const FIREFOX_PREFS = JSON.parse(process.env['E2E_FIREFOX_PREFS'] || '{}') as Record<
  string,
  string | number | boolean
>;

/**
 * End-to-end tests of the library, run against the docs application. By default Playwright
 * starts `ng serve docs`. Set E2E_STATIC_DIR (a built docs folder) to serve the production build
 * instead (CI does this), or E2E_BASE_URL to run against a deployed docs site. See
 * `playwright.server.ts`.
 */
export default defineConfig({
  testDir: './e2e',
  // The visual regression tests and the GitHub Pages tests have their own configs
  // (playwright.visual.config.ts, playwright.pages.config.ts), and so have the tests with a real
  // screen reader (playwright.screen-reader.config.ts).
  testIgnore: ['**/visual/**', '**/pages/**', '**/screen-reader/**'],
  fullyParallel: true,
  forbidOnly: !!process.env['CI'],
  retries: process.env['CI'] ? 2 : 0,
  workers: process.env['CI'] ? 1 : undefined,
  reporter: process.env['CI'] ? [['github'], ['html', { open: 'never' }]] : 'html',
  use: {
    baseURL: BASE_URL,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    ...(CROSS_BROWSER
      ? [
          {
            name: 'firefox',
            use: {
              ...devices['Desktop Firefox'],
              launchOptions: { firefoxUserPrefs: FIREFOX_PREFS },
            },
            ...CROSS_BROWSER_GREP,
          },
          { name: 'webkit', use: { ...devices['Desktop Safari'] }, ...CROSS_BROWSER_GREP },
          // The official Firefox (E2E_FIREFOX_STOCK: its executable) over WebDriver BiDi, to tell
          // a bug of Playwright's patched Firefox from one of Firefox (#245).
          ...(process.env['E2E_FIREFOX_STOCK']
            ? [
                {
                  name: 'moz-firefox',
                  use: {
                    ...devices['Desktop Firefox'],
                    channel: 'moz-firefox',
                    launchOptions: {
                      executablePath: process.env['E2E_FIREFOX_STOCK'],
                      firefoxUserPrefs: FIREFOX_PREFS,
                    },
                  },
                  ...CROSS_BROWSER_GREP,
                },
              ]
            : []),
        ]
      : []),
  ],
  webServer: docsWebServer(PORT, BASE_URL),
});
