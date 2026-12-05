import { expect, test } from '@playwright/test';
import { openPage } from './support';

// TEMPORARY probe for #245 (Firefox content process crash). Removed before merge.
const variants: Record<string, string> = {
  baseline: '',
  'no-text-wrap': '*, *::before, *::after { text-wrap: wrap !important; }',
  'no-overflow-wrap': '*, *::before, *::after { overflow-wrap: normal !important; }',
  'no-motion':
    '*, *::before, *::after { transition: none !important; animation: none !important; }',
  'no-thumb': '.star-page-outline__thumb, .star-page-outline__track { display: none !important; }',
};

test.describe('ffprobe', () => {
  test.use({ viewport: { width: 1280, height: 800 } });
  for (const [name, css] of Object.entries(variants)) {
    for (const how of ['role', 'dom', 'css-only']) {
      test(`ffprobe ${name} ${how}`, async ({ page }) => {
        if (css)
          await page.addInitScript((text) => {
            document.addEventListener('DOMContentLoaded', () => {
              const style = document.createElement('style');
              style.textContent = text;
              document.head.append(style);
            });
          }, css);
        await openPage(page, '/controls/button', 'Button');
        const nav = page.getByRole('navigation', { name: 'On this page' });
        await expect(nav).toBeVisible();
        for (let i = 0; i < 5; i++) {
          if (how === 'role') await nav.getByRole('link').allTextContents();
          else if (how === 'dom')
            await page.evaluate(() =>
              [...document.querySelectorAll('.star-page-outline a')].map((a) => a.textContent),
            );
          else await page.locator('.star-page-outline a').allTextContents();
          await page.waitForTimeout(200);
        }
      });
    }
  }
});
