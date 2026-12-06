import { expect, Page, test } from '@playwright/test';
import { openPage } from './support';

// TEMPORARY probe for #245: which page feature crashes the Firefox content process.
const VARIANTS: Record<string, (page: Page) => Promise<void>> = {
  base: async () => undefined,
  noBackdrop: (page) =>
    css(page, '*,*::before,*::after,::backdrop{backdrop-filter:none!important}'),
  noContentVisibility: (page) => css(page, '*{content-visibility:visible!important}'),
  noMotion: (page) =>
    css(page, '*,*::before,*::after{animation:none!important;transition:none!important}'),
  noOutline: (page) => css(page, '.docs-outline,star-page-outline{display:none!important}'),
  noViewTransition: (page) =>
    page.addInitScript(() => {
      Object.defineProperty(Document.prototype, 'startViewTransition', { value: undefined });
    }),
  reducedMotion: (page) => page.emulateMedia({ reducedMotion: 'reduce' }),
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

test.describe('firefox probe', () => {
  test.use({ viewport: { width: 1280, height: 800 } });
  for (const [name, setup] of Object.entries(VARIANTS)) {
    test(`firefox probe ${name}`, async ({ page }) => {
      await setup(page);
      await openPage(page, '/controls/button', 'Button');
      const nav = page.getByRole('navigation', { name: 'On this page' });
      for (let i = 0; i < 40; i++) {
        await nav
          .getByRole('link')
          .allTextContents()
          .catch(() => []);
        await page.waitForTimeout(200);
      }
      expect(await page.evaluate(() => document.title)).toContain('Button');
    });
  }
});
