import { expect, test } from '@playwright/test';
import { openFromNav, openPage } from './support';

// TEMPORARY probe for the stalled clicks in WebKit (#35). Removed before merge.
const cases: [string, string, string][] = [
  ['/controls/card', 'Stepper', 'Divider'],
  ['/controls/data-view', 'Organization chart', 'Spreadsheet'],
  ['/controls/divider', 'Tile layout', 'Kanban board'],
  ['/controls/divider', 'Toolbar', 'Action strip'],
];

for (const [start, page1, next] of cases) {
  test(`stallprobe ${page1}`, async ({ page }) => {
    await openPage(page, start, /.+/);
    await openFromNav(page, page1);
    await expect(page.getByRole('heading', { level: 1, name: page1 })).toBeVisible();
    await page.waitForTimeout(500);
    const nav = page.locator('#docs-nav');
    await nav.getByRole('searchbox', { name: 'Search pages' }).fill(next);
    const link = nav.getByRole('link', { name: next, exact: true });
    await expect(link).toBeVisible();
    const report = await link.evaluate(
      (el) =>
        new Promise<string>((resolve) => {
          const rects: string[] = [];
          const scrolls: string[] = [];
          let frames = 0;
          const navEl = document.querySelector('#docs-nav .star-app-sidebar__body, #docs-nav');
          const start = performance.now();
          const tick = () => {
            frames++;
            const r = el.getBoundingClientRect();
            rects.push(`${Math.round(r.x)},${Math.round(r.y)},${Math.round(r.width)}`);
            scrolls.push(`${Math.round(window.scrollY)}/${Math.round(navEl?.scrollTop ?? -1)}`);
            if (performance.now() - start < 2000) requestAnimationFrame(tick);
            else
              resolve(
                JSON.stringify({
                  frames,
                  rects: [...new Set(rects)].slice(0, 8),
                  scrolls: [...new Set(scrolls)].slice(0, 8),
                  anims: document
                    .getAnimations()
                    .slice(0, 8)
                    .map(
                      (a) =>
                        `${(a as CSSAnimation).animationName ?? (a as CSSTransition).transitionProperty ?? a.constructor.name} on ${(a.effect as KeyframeEffect)?.target?.className ?? '?'}`,
                    ),
                }),
              );
          };
          requestAnimationFrame(tick);
        }),
    );
    console.log(`STALLPROBE ${page1}: ${report}`);
    await link.click({ timeout: 10_000 });
  });
}
