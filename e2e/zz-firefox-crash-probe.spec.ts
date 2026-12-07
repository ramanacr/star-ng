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

  // Without a viewport change: the default 1280x720 of the device.
  test('default viewport @firefox-probe', async ({ page }) => {
    test.setTimeout(60_000);
    await page.setViewportSize({ width: 1280, height: 720 });
    await run(page, STEPS, 'viewport-720');
  });
});
