import { expect, test } from '@playwright/test';
import { DOCS_PAGES } from './support';

/**
 * Reflow (WCAG 2.2, 1.4.10): at 320 CSS pixels wide, the width of a 1280px window zoomed to
 * 400 %, no docs page scrolls sideways. Content that needs two dimensions (a table, a chart, a
 * spreadsheet ...) may scroll inside its own box, which the success criterion allows; the page
 * itself may not. Every page of the docs navigation is checked.
 */
test.describe('reflow at 320 CSS pixels (400 % zoom)', () => {
  test.use({ viewport: { width: 320, height: 640 } });

  for (const path of DOCS_PAGES) {
    test(`${path}`, async ({ page }) => {
      await page.goto(`/${path}`);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await expect(page.locator('docs-root[ngh], #main [ngh]')).toHaveCount(0, { timeout: 15_000 });
      // Entry animations and lazy examples settle.
      await page.waitForTimeout(250);
      const overflow = await page.evaluate(() => {
        const root = document.documentElement;
        const excess = root.scrollWidth - root.clientWidth;
        if (excess <= 0) return null;
        // Name the widest elements that reach past the right edge (or the left edge in RTL),
        // so that a failure says where to look.
        const edge = root.clientWidth;
        const wide = [...document.body.querySelectorAll<HTMLElement>('*')]
          .map((el) => ({ el, rect: el.getBoundingClientRect() }))
          .filter(({ rect }) => rect.width > 0 && (rect.right > edge + 1 || rect.left < -1))
          // Content in a box that scrolls sideways on its own is allowed to be wider.
          .filter(({ el }) => {
            for (let up = el.parentElement; up && up !== document.body; up = up.parentElement) {
              const x = getComputedStyle(up).overflowX;
              if (x === 'auto' || x === 'scroll' || x === 'hidden' || x === 'clip') return false;
            }
            return true;
          })
          .sort((a, b) => b.rect.right - a.rect.right)
          .slice(0, 3)
          .map(
            ({ el, rect }) =>
              `${el.tagName.toLowerCase()}${el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/).join('.') : ''} (${Math.round(rect.left)}..${Math.round(rect.right)})`,
          );
        return { excess, wide };
      });
      expect(overflow).toBeNull();
    });
  }
});
