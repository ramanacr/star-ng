import { expect, test } from '@playwright/test';
import { example, openPage } from './support';

// TEMPORARY diagnostic (tree table Tab in Firefox). Not to be merged.
test('probe: tree table Tab back to the last row', async ({ page }) => {
  await openPage(page, '/controls/tree-table', 'Tree table');
  const live = example(page, 'Large tree table with windowed rendering');
  const grid = live.getByRole('treegrid', { name: 'Stock by site' });
  const scroller = live.locator('.star-table__scroll');
  const row = (key: string) => grid.locator(`tbody tr[data-key="${key}"]`);
  await scroller.scrollIntoViewIfNeeded();
  await expect(row('b1')).toBeVisible();
  const state = (label: string) =>
    page.evaluate((label) => {
      const sc = document.querySelector(
        'docs-example .star-table__scroll[tabindex]',
      ) as HTMLElement | null;
      const last = document.querySelector('tr[data-key="o10-10-10-10"]');
      const r = (e: Element | null) =>
        e
          ? [
              Math.round(e.getBoundingClientRect().top),
              Math.round(e.getBoundingClientRect().bottom),
            ]
          : null;
      const a = document.activeElement as HTMLElement;
      return `${label}: y=${Math.round(scrollY)} sc=${r(sc)} st=${sc?.scrollTop} last=${r(last)} active=${a.tagName}.${a.className.slice(0, 30)}`;
    }, label);
  const log: string[] = [];
  await row('b1-1').focus();
  log.push(await state('focus b1-1'));
  await page.keyboard.press('End');
  await expect(row('o10-10-10-10')).toBeFocused();
  log.push(await state('End'));
  await scroller.hover();
  log.push(await state('hover'));
  await page.mouse.wheel(0, -60000);
  await page.waitForTimeout(1000);
  log.push(await state('wheel'));
  await page.keyboard.press('Shift+Tab');
  log.push(await state('shift+tab'));
  await page.keyboard.press('Tab');
  await page.waitForTimeout(1000);
  log.push(await state('tab'));
  console.log('PROBE', JSON.stringify(log));
});
