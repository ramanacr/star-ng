import { expect, test } from '@playwright/test';

// TEMPORARY probe for #245 (Firefox content process crash). Removed before merge.
const variants: Record<string, string> = {
  baseline: '',
  'no-text-wrap': '*, *::before, *::after { text-wrap: wrap !important; }',
  'no-outline': '.star-page-outline, docs-outline, .docs-outline { display: none !important; }',
  'no-motion':
    '*, *::before, *::after { transition: none !important; animation: none !important; }',
  'no-overflow-wrap': '*, *::before, *::after { overflow-wrap: normal !important; }',
};

for (const [name, css] of Object.entries(variants)) {
  for (const width of [1280, 1024]) {
    test(`ffprobe ${name} ${width}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      if (css)
        await page.addInitScript((text) => {
          document.addEventListener('DOMContentLoaded', () => {
            const style = document.createElement('style');
            style.textContent = text;
            document.head.append(style);
          });
        }, css);
      await page.goto('/controls/button');
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      for (let i = 0; i < 6; i++) {
        await page.mouse.wheel(0, 600);
        await page.waitForTimeout(300);
        expect(await page.evaluate(() => document.title.length)).toBeGreaterThan(0);
      }
    });
  }
}
