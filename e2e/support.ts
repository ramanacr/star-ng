import { BrowserContext, expect, Locator, Page, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Route paths of the docs navigation, read from `nav.ts` as text. The file is not imported:
 * it loads every docs page with a dynamic `import()`, which the e2e project cannot type check.
 */
export const DOCS_PAGES: readonly string[] = [
  ...readFileSync(join(__dirname, '../projects/docs/src/app/nav.ts'), 'utf8').matchAll(
    /^\s+path: '([^']+)',$/gm,
  ),
].map((match) => match[1]);

/**
 * Sizes measured in different browsers. Chromium and WebKit place boxes on a grid of 1/64 px, and
 * Firefox reports values such as 32.000244 for a 32px box, so an exact `toBe` on a
 * `boundingBox()`, a `getBoundingClientRect()` or a computed length passes in one browser and
 * fails in the next. A test that runs in every browser (`@cross-browser`) compares a measured
 * value through these helpers; `tools/e2e-measure.test.mjs` checks that it does.
 *
 * - `px(value)`: rounds to 1/100 px, for a value that the layout makes a whole size (a 32px box).
 * - `near(actual, expected)` and `expectClose(actual, expected)`: within a tolerance, for two
 *   measurements that should match (each can sit on its own sub-pixel) or a size that a browser
 *   may round.
 */

/** Rounds a length to 1/100 px. `+ 0` turns -0 (a tiny negative difference) into 0. */
export const px = (value: number): number => Math.round(value * 100) / 100 + 0;

/** The difference, in px, that is sub-pixel rounding of a browser and not a layout fault. */
export const TOLERANCE = 0.5;

/** `true` when `actual` is within `tolerance` px of `expected`. */
export function near(actual: number, expected: number, tolerance = TOLERANCE): boolean {
  return Math.abs(actual - expected) <= tolerance;
}

/** Expects `actual` within `tolerance` px of `expected`; the message shows both values. */
export function expectClose(
  actual: number,
  expected: number,
  message?: string,
  tolerance = TOLERANCE,
): void {
  expect(
    near(actual, expected, tolerance),
    `${message ? `${message}: ` : ''}${px(actual)}px is within ${tolerance}px of ${px(expected)}px`,
  ).toBe(true);
}

/**
 * The `scrollbar-width` that this browser computes for an element that asks for `value`. Compare
 * a computed `scrollbar-width` with it, not with the keyword: the test browser can override the
 * scroll bars of the whole page (headless Firefox in Playwright reports `none` for every element).
 */
export async function scrollbarWidthOf(
  page: Page,
  value: 'auto' | 'thin' | 'none' = 'thin',
): Promise<string> {
  return page.evaluate((asked) => {
    const probe = document.createElement('div');
    probe.style.cssText = `overflow: auto; scrollbar-width: ${asked}`;
    document.body.append(probe);
    const computed = getComputedStyle(probe).scrollbarWidth;
    probe.remove();
    return computed;
  }, value);
}

/**
 * Tests that need a development build carry the tag `@dev` in the title and call this first.
 * The static run (E2E_STATIC_DIR, the production build) skips them; the CI job `e2e-dev` and a
 * normal local run (`ng serve`) execute them. Use it only for a check that a production build
 * cannot do, for example `window.ng`.
 */
export function needsDevBuild(): void {
  test.skip(
    !!process.env['E2E_STATIC_DIR'] && !process.env['E2E_BASE_URL'],
    'needs a development build (window.ng): run by the e2e-dev job against ng serve',
  );
}

/**
 * Opens a docs page, waits for its heading and then for hydration. The production build is
 * prerendered, so the page is visible before the application runs, and a key, a click or a fill
 * before hydration is lost. A hydrated component loses its `ngh` attribute; the development
 * server does not prerender, so there the wait ends at once.
 */
export async function openPage(page: Page, path: string, heading: string | RegExp): Promise<void> {
  await page.goto(path);
  await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible();
  await expect(page.locator('docs-root[ngh], #main [ngh]')).toHaveCount(0, { timeout: 15_000 });
}

/**
 * Waits until a docs page has settled, without `waitForLoadState('networkidle')`. That wait ends
 * only when the browser reports every request as finished, and Playwright's Firefox 162 (build
 * 1586) sometimes never reports one, although the page has every response (#245). The steps:
 *
 * 1. Hydration ends (see `openPage`): the route and its examples have run.
 * 2. No new request starts for `quietMs`, so a late `import()` or image still gets waited for. It
 *    counts starts, not finishes, so a lost finish event cannot stall it.
 * 3. The fonts and the images that are not lazy have loaded or failed.
 *
 * Animations are left to the caller (`a11y.spec.ts` waits for them).
 */
export async function waitForSettledPage(page: Page, quietMs = 500): Promise<void> {
  let lastRequest = Date.now();
  const onRequest = (): void => {
    lastRequest = Date.now();
  };
  page.on('request', onRequest);
  try {
    await expect(page.locator('docs-root[ngh], #main [ngh]')).toHaveCount(0, { timeout: 15_000 });
    await expect
      .poll(() => Date.now() - lastRequest >= quietMs, {
        message: `no request starts for ${quietMs}ms`,
        intervals: [100],
        timeout: 15_000,
      })
      .toBe(true);
  } finally {
    page.off('request', onRequest);
  }
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all(
      [...document.images]
        .filter((image) => !image.complete && image.loading !== 'lazy')
        .map(
          (image) =>
            new Promise((resolve) => {
              image.addEventListener('load', resolve, { once: true });
              image.addEventListener('error', resolve, { once: true });
            }),
        ),
    );
  });
}

/**
 * Opens a page of the docs with the side navigation, as a visitor does: the search field filters
 * the list to the page (which opens its group), then the link is clicked. The page must be
 * hydrated (see `openPage`).
 */
export async function openFromNav(page: Page, label: string): Promise<void> {
  const nav = page.locator('#docs-nav');
  await nav.getByRole('searchbox', { name: 'Search pages' }).fill(label);
  await nav.getByRole('link', { name: label, exact: true }).click();
}

/**
 * Waits until the cross-fade of a page change (a view transition of the router) has ended.
 * While it runs, the browser sends every pointer event to the document element, not to the
 * page, so a `page.mouse` press on the new page does nothing. A `click()` does not need this:
 * it waits until the element receives the pointer events.
 */
export async function pageTransitionDone(page: Page): Promise<void> {
  // Without `document.activeViewTransition` the wait below would end at once and hide the cause
  // of a missed press, so the helper fails instead.
  expect(
    await page.evaluate(() => 'activeViewTransition' in document),
    'document.activeViewTransition is supported by this browser',
  ).toBe(true);
  await page.waitForFunction(
    () => !(document as Document & { activeViewTransition?: unknown }).activeViewTransition,
  );
}

/**
 * Skips the rest of a test that needs `pageTransitionDone` in a browser without
 * `document.activeViewTransition` (Chromium has it; the Firefox and WebKit projects of the
 * `@cross-browser` run may not). Without it the end of the cross-fade cannot be awaited.
 */
export async function skipWithoutActiveViewTransition(page: Page): Promise<void> {
  const supported = await page.evaluate(() => 'activeViewTransition' in document);
  test.skip(
    !supported,
    'document.activeViewTransition is missing in this browser (Chromium-only API today)',
  );
}

/**
 * After a click outside an open menu, the menu is gone and the focus is not left on a removed
 * menu item (the menus blur their item before they fade): the active element is in the document
 * and outside the overlay container, and Tab still moves the focus to a control of the page.
 */
export async function expectFocusLeftMenu(page: Page): Promise<void> {
  await expect(page.locator('.cdk-overlay-container').getByRole('menu')).toHaveCount(0);
  const state = await page.evaluate(() => {
    const active = document.activeElement;
    return {
      connected: !!active?.isConnected,
      inOverlay: !!active?.closest('.cdk-overlay-container'),
    };
  });
  expect(state).toEqual({ connected: true, inOverlay: false });
  await page.keyboard.press('Tab');
  expect(await page.evaluate(() => document.activeElement !== document.body)).toBe(true);
}

/** The live area of one example of the open page, found by the example heading. */
export function example(page: Page, heading: string): Locator {
  return page
    .locator('docs-example')
    .filter({ has: page.getByRole('heading', { level: 2, name: heading, exact: true }) })
    .locator('.docs-example__live');
}

/** Console errors and page errors of a page, collected from the moment of the call. */
export function collectErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(error.message));
  return errors;
}

/**
 * WCAG contrast ratio of the text color against the fill color of each visible element.
 * Returns the elements under `minimum`.
 */
export async function lowContrast(
  elements: Locator,
  minimum = 4.5,
): Promise<{ name: string; ratio: number }[]> {
  const measured = await elements.evaluateAll((nodes) => {
    // `rgb(79, 70, 229)` has 0-255 channels; `color(srgb 0.55 0.32 0.14)` (the result of
    // `color-mix()`) has 0-1 channels.
    const channels = (color: string) => {
      const unit = color.startsWith('color(') ? 1 : 255;
      return (color.replace(/^color\(srgb/, '').match(/[\d.]+/g) ?? []).slice(0, 3).map((value) => {
        const share = Number(value) / unit;
        return share <= 0.03928 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
      });
    };
    const luminance = (color: string) => {
      const [red, green, blue] = channels(color);
      return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
    };
    return nodes
      .filter((node) => (node as HTMLElement).offsetWidth > 0)
      .map((node) => {
        const style = getComputedStyle(node);
        const text = luminance(style.color);
        const fill = luminance(style.backgroundColor);
        const ratio = (Math.max(text, fill) + 0.05) / (Math.min(text, fill) + 0.05);
        return { name: node.className, ratio: Math.round(ratio * 10) / 10 };
      });
  });
  return measured.filter((item) => item.ratio < minimum);
}

/**
 * A toolbar control of an editor example. When its group is in the "More actions" panel (a
 * narrow page), the panel opens first.
 */
export async function editorTool(live: Locator, name: string): Promise<Locator> {
  const control = live.getByRole('button', { name, exact: true });
  if ((await control.count()) === 0) {
    await live.getByRole('button', { name: 'More actions' }).click();
  }
  return control;
}

/**
 * Stores a value in `localStorage` before the page scripts run, like a product that saved the
 * visitor's choice (theme, direction). The official Firefox (WebDriver BiDi) also runs init scripts
 * in the first `about:blank` document, where storage throws "The operation is insecure"; that
 * document is skipped.
 */
export async function presetStorage(
  target: Page | BrowserContext,
  key: string,
  value: string,
): Promise<void> {
  await target.addInitScript(
    ([name, text]) => {
      try {
        localStorage.setItem(name, text);
      } catch {
        // A document without storage (about:blank): the docs page itself sets it.
      }
    },
    [key, value] as const,
  );
}
