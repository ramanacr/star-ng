import { expect, test } from '@playwright/test';
import { example, openPage } from './support';

// TEMPORARY diagnostic (virtual table end row in Firefox/WebKit). Not to be merged.
test('probe: last row of the stacked virtual table', async ({ page }) => {
  await page.setViewportSize({ width: 400, height: 800 });
  await page.addInitScript(() => {
    const w = window as any;
    w.plog = [];
    const wrap = (obj: any, name: string) => {
      const orig = obj[name];
      obj[name] = function (this: any, ...args: any[]) {
        const before = scrollY;
        const out = orig.apply(this, args);
        if (scrollY !== before || name !== 'focus')
          w.plog.push(
            `${name} ${this?.tagName ?? 'win'}.${this?.className ?? ''} ${JSON.stringify(args)} y ${before}->${scrollY} ${(new Error().stack ?? '').split('\n').slice(1, 5).join(' | ')}`,
          );
        return out;
      };
    };
    wrap(Element.prototype, 'scrollIntoView');
    wrap(HTMLElement.prototype, 'focus');
    wrap(window, 'scrollTo');
    wrap(window, 'scrollBy');
    wrap(Element.prototype, 'scrollTo');
  });
  await openPage(page, '/controls/table-layout', 'Table layout');
  await expect(page.locator('[ngh]')).toHaveCount(0, { timeout: 15_000 });
  const live = example(page, 'Virtual scroll in the stacked layout');
  const table = live.getByRole('table', { name: 'Tickets stacked' });
  const scroll = live.locator('.star-table__scroll');
  await table.scrollIntoViewIfNeeded();
  const ys: number[] = [await page.evaluate(() => scrollY)];
  for (let i = 0; i < 10; i++) {
    await scroll.evaluate((el) => (el.scrollTop = el.scrollHeight));
    await page.waitForTimeout(400);
    ys.push(await page.evaluate(() => scrollY));
  }
  console.log('PROBEY', JSON.stringify(ys));
  console.log(
    'PROBELOG',
    JSON.stringify(await page.evaluate(() => (window as any).plog.slice(-15))),
  );
  const last = table.locator('tr[aria-rowindex="1001"]');
  await expect(last).toHaveCount(1);
  const info = await last.evaluate(async (row) => {
    const sc = row.closest('.star-table__scroll') as HTMLElement;
    const r = (e: Element) => {
      const b = e.getBoundingClientRect();
      return [Math.round(b.top), Math.round(b.bottom), Math.round(b.height)];
    };
    const ratio = (root: Element | null) =>
      new Promise((res) => {
        const io = new IntersectionObserver(
          (entries) => {
            io.disconnect();
            res(entries[0].intersectionRatio);
          },
          { root },
        );
        io.observe(row);
      });
    const chain: string[] = [];
    for (let e: Element | null = row; e && e !== sc; e = e.parentElement) {
      const cs = getComputedStyle(e);
      chain.push(
        `${e.tagName}.${e.className} d=${cs.display} p=${cs.position} t=${cs.transform} o=${cs.overflow} c=${cs.contain} r=${r(e)}`,
      );
    }
    return {
      win: [innerHeight, scrollY],
      scroll: r(sc),
      st: [sc.scrollTop, sc.scrollHeight, sc.clientHeight],
      row: r(row),
      cell: row.firstElementChild ? r(row.firstElementChild) : null,
      ioPage: await ratio(null),
      ioScroll: await ratio(sc),
      chain,
    };
  });
  console.log('PROBE', JSON.stringify(info));
});
