import { expect, Page, test } from '@playwright/test';
import { DOCS_PAGES } from './support';

/**
 * A scroll area (`overflow: auto` or `scroll` on an axis) whose content is a few pixels larger
 * than its box shows a scroll bar, or scrolls by a few pixels, for nothing (#207). The usual
 * causes: a decoration that leaves its box (a line under a tab, a KeyTip, a resize handle with a
 * negative inset) or a rule that sets one scroll axis and leaves the other one `visible`, which
 * the browser computes as `auto`. `tools/overflow.test.mjs` checks the CSS for both causes; this
 * spec checks the result on every docs page.
 *
 * `phantoms` lists each scroll area that overflows by more than 0 and at most `PHANTOM` pixels
 * on an axis that it can scroll. A real overflow (a long list, a wide table) is larger.
 * `TEXT_AREAS` are left out: their content is text in lines that do not wrap (code, a text
 * field), whose width comes from the font, so a line that ends a pixel past the edge is content.
 */
const PHANTOM = 3;
const TEXT_AREAS = 'pre, textarea';

async function phantoms(page: Page): Promise<string[]> {
  return page.evaluate(
    ([limit, skipped]) => {
      const name = (element: Element): string => {
        const classes =
          typeof element.className === 'string'
            ? element.className
                .trim()
                .split(/\s+/)
                .filter((item) => item && !item.startsWith('ng-'))
                .slice(0, 2)
                .join('.')
            : '';
        return element.tagName.toLowerCase() + (classes ? `.${classes}` : '');
      };
      const scrolls = (value: string) => value === 'auto' || value === 'scroll';
      const found: string[] = [];
      for (const element of Array.from(document.querySelectorAll<HTMLElement>('body *'))) {
        const style = getComputedStyle(element);
        if (!scrolls(style.overflowX) && !scrolls(style.overflowY)) continue;
        if (element.matches(skipped)) continue;
        if (!element.clientWidth || !element.clientHeight) continue;
        const across = element.scrollWidth - element.clientWidth;
        const down = element.scrollHeight - element.clientHeight;
        if (scrolls(style.overflowX) && across > 0 && across <= limit) {
          found.push(`${name(element)}: ${across}px sideways`);
        }
        if (scrolls(style.overflowY) && down > 0 && down <= limit) {
          found.push(`${name(element)}: ${down}px down`);
        }
      }
      return found;
    },
    [PHANTOM, TEXT_AREAS] as const,
  );
}

for (const dir of ['ltr', 'rtl'] as const) {
  test.describe(`no scroll area overflows by a few pixels (${dir})`, () => {
    test.beforeEach(async ({ page }) => {
      // The docs application reads this key when it starts.
      await page.addInitScript((value) => localStorage.setItem('star-direction', value), dir);
    });

    for (const path of DOCS_PAGES) {
      test(`${path}`, async ({ page }) => {
        await page.goto(`/${path}`);
        await expect(page.locator('html')).toHaveAttribute('dir', dir);
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
        await page.waitForLoadState('networkidle');
        // Entry animations and lazy examples settle.
        await page.waitForTimeout(250);
        expect(await phantoms(page)).toEqual([]);
      });
    }
  });
}
