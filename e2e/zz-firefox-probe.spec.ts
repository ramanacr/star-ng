import { expect, Page, test } from '@playwright/test';
import { openPage } from './support';

// TEMPORARY probe for #245: which step crashes the Firefox content process.
const nav = (page: Page) => page.getByRole('navigation', { name: 'On this page' });
const linkTexts = async (page: Page) =>
  (await nav(page).getByRole('link').allTextContents()).map((text) => text.trim());
const headings = (page: Page) =>
  page
    .locator('#main h2')
    .evaluateAll((list) =>
      list
        .filter((element) => !element.closest('.docs-example__live'))
        .map((element) => element.textContent?.trim()),
    );
const idle = async (page: Page) => {
  for (let i = 0; i < 25; i++) {
    await page.evaluate(() => document.title);
    await page.waitForTimeout(200);
  }
};

async function css(page: Page, text: string): Promise<void> {
  await page.addInitScript((content) => {
    const add = () => {
      const style = document.createElement('style');
      style.textContent = content;
      document.documentElement.append(style);
    };
    if (document.documentElement) add();
    else document.addEventListener('DOMContentLoaded', add);
  }, text);
}

const VARIANTS: Record<string, (page: Page) => Promise<void>> = {
  base: async () => undefined,
  noBackdrop: (page) =>
    css(page, '*,*::before,*::after,::backdrop{backdrop-filter:none!important}'),
  noContentVisibility: (page) => css(page, '*{content-visibility:visible!important}'),
  noMotion: (page) =>
    css(page, '*,*::before,*::after{animation:none!important;transition:none!important}'),
  noSticky: (page) => css(page, '*{position:static!important}'),
  noContainer: (page) => css(page, '*{container-type:normal!important}'),
  noFilters: (page) =>
    css(
      page,
      '*,*::before,*::after{filter:none!important;mask:none!important;clip-path:none!important}',
    ),
  noTransform: (page) =>
    css(page, '*,*::before,*::after{transform:none!important;translate:none!important}'),
  noIntersectionObserver: (page) =>
    page.addInitScript(() => {
      window.IntersectionObserver = class {
        observe() {}
        unobserve() {}
        disconnect() {}
        takeRecords() {
          return [];
        }
      } as unknown as typeof IntersectionObserver;
    }),
  noResizeObserver: (page) =>
    page.addInitScript(() => {
      window.ResizeObserver = class {
        observe() {}
        unobserve() {}
        disconnect() {}
      } as unknown as typeof ResizeObserver;
    }),
};

async function steps(page: Page): Promise<void> {
  await expect(nav(page)).toBeVisible();
  await expect(nav(page).getByText('On this page', { exact: true })).toBeVisible();
  const h = await headings(page);
  await expect.poll(() => linkTexts(page)).toEqual(h);
  await idle(page);
}

const STATIC = `<!doctype html><html><head><title>Button</title></head><body>
<main id="main"><h1>Button</h1>${['Variants', 'Sizes', 'Icons', 'Loading', 'API']
  .map((t) => `<h2>${t}</h2><p>${'text '.repeat(400)}</p>`)
  .join('')}</main>
<nav aria-label="On this page"><p>On this page</p><ul>${[
  'Variants',
  'Sizes',
  'Icons',
  'Loading',
  'API',
]
  .map((t) => `<li><a href="#${t}">${t}</a></li>`)
  .join('')}</ul></nav></body></html>`;

test.describe('firefox probe pages', () => {
  test.use({ viewport: { width: 1280, height: 800 } });
  test('firefox probe page staticHtml', async ({ page }) => {
    await page.setContent(STATIC);
    await steps(page);
  });
  test('firefox probe page staticWithAppCss', async ({ page }) => {
    const index = await (await page.request.get('/')).text();
    const link = index.match(/<link rel="stylesheet" href="[^"]+">/)?.[0] ?? '';
    await page.route('**/probe-static.html', (route) =>
      route.fulfill({
        contentType: 'text/html',
        body: STATIC.replace('</head>', `${link}</head>`),
      }),
    );
    await page.goto('/probe-static.html');
    await steps(page);
  });
  test('firefox probe page appWithoutCss', async ({ page }) => {
    await page.route('**/*.css', (route) => route.abort());
    await openPage(page, '/controls/button', 'Button');
    await steps(page);
  });
  test('firefox probe page gettingStarted', async ({ page }) => {
    await openPage(page, '/guides/getting-started', 'Getting started');
    await steps(page);
  });
  test('firefox probe page radio', async ({ page }) => {
    await openPage(page, '/controls/radio', 'Radio');
    await steps(page);
  });
});

test.describe('firefox probe', () => {
  test.use({ viewport: { width: 1280, height: 800 } });
  for (const [name, setup] of Object.entries({ base: VARIANTS['base']! })) {
    test(`firefox probe ${name}`, async ({ page }) => {
      await setup(page);
      await openPage(page, '/controls/button', 'Button');
      await steps(page);
      expect(await page.evaluate(() => document.title)).toContain('Button');
    });
  }
});
