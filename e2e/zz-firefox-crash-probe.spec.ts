import { expect, Page, test } from '@playwright/test';

/**
 * TEMPORARY (#245): finds which step of a crashing test crashes the Firefox content process.
 * Opening /controls/button and waiting does not crash; the failing test (docs-outline "lists the
 * sections") does. Each probe runs a prefix of that test and logs which step the page died at.
 * Run with `--grep @firefox-probe` on Firefox only.
 */

type Step = [string, (page: Page) => Promise<unknown>];

const heading = (page: Page) => page.getByRole('heading', { level: 1, name: 'Button' });
const outline = (page: Page) => page.getByRole('navigation', { name: 'On this page' });

const STEPS: Step[] = [
  ['goto', (page) => page.goto('/controls/button')],
  ['heading visible', (page) => expect(heading(page)).toBeVisible()],
  [
    'hydrated',
    (page) => expect(page.locator('docs-root[ngh], #main [ngh]')).toHaveCount(0, { timeout: 15_000 }),
  ],
  ['outline visible', (page) => expect(outline(page)).toBeVisible()],
  ['outline title', (page) => expect(outline(page).getByText('On this page', { exact: true })).toBeVisible()],
  ['h2 list', (page) => page.locator('#main h2').evaluateAll((list) => list.length)],
  ['outline links', (page) => outline(page).getByRole('link').allTextContents()],
  ['outline box', (page) => outline(page).boundingBox()],
  ['main box', (page) => page.locator('#main').boundingBox()],
  ['idle 3s', (page) => page.waitForTimeout(3_000)],
  ['alive', (page) => page.evaluate(() => document.title)],
];

async function run(page: Page, steps: Step[], label: string): Promise<void> {
  let crashed = false;
  page.on('crash', () => (crashed = true));
  let failedAt = '-';
  let message = '';
  for (const [name, step] of steps) {
    try {
      await step(page);
    } catch (error) {
      failedAt = name;
      message = String(error).split('\n')[0].slice(0, 200);
      break;
    }
  }
  console.log(`PROBE ${label}: failedAt=${failedAt} crashed=${crashed} ${message}`);
}

test.describe('firefox crash probe', () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  // The whole sequence, and the same with a pause after the load so hydration ends untouched.
  test('full @firefox-probe', async ({ page }) => {
    test.setTimeout(60_000);
    await run(page, STEPS, 'full');
  });

  test('pause after goto @firefox-probe', async ({ page }) => {
    test.setTimeout(60_000);
    const steps: Step[] = [STEPS[0], ['pause 4s', (p) => p.waitForTimeout(4_000)], ...STEPS.slice(1)];
    await run(page, steps, 'pause-after-goto');
  });

  // Each step alone after the load (with the pause), to find the one that crashes.
  for (let index = 1; index < STEPS.length - 2; index++) {
    test(`only ${STEPS[index][0]} @firefox-probe`, async ({ page }) => {
      test.setTimeout(60_000);
      const steps: Step[] = [
        STEPS[0],
        ['pause 4s', (p) => p.waitForTimeout(4_000)],
        STEPS[index],
        ...STEPS.slice(-2),
      ];
      await run(page, steps, `only ${STEPS[index][0]}`);
    });
  }

  // Pairs: one earlier step, then the outline links.
  for (let index = 1; index < 6; index++) {
    test(`pair ${STEPS[index][0]} + outline links @firefox-probe`, async ({ page }) => {
      test.setTimeout(60_000);
      const steps: Step[] = [STEPS[0], STEPS[1], STEPS[2], STEPS[index], STEPS[6], ...STEPS.slice(-2)];
      await run(page, steps, `pair ${STEPS[index][0]}`);
    });
  }

  test('outline links twice @firefox-probe', async ({ page }) => {
    test.setTimeout(60_000);
    await run(page, [STEPS[0], STEPS[1], STEPS[2], STEPS[6], STEPS[6], STEPS[6], ...STEPS.slice(-2)], 'links x3');
  });

  // The same reads in plain DOM code, without the selector engine of Playwright.
  test('plain DOM @firefox-probe', async ({ page }) => {
    test.setTimeout(60_000);
    const dom: Step = [
      'dom reads',
      (p) =>
        p.evaluate(() => {
          const nav = document.querySelector('nav[aria-label="On this page"]');
          const out: unknown[] = [nav?.getBoundingClientRect().height];
          out.push([...document.querySelectorAll('#main h2')].map((h) => h.textContent));
          out.push([...(nav?.querySelectorAll('a') ?? [])].map((a) => a.textContent));
          for (const element of document.querySelectorAll('*')) {
            getComputedStyle(element).display;
            getComputedStyle(element, '::before').content;
            getComputedStyle(element, '::after').content;
          }
          return out;
        }),
    ];
    await run(page, [STEPS[0], STEPS[1], STEPS[2], dom, dom, ...STEPS.slice(-2)], 'plain DOM');
  });

  test('aria snapshot @firefox-probe', async ({ page }) => {
    test.setTimeout(60_000);
    const snap: Step = ['aria snapshot', (p) => p.locator('body').ariaSnapshot()];
    await run(page, [STEPS[0], STEPS[1], STEPS[2], snap, snap, ...STEPS.slice(-2)], 'aria snapshot');
  });

  // CSS overrides on the crashing sequence (#245 suspects: text-wrap pretty and balance).
  const CSS: Record<string, string> = {
    'control': '',
    'no text-wrap': '* { text-wrap: wrap !important; }',
    'no pretty': '.star-page-outline__link, .docs-page__lead { text-wrap: wrap !important; }',
    'no balance': '.docs-page__header h1 { text-wrap: wrap !important; }',
    'no overflow-wrap': '.star-page-outline__link { overflow-wrap: normal !important; }',
    'no transitions': '*, *::before, *::after { transition: none !important; animation: none !important; }',
  };
  for (const [name, css] of Object.entries(CSS)) {
    test(`css ${name} @firefox-probe`, async ({ page }) => {
      test.setTimeout(60_000);
      if (css) {
        await page.addInitScript((text) => {
          const add = () => {
            const style = document.createElement('style');
            style.textContent = text;
            (document.head ?? document.documentElement).append(style);
          };
          if (document.documentElement) add();
          else document.addEventListener('DOMContentLoaded', add);
        }, css);
      }
      await run(page, STEPS, `css ${name}`);
    });
  }

  // Same sequence with CSS locators, with role locators on another nav, and mixed.
  const navCss = (p: Page) => p.locator('nav[aria-label="On this page"]');
  const ENGINE: Record<string, Step[]> = {
    'css only': [
      ['css visible', (p) => expect(navCss(p)).toBeVisible()],
      ['css links', (p) => navCss(p).locator('a').allTextContents()],
    ],
    'role visible, css links': [
      ['role visible', (p) => expect(outline(p)).toBeVisible()],
      ['css links', (p) => navCss(p).locator('a').allTextContents()],
    ],
    'css visible, role links': [
      ['css visible', (p) => expect(navCss(p)).toBeVisible()],
      ['role links', (p) => navCss(p).getByRole('link').allTextContents()],
    ],
    'role links on main': [
      ['role main', (p) => expect(p.getByRole('main')).toBeVisible()],
      ['role links main', (p) => p.getByRole('main').getByRole('link').allTextContents()],
    ],
    'role count': [
      ['role visible', (p) => expect(outline(p)).toBeVisible()],
      ['role link count', (p) => outline(p).getByRole('link').count()],
    ],
    'role links twice': [
      ['role links', (p) => outline(p).getByRole('link').allTextContents()],
      ['role links again', (p) => outline(p).getByRole('link').allTextContents()],
    ],
    'role visible twice': [
      ['role visible', (p) => expect(outline(p)).toBeVisible()],
      ['role visible again', (p) => expect(outline(p)).toBeVisible()],
    ],
  };
  for (const [name, steps] of Object.entries(ENGINE)) {
    test(`engine ${name} @firefox-probe`, async ({ page }) => {
      test.setTimeout(60_000);
      await run(page, [STEPS[0], STEPS[1], STEPS[2], ...steps, ...STEPS.slice(-2)], `engine ${name}`);
    });
  }

  // Without a viewport change: the default 1280x720 of the device.
  test('default viewport @firefox-probe', async ({ page }) => {
    test.setTimeout(60_000);
    await page.setViewportSize({ width: 1280, height: 720 });
    await run(page, STEPS, 'viewport-720');
  });
});
