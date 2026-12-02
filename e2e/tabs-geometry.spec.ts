import { expect, Locator, Page, test } from '@playwright/test';
import { example, openPage } from './support';

/**
 * The tab list of `star-tabs` and `star-tab-nav`: it scrolls along the row only. The line of the
 * selected tab used to end 1px under the box of the list, which made the list 1px taller than its
 * box, so the list drew a vertical scroll bar when nothing needed to scroll. These tests measure
 * the lists of the Tabs page: no vertical overflow in any variant, and also in right-to-left,
 * in forced colors and in unstyled mode; `scrollable` and `alignment="stretch"` of `star-tab-nav`;
 * and focus rings that the list does not clip.
 */

const PAGE = '/controls/tabs';
const HEADING = 'Tabs';

/** Rounds to 1/100 px: Firefox reports sub-pixel sizes such as 32.000244 for a 32px box. */
const px = (value: number) => Math.round(value * 100) / 100;
/** The size of a sub-pixel difference that is not a real overflow. */
const TOLERANCE = 0.5;

/** The lists of the page, with the heading of their example. */
const lists = (page: Page): Locator => page.locator('.docs-example__live .star-tabs__list');

interface ListMeasure {
  example: string;
  host: string;
  vertical: boolean;
  clientHeight: number;
  scrollHeight: number;
  clientWidth: number;
  scrollWidth: number;
  /** Space that a vertical scroll bar takes: the width of the box minus its content and borders. */
  verticalBar: number;
  overflowY: string;
}

/** Measures every tab list of the page. */
async function measureLists(page: Page): Promise<ListMeasure[]> {
  return page.evaluate(() => {
    return [...document.querySelectorAll<HTMLElement>('.docs-example__live .star-tabs__list')].map(
      (list) => {
        const host = list.closest<HTMLElement>('.star-tabs')!;
        const style = getComputedStyle(list);
        const borders = parseFloat(style.borderLeftWidth) + parseFloat(style.borderRightWidth);
        return {
          example: list.closest('docs-example')!.querySelector('h2')!.textContent!.trim(),
          host: [...host.classList].filter((c) => c.startsWith('star-tabs--')).join(' ') || 'line',
          vertical: host.classList.contains('star-tabs--vertical'),
          clientHeight: list.clientHeight,
          scrollHeight: list.scrollHeight,
          clientWidth: list.clientWidth,
          scrollWidth: list.scrollWidth,
          verticalBar: list.offsetWidth - list.clientWidth - borders,
          overflowY: style.overflowY,
        };
      },
    );
  });
}

/** The list does not overflow across its cross axis, and no vertical scroll bar takes room. */
function expectNoCrossOverflow(rows: ListMeasure[]): void {
  expect(rows.length).toBeGreaterThanOrEqual(10);
  for (const row of rows) {
    const name = `${row.example} (${row.host})`;
    if (row.vertical) {
      // A vertical list scrolls down only; nothing overflows across.
      expect(row.scrollWidth - row.clientWidth, `${name}: scrollWidth`).toBeLessThan(TOLERANCE);
      expect(row.overflowY, name).toBe('auto');
    } else {
      expect(
        px(row.scrollHeight - row.clientHeight),
        `${name}: scrollHeight ${row.scrollHeight}, clientHeight ${row.clientHeight}`,
      ).toBeLessThan(TOLERANCE);
      expect(row.overflowY, `${name}: overflow-y`).toBe('hidden');
      expect(px(row.verticalBar), `${name}: vertical scroll bar`).toBeLessThan(TOLERANCE);
    }
  }
}

test.describe('tab list geometry', () => {
  test('no list overflows vertically, in every variant @cross-browser', async ({ page }) => {
    await openPage(page, PAGE, HEADING);
    const rows = await measureLists(page);
    // Line, pill, scrollable, vertical, stretch, closable, reorderable and the nav lists.
    expect(new Set(rows.map((row) => row.host))).toEqual(
      new Set([
        'line',
        'star-tabs--pill',
        'star-tabs--scrollable',
        'star-tabs--vertical',
        'star-tabs--align-stretch',
        'star-tabs--pill star-tabs--align-center',
        'star-tabs--pill star-tabs--align-stretch',
      ]),
    );
    expectNoCrossOverflow(rows);
    // The star-tab-nav lists are in the measured set.
    expect(rows.map((row) => row.example)).toContain('Router link tabs');
    expect(rows.map((row) => row.example)).toContain('Router link tabs, scrollable and stretched');
  });

  test('a horizontal list cannot be scrolled vertically @cross-browser', async ({ page }) => {
    await openPage(page, PAGE, HEADING);
    const moved = await page.evaluate(() =>
      [
        ...document.querySelectorAll<HTMLElement>(
          '.docs-example__live .star-tabs:not(.star-tabs--vertical) .star-tabs__list',
        ),
      ].map((list) => {
        list.scrollTop = 10;
        return list.scrollTop;
      }),
    );
    expect(moved.length).toBeGreaterThanOrEqual(9);
    expect(moved.every((top) => top === 0)).toBe(true);
  });

  test('the selected line is inside the list box in the line variant @cross-browser', async ({
    page,
  }) => {
    await openPage(page, PAGE, HEADING);
    const boxes = await page.evaluate(() =>
      [
        ...document.querySelectorAll<HTMLElement>(
          '.docs-example__live .star-tabs:not(.star-tabs--pill):not(.star-tabs--vertical) .star-tabs__tab--active',
        ),
      ].map((tab) => {
        const list = tab.closest<HTMLElement>('.star-tabs__list')!;
        const outer = list.getBoundingClientRect();
        const style = getComputedStyle(list);
        const line = getComputedStyle(tab, '::after');
        const tabBox = tab.getBoundingClientRect();
        return {
          // The bottom of the line: the bottom of the tab minus its `bottom` offset.
          lineBottom: tabBox.bottom - parseFloat(line.bottom),
          lineHeight: parseFloat(line.height),
          padding: outer.bottom - parseFloat(style.borderBottomWidth),
        };
      }),
    );
    expect(boxes.length).toBeGreaterThanOrEqual(5);
    for (const box of boxes) {
      expect(box.lineHeight).toBe(2);
      expect(px(box.lineBottom - box.padding)).toBeLessThanOrEqual(TOLERANCE);
    }
  });

  test('right-to-left: no list overflows vertically @cross-browser', async ({ page }) => {
    await openPage(page, PAGE, HEADING);
    await page.evaluate(() => document.documentElement.setAttribute('dir', 'rtl'));
    expectNoCrossOverflow(await measureLists(page));
  });

  test('forced colors: no list overflows vertically', async ({ page }) => {
    await page.emulateMedia({ forcedColors: 'active' });
    await openPage(page, PAGE, HEADING);
    expectNoCrossOverflow(await measureLists(page));
  });

  test('unstyled mode: no list overflows vertically @cross-browser', async ({ page }) => {
    await openPage(page, PAGE, HEADING);
    // What `unstyled` sets: the attribute on the control and on each of its parts.
    await page.evaluate(() => {
      for (const host of document.querySelectorAll('.docs-example__live .star-tabs')) {
        host.setAttribute('data-star-unstyled', '');
        for (const part of host.querySelectorAll('[data-star-part]')) {
          part.setAttribute('data-star-unstyled', '');
        }
      }
    });
    expectNoCrossOverflow(await measureLists(page));
  });
});

/** The ring of the focused element, as a box, and the part of the list that does not clip it. */
async function focusRing(target: Locator) {
  await target.focus();
  return target.evaluate((element) => {
    const style = getComputedStyle(element);
    const list = element.closest<HTMLElement>('.star-tabs__list')!;
    const box = element.getBoundingClientRect();
    const clip = list.getBoundingClientRect();
    const clipStyle = getComputedStyle(list);
    // `auto` rings (the default of a button) are about 3px wide.
    const width = style.outlineStyle === 'auto' ? 3 : parseFloat(style.outlineWidth);
    const grow = style.outlineStyle === 'none' ? 0 : parseFloat(style.outlineOffset) + width;
    return {
      visible: style.outlineStyle !== 'none' && width > 0,
      focused: element.ownerDocument.activeElement === element,
      // How far the ring reaches beyond the padding box of the list (a positive number is clipped).
      top: clip.top + parseFloat(clipStyle.borderTopWidth) - (box.top - grow),
      bottom: box.bottom + grow - (clip.bottom - parseFloat(clipStyle.borderBottomWidth)),
      start: clip.left + parseFloat(clipStyle.borderLeftWidth) - (box.left - grow),
      end: box.right + grow - (clip.right - parseFloat(clipStyle.borderRightWidth)),
    };
  });
}

test.describe('focus rings', () => {
  const cases: { example: string; tab: string; role?: 'tab' | 'link' }[] = [
    { example: 'Basic tabs', tab: 'Details' },
    { example: 'Pill tabs with manual activation', tab: 'Daily' },
    { example: 'Scrollable tabs', tab: 'January' },
    { example: 'Vertical tabs', tab: 'Profile' },
    { example: 'Router link tabs', tab: 'Summary' },
    { example: 'Router link tabs, scrollable and stretched', tab: 'Open', role: 'link' },
    { example: 'Router link tabs, scrollable and stretched', tab: 'Week', role: 'link' },
    { example: 'Router link tabs, scrollable and stretched', tab: 'January', role: 'link' },
  ];
  for (const entry of cases) {
    test(`the list does not clip the ring of ${entry.tab} (${entry.example}) @cross-browser`, async ({
      page,
    }) => {
      await openPage(page, PAGE, HEADING);
      const tab = example(page, entry.example).getByRole(entry.role ?? 'tab', {
        name: entry.tab,
        exact: true,
      });
      const ring = await focusRing(tab.first());
      expect(ring.focused).toBe(true);
      expect(ring.visible).toBe(true);
      expect(px(ring.top)).toBeLessThanOrEqual(TOLERANCE);
      expect(px(ring.bottom)).toBeLessThanOrEqual(TOLERANCE);
      expect(px(ring.start)).toBeLessThanOrEqual(TOLERANCE);
      expect(px(ring.end)).toBeLessThanOrEqual(TOLERANCE);
    });
  }

  test('the close button of a closable tab keeps its ring inside the list @cross-browser', async ({
    page,
  }) => {
    await openPage(page, PAGE, HEADING);
    const ring = await focusRing(
      example(page, 'Closable tabs').locator('.star-tabs__close').first(),
    );
    expect(ring.focused).toBe(true);
    expect(px(ring.top)).toBeLessThanOrEqual(TOLERANCE);
    expect(px(ring.bottom)).toBeLessThanOrEqual(TOLERANCE);
  });

  test('right-to-left: the ring of a link stays inside the list', async ({ page }) => {
    await openPage(page, PAGE, HEADING);
    await page.evaluate(() => document.documentElement.setAttribute('dir', 'rtl'));
    const link = example(page, 'Router link tabs, scrollable and stretched')
      .getByRole('link', { name: 'Open', exact: true })
      .first();
    const ring = await focusRing(link);
    expect(ring.visible).toBe(true);
    for (const side of [ring.top, ring.bottom, ring.start, ring.end]) {
      expect(px(side)).toBeLessThanOrEqual(TOLERANCE);
    }
  });
});

const NAV_LAYOUT = 'Router link tabs, scrollable and stretched';

test.describe('star-tab-nav alignment stretch', () => {
  /** The links of the list fill its content box in equal parts. */
  async function expectFilled(list: Locator): Promise<void> {
    const rows = await list.evaluate((element) => {
      const style = getComputedStyle(element);
      const box = element.getBoundingClientRect();
      const links = [...element.children].filter((child) => child.matches('.star-tabs__tab'));
      const rects = links.map((link) => link.getBoundingClientRect());
      return {
        flex: links.map((link) => getComputedStyle(link).flex),
        justify: links.map((link) => getComputedStyle(link).justifyContent),
        widths: rects.map((rect) => rect.width),
        gap: parseFloat(style.columnGap) || 0,
        start:
          rects[0].left -
          (box.left + parseFloat(style.borderLeftWidth)) -
          parseFloat(style.paddingLeft),
        end:
          box.right -
          parseFloat(style.borderRightWidth) -
          parseFloat(style.paddingRight) -
          rects[rects.length - 1].right,
      };
    });
    expect(rows.widths.length).toBe(3);
    // `flex: 1 1 0`, not `0 0 auto`.
    expect(rows.flex.every((flex) => /^1 1 0(px|%)?$/.test(flex))).toBe(true);
    expect(rows.justify.every((value) => value === 'center')).toBe(true);
    // The first link starts and the last link ends at the content box of the list.
    expect(Math.abs(px(rows.start))).toBeLessThan(1);
    expect(Math.abs(px(rows.end))).toBeLessThan(1);
    // Equal parts (the labels are short).
    expect(px(Math.max(...rows.widths) - Math.min(...rows.widths))).toBeLessThan(1);
  }

  test('the links of the line variant share the row @cross-browser', async ({ page }) => {
    await openPage(page, PAGE, HEADING);
    await expectFilled(
      example(page, NAV_LAYOUT).locator('star-tab-nav').first().locator('.star-tabs__list'),
    );
  });

  test('the links of the pill variant share the row @cross-browser', async ({ page }) => {
    await openPage(page, PAGE, HEADING);
    await expectFilled(
      example(page, NAV_LAYOUT).locator('star-tab-nav').nth(1).locator('.star-tabs__list'),
    );
  });

  test('matches star-tabs: the same flex value and a full row', async ({ page }) => {
    await openPage(page, PAGE, HEADING);
    const tabsFlex = await example(page, 'Alignment')
      .locator('star-tabs.star-tabs--align-stretch .star-tabs__tab')
      .first()
      .evaluate((tab) => getComputedStyle(tab).flex);
    const navFlex = await example(page, NAV_LAYOUT)
      .locator('star-tab-nav a')
      .first()
      .evaluate((link) => getComputedStyle(link).flex);
    expect(navFlex).toBe(tabsFlex);
  });

  test('right-to-left: the links still fill the row', async ({ page }) => {
    await openPage(page, PAGE, HEADING);
    await page.evaluate(() => document.documentElement.setAttribute('dir', 'rtl'));
    const widths = await example(page, NAV_LAYOUT)
      .locator('star-tab-nav')
      .first()
      .locator('.star-tabs__list')
      .evaluate((list) => {
        const links = [...list.querySelectorAll<HTMLElement>('.star-tabs__tab')];
        const box = list.getBoundingClientRect();
        return {
          right: box.right - links[0].getBoundingClientRect().right,
          sum: links.reduce((total, link) => total + link.getBoundingClientRect().width, 0),
          list: list.clientWidth,
          gaps: (links.length - 1) * (parseFloat(getComputedStyle(list).columnGap) || 0),
        };
      });
    // The first link is on the right; the row is full.
    expect(Math.abs(px(widths.right))).toBeLessThan(1);
    expect(Math.abs(px(widths.sum + widths.gaps - widths.list))).toBeLessThan(1);
  });
});

test.describe('star-tab-nav scrollable', () => {
  const live = (page: Page) =>
    example(page, NAV_LAYOUT).locator('star-tab-nav.star-tabs--scrollable');

  test('hides the scroll bar and scrolls along the row @cross-browser', async ({ page }) => {
    await openPage(page, PAGE, HEADING);
    const nav = live(page);
    const list = nav.locator('.star-tabs__list');
    const state = await list.evaluate((element) => {
      const style = getComputedStyle(element);
      // The line nav of the same example, which is not scrollable, for comparison.
      const plainNav = element
        .closest('.docs-example__live')!
        .querySelector<HTMLElement>(
          'star-tab-nav:not(.star-tabs--scrollable):not(.star-tabs--pill)',
        )!;
      const plain = plainNav.querySelector<HTMLElement>('.star-tabs__list')!;
      element.scrollLeft = 40;
      return {
        scrollbarWidth: style.scrollbarWidth,
        plainScrollbarWidth: getComputedStyle(plain).scrollbarWidth,
        plainLabel: plainNav.getAttribute('aria-label') ?? plainNav.getAttribute('arialabel'),
        // What this browser reports for any element that asks for a thin scroll bar: the test
        // browser can override scroll bars for the whole page (headless Firefox reads `none`).
        probeScrollbarWidth: (() => {
          const probe = document.createElement('div');
          probe.style.cssText = 'overflow: auto; scrollbar-width: thin';
          document.body.append(probe);
          const value = getComputedStyle(probe).scrollbarWidth;
          probe.remove();
          return value;
        })(),
        overflowX: style.overflowX,
        overflowing: element.scrollWidth > element.clientWidth,
        scrolled: Math.abs(element.scrollLeft),
        // No bar takes room under the row, and none beside it.
        horizontalBar:
          element.offsetHeight - element.clientHeight - parseFloat(style.borderBottomWidth),
        verticalBar: element.offsetWidth - element.clientWidth,
      };
    });
    expect(state.scrollbarWidth).toBe('none');
    // The other lists keep the thin bar of the list styles: the same as an element that asks for
    // one, so only `scrollable` takes the bar away.
    expect(state.plainScrollbarWidth, `scrollbar-width of the ${state.plainLabel} nav`).toBe(
      state.probeScrollbarWidth,
    );
    expect(state.overflowX).toBe('auto');
    expect(state.overflowing).toBe(true);
    expect(state.scrolled).toBeGreaterThan(0);
    expect(px(state.horizontalBar)).toBeLessThan(TOLERANCE);
    expect(px(state.verticalBar)).toBeLessThan(TOLERANCE);
  });

  test('scroll buttons show at an end that hides links, and a click scrolls', async ({ page }) => {
    await openPage(page, PAGE, HEADING);
    const nav = live(page);
    const list = nav.locator('.star-tabs__list');
    const start = nav.locator('.star-tabs__scroll--start');
    const end = nav.locator('.star-tabs__scroll--end');
    await expect(start).toBeHidden();
    await expect(end).toBeVisible();
    await expect(end).toHaveAttribute('aria-hidden', 'true');
    await expect(end).toHaveAttribute('tabindex', '-1');

    await end.click();
    await expect(start).toBeVisible();
    // The page is 80% of the visible width (smooth scroll: wait until it has gone far enough).
    await expect.poll(() => list.evaluate((element) => element.scrollLeft)).toBeGreaterThan(250);
    const before = await list.evaluate((element) => element.scrollLeft);
    await start.click();
    // The start button takes room from the list, so one page back may stop a few pixels short.
    await expect
      .poll(() => list.evaluate((element) => element.scrollLeft))
      .toBeLessThan(before - 200);
    // Smooth scrolling ends at its own pace: click again while the button is still there.
    await expect(async () => {
      if (await start.isVisible()) await start.click({ timeout: 1000 });
      await expect(start).toBeHidden({ timeout: 1000 });
    }).toPass({ timeout: 10_000 });
    await expect(start).toBeHidden();
    await expect.poll(() => list.evaluate((element) => element.scrollLeft)).toBeLessThan(1);
  });

  test('the focus scrolls a link into view and the active link is revealed', async ({ page }) => {
    await openPage(page, PAGE, HEADING);
    const nav = live(page);
    const december = nav.getByRole('link', { name: 'December', exact: true });
    await december.focus();
    await page.keyboard.press('Enter');
    await expect(december).toHaveAttribute('aria-current', 'page');
    const inside = await december.evaluate((link) => {
      const outer = link.closest('.star-tabs__list')!.getBoundingClientRect();
      const inner = link.getBoundingClientRect();
      return inner.left >= outer.left - 1 && inner.right <= outer.right + 1;
    });
    expect(inside).toBe(true);
    await expect(nav.locator('.star-tabs__scroll--end')).toBeHidden();
    await expect(nav.locator('.star-tabs__scroll--start')).toBeVisible();
    // A link that is far from the active one, reached with the keyboard, scrolls back.
    await nav.getByRole('link', { name: 'January', exact: true }).focus();
    await expect(nav.getByRole('link', { name: 'January', exact: true })).toBeInViewport();
  });

  test('right-to-left: scrolls along the row, the first link is on the right', async ({ page }) => {
    await openPage(page, PAGE, HEADING);
    await page.evaluate(() => document.documentElement.setAttribute('dir', 'rtl'));
    const nav = live(page);
    const list = nav.locator('.star-tabs__list');
    const january = nav.getByRole('link', { name: 'January', exact: true });
    const box = (await list.boundingBox())!;
    const first = (await january.boundingBox())!;
    expect(first.x + first.width).toBeGreaterThan(box.x + box.width - 40);
    await nav.locator('.star-tabs__scroll--end').click();
    await expect
      .poll(() => list.evaluate((element) => Math.abs(element.scrollLeft)))
      .toBeGreaterThan(0);
    await expect(nav.locator('.star-tabs__scroll--start')).toBeVisible();
  });
});

test.describe('alignment of an overflowing list', () => {
  interface Reach {
    combo: string;
    overflowing: boolean;
    /** How far the first tab starts before the list at the start of the scroll range. */
    startCut: number;
    /** How far the last tab ends after the list at the end of the scroll range. */
    endCut: number;
  }

  /**
   * Every `variant` × `alignment` × `scrollable` combination on the first `star-tabs` and the
   * first `star-tab-nav` of the page: the host classes are set by hand and the host is made too
   * narrow for its tabs, so the list overflows. At both ends of the scroll range the first and
   * the last tab must be inside the list.
   */
  async function measureReach(page: Page, vertical: boolean): Promise<Reach[]> {
    return page.evaluate((vertical) => {
      const live = '.docs-example__live';
      const hosts = vertical
        ? [document.querySelector<HTMLElement>(`${live} star-tabs.star-tabs--vertical`)!]
        : [
            document.querySelector<HTMLElement>(
              `${live} star-tabs:not(.star-tabs--vertical):not(.star-tabs--pill)`,
            )!,
            document.querySelector<HTMLElement>(`${live} star-tab-nav:not(.star-tabs--pill)`)!,
          ];
      const rows: Reach[] = [];
      for (const host of hosts) {
        const list = host.querySelector<HTMLElement>('.star-tabs__list')!;
        const tabs = [...list.querySelectorAll<HTMLElement>('.star-tabs__tab')];
        const keep = host.className;
        const variants = vertical ? ['line'] : ['line', 'pill'];
        const alignments = vertical ? ['center', 'end'] : ['start', 'center', 'end'];
        for (const variant of variants) {
          for (const alignment of alignments) {
            for (const scrollable of [false, true]) {
              host.className = keep.replace(/\bstar-tabs--(pill|scrollable|align-\w+)\b/g, '');
              host.classList.toggle('star-tabs--pill', variant === 'pill');
              host.classList.toggle('star-tabs--scrollable', scrollable);
              if (alignment !== 'start') host.classList.add(`star-tabs--align-${alignment}`);
              if (vertical) list.style.maxHeight = '4rem';
              else host.style.width = '9rem';
              const first = tabs[0];
              const last = tabs[tabs.length - 1];
              const box = list.getBoundingClientRect();
              const rtl = !vertical && getComputedStyle(list).direction === 'rtl';
              // The start of the scroll range is 0, in right-to-left too (the end is negative).
              const scroll = vertical ? 'scrollTop' : 'scrollLeft';
              const toEnd = rtl ? -1e6 : 1e6;
              // How far a tab sticks out of the list at the start or at the end side.
              const beforeStart = (tab: HTMLElement) => {
                const rect = tab.getBoundingClientRect();
                if (vertical) return box.top - rect.top;
                return rtl ? rect.right - box.right : box.left - rect.left;
              };
              const afterEnd = (tab: HTMLElement) => {
                const rect = tab.getBoundingClientRect();
                if (vertical) return rect.bottom - box.bottom;
                return rtl ? box.left - rect.left : rect.right - box.right;
              };
              list[scroll] = 0;
              const startCut = beforeStart(first);
              list[scroll] = toEnd;
              const endCut = afterEnd(last);
              list[scroll] = 0;
              rows.push({
                combo: `${host.localName} ${variant} ${alignment}${scrollable ? ' scrollable' : ''}${vertical ? ' vertical' : ''}`,
                overflowing: vertical
                  ? list.scrollHeight > list.clientHeight
                  : list.scrollWidth > list.clientWidth,
                startCut,
                endCut,
              });
            }
          }
        }
        host.className = keep;
        host.style.width = '';
        list.style.maxHeight = '';
      }
      return rows;
    }, vertical);
  }

  function expectReachable(rows: Reach[], count: number): void {
    expect(rows.length).toBe(count);
    for (const row of rows) {
      expect(row.overflowing, `${row.combo}: overflows`).toBe(true);
      expect(px(row.startCut), `${row.combo}: first tab cut by`).toBeLessThan(1);
      expect(px(row.endCut), `${row.combo}: last tab cut by`).toBeLessThan(1);
    }
  }

  test('the first and the last tab can be scrolled to, in every combination @cross-browser', async ({
    page,
  }) => {
    await openPage(page, PAGE, HEADING);
    // 2 hosts × 2 variants × 3 alignments × 2 (scrollable or not).
    expectReachable(await measureReach(page, false), 24);
  });

  test('right-to-left: the first and the last tab can be scrolled to', async ({ page }) => {
    await openPage(page, PAGE, HEADING);
    await page.evaluate(() => document.documentElement.setAttribute('dir', 'rtl'));
    expectReachable(await measureReach(page, false), 24);
  });

  test('a vertical list that overflows reaches its first and last tab @cross-browser', async ({
    page,
  }) => {
    await openPage(page, PAGE, HEADING);
    expectReachable(await measureReach(page, true), 4);
  });
});
