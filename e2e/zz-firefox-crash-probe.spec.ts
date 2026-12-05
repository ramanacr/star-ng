import { expect, test } from '@playwright/test';
import { openPage } from './support';

// TEMPORARY probe for #245 (Firefox content process crash). Removed before merge.
// Each test calls one browser API on the outline links and every ancestor of them.
const probes: Record<string, string> = {
  style: 'getComputedStyle(el).display + getComputedStyle(el).visibility',
  before: "getComputedStyle(el, '::before').content",
  after: "getComputedStyle(el, '::after').content",
  check: 'el.checkVisibility()',
  checkAll:
    'el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true, contentVisibilityAuto: true })',
  rects: 'el.getClientRects().length',
  slot: 'el.assignedSlot',
};

test.describe('ffprobe', () => {
  test.use({ viewport: { width: 1280, height: 800 } });
  for (const [name, expr] of Object.entries(probes)) {
    for (const scope of ['links', 'ancestors', 'all']) {
      test(`ffprobe ${name} ${scope}`, async ({ page }) => {
        await openPage(page, '/controls/button', 'Button');
        await expect(page.getByRole('navigation', { name: 'On this page' })).toBeVisible();
        const n = await page.evaluate(
          ([code, where]) => {
            const fn = new Function('el', `return ${code};`) as (el: Element) => unknown;
            const links = [...document.querySelectorAll('.star-page-outline a')];
            let list: Element[] = links;
            if (where === 'ancestors') {
              const set = new Set<Element>();
              for (const link of links)
                for (let up = link.parentElement; up; up = up.parentElement) set.add(up);
              list = [...set];
            } else if (where === 'all') list = [...document.querySelectorAll('*')];
            for (const el of list) fn(el);
            return list.length;
          },
          [expr, scope] as const,
        );
        expect(n).toBeGreaterThan(0);
      });
    }
  }
});
