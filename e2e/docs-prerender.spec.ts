import { expect, test } from '@playwright/test';
import * as sass from 'sass';
import { collectErrors, DOCS_PAGES } from './support';

/**
 * Every docs page is prerendered: the production build writes `<route>/index.html` with the
 * title, the first-level heading and the text of that page in the HTML source. These tests read
 * that source with `request.get` (no JavaScript runs), so they cannot pass because the browser
 * rendered the page after the load.
 *
 * The static server of the test run answers an address without a file with the client-rendered
 * shell `index.csr.html` (status 200). The shell has no heading, so a page that was not
 * prerendered fails on its heading text and not only on its status.
 *
 * The development server (`ng serve`) does not prerender: these tests run against the production
 * build (`E2E_STATIC_DIR`) or a deployed site (`E2E_BASE_URL`).
 */
test.skip(
  !process.env['E2E_STATIC_DIR'] && !process.env['E2E_BASE_URL'],
  'needs the production build, which prerenders (E2E_STATIC_DIR): the dev server does not',
);

/** Text of the first element with this tag, without nested tags. */
const textOf = (html: string, tag: string): string =>
  (new RegExp(`<${tag}[^>]*>([^]*?)</${tag}>`).exec(html)?.[1] ?? '')
    .replace(/<[^>]*>/g, '')
    .trim();

test.describe('prerendered docs pages', () => {
  for (const [path, title, heading, text] of [
    ['/', 'StarNG', 'StarNG', 'Accessible Angular controls built on signals'],
    ['/controls/table', 'Table · StarNG', 'Table', 'A data table with typed columns'],
    ['/controls/select', 'Select · StarNG', 'Select', 'A dropdown for one choice'],
    ['/guides/theming', 'Theming and tokens · StarNG', 'Theming and tokens', '--star-'],
  ] as const) {
    test(`${path} answers 200 with its own title, heading and text in the HTML`, async ({
      request,
    }) => {
      const response = await request.get(path);
      expect(response.status()).toBe(200);
      const html = await response.text();
      expect(textOf(html, 'title')).toBe(title);
      expect(textOf(html, 'h1')).toBe(heading);
      expect(html).toContain(text);
      // The page text is inside the application root: it was rendered, not only the shell.
      expect(html).toMatch(/<docs-root[^>]*>\s*<a [^>]*docs-skip/);
    });
  }

  test('every page of the navigation has its heading in the HTML', async ({ request }) => {
    expect(DOCS_PAGES.length).toBeGreaterThan(90);
    const missing: string[] = [];
    for (const path of DOCS_PAGES) {
      const response = await request.get(`/${path}`);
      const heading = textOf(await response.text(), 'h1');
      if (response.status() !== 200 || !heading) missing.push(`${path}: ${response.status()}`);
    }
    expect(missing).toEqual([]);
  });

  test('an unknown address gets the fallback shell, not the content of a page', async ({
    page,
    request,
  }) => {
    const response = await request.get('/no/such/page');
    const html = await response.text();
    expect(html).toContain('<docs-root></docs-root>');
    expect(html).not.toContain('<h1');
    // The shell starts the application, and the router shows the "Page not found" page. The
    // address stays, so the visitor sees which link is wrong.
    await page.goto('/no/such/page');
    await expect(page.getByRole('heading', { level: 1, name: 'Page not found' })).toBeVisible();
    await expect(page.getByRole('main')).toContainText('/no/such/page');
    await expect(page).toHaveURL(/\/no\/such\/page$/);
    await expect(page).toHaveTitle('Page not found · StarNG');
    await page.getByRole('link', { name: 'Go to the home page' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'StarNG' })).toBeVisible();
  });

  test('the browser reuses the prerendered page (hydration) without an error', async ({ page }) => {
    const errors = collectErrors(page);
    // Counts the header elements that the document loses while the application starts. A
    // second render would remove the header of the prerendered page and draw a new one.
    await page.addInitScript(() => {
      (window as unknown as { __headerRemoved: number }).__headerRemoved = 0;
      new MutationObserver((records) => {
        for (const record of records)
          for (const node of record.removedNodes)
            if (node instanceof Element && node.matches('.docs-header'))
              (window as unknown as { __headerRemoved: number }).__headerRemoved++;
      }).observe(document, { childList: true, subtree: true });
    });
    await page.goto('/controls/table');
    await expect(page.getByRole('heading', { level: 1, name: 'Table' })).toBeVisible();
    // The application is running: the direction button responds.
    const direction = page.getByRole('button', { name: /^Text direction: / });
    await expect(direction).toHaveAttribute('aria-pressed', 'false');
    await direction.click();
    await expect(direction).toHaveAttribute('aria-pressed', 'true');
    expect(
      await page.evaluate(() => (window as unknown as { __headerRemoved: number }).__headerRemoved),
    ).toBe(0);
    expect(errors).toEqual([]);
  });
});

test.describe('event replay', () => {
  test('a click before the application starts runs after hydration', async ({ page }) => {
    const errors = collectErrors(page);
    // Holds the application bundle until the click is done; the first-paint scripts load.
    let release: () => void = () => undefined;
    const held = new Promise<void>((resolve) => (release = resolve));
    await page.route(/\/main-[^/]+\.js$/, async (route) => {
      await held;
      await route.continue();
    });
    // A module script delays DOMContentLoaded, so the test waits only for the response.
    await page.goto('/controls/table', { waitUntil: 'commit' });
    const direction = page.getByRole('button', { name: /^Text direction: / });
    await expect(direction).toHaveAttribute('aria-pressed', 'false');
    expect(await page.evaluate(() => document.documentElement.hasAttribute('ng-version'))).toBe(
      false,
    );
    await direction.click();
    release();
    // The event contract recorded the click; hydration replays it.
    await expect(direction).toHaveAttribute('aria-pressed', 'true');
    expect(errors).toEqual([]);
  });
});

test.describe('saved text direction on the prerendered page', () => {
  /** Keeps the two first-paint scripts and stops every other script, so the app never starts. */
  const blockApplication = async (page: import('@playwright/test').Page) =>
    page.route('**/*.js', (route) =>
      /\/(docs-direction|star-theme)-first-paint\.js$/.test(new URL(route.request().url()).pathname)
        ? route.continue()
        : route.abort(),
    );

  test('a saved rtl choice sets dir="rtl" before the application runs', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('star-direction', 'rtl'));
    await blockApplication(page);
    await page.goto('/controls/table');
    // The prerendered HTML says dir="ltr": only the first-paint script can have set this.
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
    // Nothing started: no application, no hydrated header.
    await expect(page.locator('.docs-header')).toHaveCount(1);
    expect(await page.evaluate(() => document.documentElement.hasAttribute('ng-version'))).toBe(
      false,
    );
  });

  test('without a saved choice, or with ltr, the direction stays ltr', async ({ page }) => {
    await blockApplication(page);
    await page.goto('/controls/table');
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
    await page.evaluate(() => localStorage.setItem('star-direction', 'ltr'));
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
  });

  test('blocked storage does not throw and keeps ltr', async ({ page }) => {
    // Only uncaught exceptions count: the blocked application scripts log failed requests.
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.addInitScript(() => {
      Object.defineProperty(window, 'localStorage', {
        get() {
          throw new DOMException('blocked', 'SecurityError');
        },
      });
    });
    await blockApplication(page);
    await page.goto('/controls/table');
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
    expect(errors).toEqual([]);
  });

  test('the application keeps rtl: no flip, no console error', async ({ page }) => {
    const errors = collectErrors(page);
    await page.addInitScript(() => {
      localStorage.setItem('star-direction', 'rtl');
      // Every value that `dir` on <html> gets while the page loads.
      const seen: (string | null)[] = [];
      (window as unknown as { __dirSeen: typeof seen }).__dirSeen = seen;
      new MutationObserver((records) => {
        for (const record of records)
          if (record.attributeName === 'dir')
            seen.push((record.target as Element).getAttribute('dir'));
      }).observe(document, { attributes: true, attributeFilter: ['dir'], subtree: true });
    });
    await page.goto('/controls/table');
    await expect(page.getByRole('heading', { level: 1, name: 'Table' })).toBeVisible();
    const direction = page.getByRole('button', { name: /^Text direction: / });
    await expect(direction).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
    const seen = await page.evaluate(
      () => (window as unknown as { __dirSeen: (string | null)[] }).__dirSeen,
    );
    expect(seen).not.toContain('ltr');
    expect(errors).toEqual([]);
  });
});

test('the prerendered styling hooks guide has the pass-through and the unstyled mode', async ({
  request,
}) => {
  const html = await (await request.get('/guides/styling-hooks')).text();
  // The select with a pass-through: its trigger has the data attribute of the pt.
  expect(html).toContain('data-test="city-trigger"');
  // The unstyled select: its trigger and control parts are marked in the server HTML too.
  const unstyled = /<star-select[^>]*aria-label|<star-select[^>]*data-star-unstyled[^>]*>/.exec(
    html,
  );
  expect(unstyled).not.toBeNull();
  expect(html).toMatch(
    /data-star-part="triggerPanel"[^>]*data-star-unstyled|data-star-unstyled[^>]*data-star-part="triggerPanel"/,
  );
});

/** The `star-*` classes that the rules of a stylesheet style (not the ones under `:not()`). */
function styledClasses(css: string): Set<string> {
  // A class named only inside `:not()` or `:has()` is a condition of the rule, not a class that
  // the rule styles (the rule signatures below ignore these arguments too).
  const withoutNot = css.replace(/:(?:not|has)\((?:[^()]|\([^()]*\))*\)/g, '');
  return new Set([...withoutNot.matchAll(/\.(star-[a-z0-9_-]+)/g)].map((m) => m[1]));
}

/**
 * Rule signatures of a stylesheet: for each selector, its sorted `star-*` classes (`.star-x`) and
 * element names (`star-x`), outside brackets and the arguments of functional pseudo-classes. A
 * signature ignores what minifiers rewrite (whitespace, quotes, `::before`), so the compiled
 * library and the built docs CSS give the same signature for the same rule.
 */
function signatures(css: string): Set<string> {
  const out = new Set<string>();
  for (const m of css.matchAll(/([^{};]+)\{/g)) {
    const prelude = m[1].trim();
    if (!prelude || prelude.startsWith('@')) continue;
    let depth = 0;
    let plain = '';
    for (const c of prelude) {
      if (c === '[' || c === '(') depth++;
      if (depth === 0) plain += c;
      if (c === ']' || c === ')') depth--;
    }
    for (const selector of plain.split(',')) {
      const tokens = new Set(
        [...selector.matchAll(/(^|[\s>+~.])(star-[a-z0-9_-]+)/g)].map((t) =>
          t[1] === '.' ? `.${t[2]}` : t[2],
        ),
      );
      if (tokens.size) out.add([...tokens].sort().join(' '));
    }
  }
  return out;
}

/**
 * Route styles, checked from the outside (independent of tools/docs-page-styles.mjs): every
 * `star-*` class in the prerendered HTML of a page that star-ng.css styles is also styled by the
 * CSS that the page loads, the global stylesheet and the route styles in its `<head>`. Then per
 * rule: every library rule whose classes and element names all occur in the HTML is loaded.
 */
test.describe('route styles in the prerendered HTML', () => {
  const libraryCss = sass.compile('projects/star-ng/styles/star-ng.scss', {
    style: 'compressed',
  }).css;
  const library = styledClasses(libraryCss);
  const librarySignatures = signatures(libraryCss);
  for (const path of [
    'controls/table',
    'controls/select',
    'controls/scheduler',
    'controls/date-picker',
    'controls/tree-table',
    'guides/forms',
  ]) {
    test(`${path} loads the CSS of every library class in its HTML`, async ({ request }) => {
      const html = await (await request.get(`/${path}`)).text();
      const head = html.slice(0, html.indexOf('</head>'));
      const inline = [...head.matchAll(/<style[^>]*>([^]*?)<\/style>/g)].map((m) => m[1]);
      expect(inline.join('').length).toBeGreaterThan(1000);
      const href = /<link rel="stylesheet" href="([^"]+)"/.exec(head)?.[1];
      expect(href).toBeTruthy();
      const global = await (await request.get(`/${href}`)).text();
      const loaded = styledClasses([global, ...inline].join('\n'));
      const used = new Set<string>();
      for (const m of html.matchAll(/class="([^"]*)"/g)) {
        for (const name of m[1].split(/\s+/)) if (name.startsWith('star-')) used.add(name);
      }
      expect(used.size).toBeGreaterThan(20);
      const missing = [...used].filter((name) => library.has(name) && !loaded.has(name));
      expect(missing).toEqual([]);

      // Per rule, not only per class: a partial that is missing while another partial styles
      // the same classes fails here. Limit: a rule that needs a class or element that appears
      // only after hydration or on interaction is not checked.
      const vocabulary = new Set([
        ...[...used].map((name) => `.${name}`),
        ...[...html.matchAll(/<(star-[a-z0-9-]+)/g)].map((m) => m[1]),
      ]);
      const loadedSignatures = signatures([global, ...inline].join('\n'));
      const needed = [...librarySignatures].filter((signature) =>
        signature.split(' ').every((token) => vocabulary.has(token)),
      );
      expect(needed.length).toBeGreaterThan(20);
      expect(needed.filter((signature) => !loadedSignatures.has(signature))).toEqual([]);
    });
  }
});
