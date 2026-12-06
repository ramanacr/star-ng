import AxeBuilder from '@axe-core/playwright';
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

const STEPS: Record<string, (page: Page) => Promise<void>> = {
  s1Visible: async (page) => {
    await expect(nav(page)).toBeVisible();
    await idle(page);
  },
  s2GetByText: async (page) => {
    await expect(nav(page).getByText('On this page', { exact: true })).toBeVisible();
    await idle(page);
  },
  s3Headings: async (page) => {
    await headings(page);
    await idle(page);
  },
  s4LinkTextsOnce: async (page) => {
    await linkTexts(page);
    await idle(page);
  },
  s5Poll: async (page) => {
    const h = await headings(page);
    await expect.poll(() => linkTexts(page)).toEqual(h);
    await idle(page);
  },
  s6Full: async (page) => {
    await expect(nav(page)).toBeVisible();
    await expect(nav(page).getByText('On this page', { exact: true })).toBeVisible();
    const h = await headings(page);
    await expect.poll(() => linkTexts(page)).toEqual(h);
    await idle(page);
  },
  s7Axe: async (page) => {
    await new AxeBuilder({ page }).analyze();
    await idle(page);
  },
  s8AxeInclude: async (page) => {
    await new AxeBuilder({ page }).include('docs-example').analyze();
    await idle(page);
  },
};

test.describe('firefox probe', () => {
  test.use({ viewport: { width: 1280, height: 800 } });
  for (const [name, step] of Object.entries(STEPS)) {
    test(`firefox probe ${name}`, async ({ page }) => {
      await openPage(page, '/controls/button', 'Button');
      await step(page);
      expect(await page.evaluate(() => document.title)).toContain('Button');
    });
  }
});
