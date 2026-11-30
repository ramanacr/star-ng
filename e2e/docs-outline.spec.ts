import { expect, Locator, Page, test } from '@playwright/test';
import { example, openFromNav, openPage } from './support';

/**
 * The "On this page" outline of the docs shell (the library's `star-page-outline`, in a third
 * column on a wide screen) and the examples of its control page.
 */

/** The outline of the shell. */
function outline(page: Page): Locator {
  return page.getByRole('navigation', { name: 'On this page' });
}

/** Top of an element in the viewport. */
async function topOf(locator: Locator): Promise<number> {
  return locator.evaluate((element) => element.getBoundingClientRect().top);
}

/** The link texts of the outline. */
async function linkTexts(page: Page): Promise<string[]> {
  return (await outline(page).getByRole('link').allTextContents()).map((text) => text.trim());
}

test.describe('docs page outline', () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test('lists the sections of a page beside it, outside main', async ({ page }) => {
    await openPage(page, '/controls/button', 'Button');
    const nav = outline(page);
    await expect(nav).toBeVisible();
    await expect(nav.getByText('On this page', { exact: true })).toBeVisible();
    // One link per example heading and the API section, in page order.
    const headings = await page
      .locator('#main h2')
      .evaluateAll((list) =>
        list
          .filter((element) => !element.closest('.docs-example__live'))
          .map((element) => element.textContent?.trim()),
      );
    expect(headings.length).toBeGreaterThan(3);
    await expect.poll(() => linkTexts(page)).toEqual(headings);
    expect(await nav.evaluate((element) => !!element.closest('#main'))).toBe(false);
    // The column is beside main, at the inline end.
    const navBox = (await nav.boundingBox())!;
    const mainBox = (await page.locator('#main').boundingBox())!;
    expect(navBox.x).toBeGreaterThanOrEqual(mainBox.x + mainBox.width - 1);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });

  test('nests the h3 sections of a guide', async ({ page }) => {
    await openPage(page, '/guides/right-to-left', 'Right-to-left');
    const nested = outline(page).locator('ul ul a');
    await expect(nested.first()).toBeVisible();
    expect(await nested.count()).toBeGreaterThan(0);
  });

  test('a click scrolls the section below the header, marks it and moves the focus', async ({
    page,
  }) => {
    await openPage(page, '/controls/button', 'Button');
    const link = outline(page).getByRole('link', { name: 'API', exact: true });
    await link.click();
    const heading = page.locator('#api');
    // Smooth scroll: wait until it has ended just below the sticky header (56px + 16px).
    await expect.poll(() => topOf(heading)).toBeGreaterThan(60);
    await expect.poll(async () => Math.round(await topOf(heading)), { timeout: 5000 }).toBe(72);
    await expect(link).toHaveAttribute('aria-current', 'location');
    await expect(page).toHaveURL(/\/controls\/button#api$/);
    await expect(heading).toBeFocused();
    // The indicator sits next to the active link.
    const thumb = outline(page).locator('.star-page-outline__thumb');
    await expect(thumb).toHaveClass(/star-page-outline__thumb--on/);
    await expect
      .poll(async () => {
        const [a, b] = [await thumb.boundingBox(), await link.boundingBox()];
        return Math.abs(a!.y - b!.y) + Math.abs(a!.height - b!.height);
      })
      .toBeLessThan(2);
    // The page did not get a new history entry: Back leaves the page.
    const history = await page.evaluate(() => history.length);
    expect(history).toBeLessThanOrEqual(2);
  });

  test('the active section follows the scroll', async ({ page }) => {
    await openPage(page, '/controls/button', 'Button');
    const nav = outline(page);
    await expect(nav.getByRole('link', { name: 'Variants' })).toHaveAttribute(
      'aria-current',
      'location',
    );
    // Scroll "Icons" to just above the line under the header.
    await page.evaluate(() => {
      const target = document.getElementById('button-icons')!;
      window.scrollTo({ top: window.scrollY + target.getBoundingClientRect().top - 60 });
    });
    await expect(nav.getByRole('link', { name: 'Icons', exact: true })).toHaveAttribute(
      'aria-current',
      'location',
    );
    await expect(nav.locator('[aria-current]')).toHaveCount(1);
    // The bottom of the page: the last section.
    await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight }));
    await expect(nav.getByRole('link', { name: 'API', exact: true })).toHaveAttribute(
      'aria-current',
      'location',
    );
  });

  test('reads the headings of the new page after a route change', async ({ page }) => {
    await openPage(page, '/controls/button', 'Button');
    await expect(outline(page).getByRole('link', { name: 'Variants' })).toBeVisible();
    await openFromNav(page, 'Breadcrumb');
    await expect(page.getByRole('heading', { level: 1, name: 'Breadcrumb' })).toBeVisible();
    const headings = await page
      .locator('#main h2')
      .evaluateAll((list) =>
        list
          .filter((element) => !element.closest('.docs-example__live'))
          .map((element) => element.textContent?.trim()),
      );
    await expect.poll(() => linkTexts(page)).toEqual(headings);
    await expect(outline(page).getByRole('link', { name: 'Variants' })).toHaveCount(0);
  });

  test('is not on the home page', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.locator('docs-root[ngh]')).toHaveCount(0, { timeout: 15_000 });
    await expect(outline(page)).toBeHidden();
    await expect(page.locator('.docs-outline')).toBeHidden();
  });

  test('is hidden below 1200px, and main takes the room', async ({ page }) => {
    await page.setViewportSize({ width: 1199, height: 800 });
    await openPage(page, '/controls/button', 'Button');
    await expect(outline(page)).toBeHidden();
    const main = (await page.locator('#main').boundingBox())!;
    const nav = (await page.locator('.docs-nav').boundingBox())!;
    expect(Math.round(main.x + main.width)).toBe(1199);
    expect(Math.round(main.x)).toBe(Math.round(nav.x + nav.width));
  });

  test('is beside main from 1200px, and main keeps room to read', async ({ page }) => {
    await page.setViewportSize({ width: 1200, height: 800 });
    await openPage(page, '/controls/button', 'Button');
    await expect(outline(page)).toBeVisible();
    // 1200px less the navigation (17rem), the outline (13rem) and the padding of main (2 x 2rem).
    const main = (await page.locator('#main').boundingBox())!;
    expect(Math.round(main.width)).toBe(720);
    const navBox = (await outline(page).boundingBox())!;
    expect(Math.round(navBox.x)).toBeGreaterThanOrEqual(Math.round(main.x + main.width) - 1);
    expect(Math.round(navBox.x + navBox.width)).toBeLessThanOrEqual(1200);
  });

  // From 1200px the column of the page is 656px wide: the API and the other tables wrap their
  // cells to fit, so none scrolls sideways (a scroll area that a keyboard cannot reach).
  for (const [path, heading] of [
    ['/controls/date-picker', 'Date picker'],
    ['/controls/select', 'Select'],
    ['/controls/autocomplete', 'Autocomplete'],
    ['/controls/editor', 'Editor'],
    ['/controls/table', 'Table'],
    ['/guides/theming', 'Theming'],
    ['/guides/accessibility', 'Accessibility'],
  ] as const) {
    test(`${path}: no table scrolls sideways at 1200px`, async ({ page }) => {
      await page.setViewportSize({ width: 1200, height: 800 });
      await openPage(page, path, heading);
      await expect(outline(page)).toBeVisible();
      const wraps = await page.locator('#main .docs-table-wrap').evaluateAll((list) =>
        list.map((wrap) => ({
          overflow: wrap.scrollWidth - wrap.clientWidth,
          focusable: wrap.hasAttribute('tabindex'),
        })),
      );
      expect(wraps.length).toBeGreaterThan(0);
      for (const wrap of wraps) expect(wrap.overflow <= 0 || wrap.focusable).toBe(true);
    });
  }

  test('the column of the page does not move while the application starts', async ({ page }) => {
    // The prerendered page already has the column. The application takes over with the same
    // layout: the width of main never changes (no jump of the text).
    await page.addInitScript(() => {
      const widths = new Set<number>();
      (window as unknown as { mainWidths: Set<number> }).mainWidths = widths;
      const read = () => {
        const main = document.getElementById('main');
        if (main) widths.add(Math.round(main.getBoundingClientRect().width));
        requestAnimationFrame(read);
      };
      read();
    });
    await page.goto('/controls/button');
    await expect(page.locator('docs-root[ngh]')).toHaveCount(0, { timeout: 15_000 });
    await expect(outline(page)).toBeVisible();
    await page.waitForTimeout(500);
    const widths = await page.evaluate(() => [
      ...(window as unknown as { mainWidths: Set<number> }).mainWidths,
    ]);
    expect(widths).toHaveLength(1);
  });

  test('mirrors in right-to-left', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('star-direction', 'rtl'));
    await openPage(page, '/controls/button', 'Button');
    const nav = outline(page);
    await expect(nav).toBeVisible();
    const navBox = (await nav.boundingBox())!;
    const mainBox = (await page.locator('#main').boundingBox())!;
    expect(navBox.x + navBox.width).toBeLessThanOrEqual(mainBox.x + 1);
    // The track is at the inline start: the right edge in right-to-left.
    const track = (await nav.locator('.star-page-outline__track').boundingBox())!;
    const body = (await nav.locator('.star-page-outline__body').boundingBox())!;
    expect(Math.round(track.x + track.width)).toBe(Math.round(body.x + body.width));
    await nav.getByRole('link', { name: 'Sizes', exact: true }).click();
    await expect(nav.getByRole('link', { name: 'Sizes', exact: true })).toHaveAttribute(
      'aria-current',
      'location',
    );
  });
});

test.describe('page outline control page', () => {
  test.use({ viewport: { width: 1536, height: 864 } });

  test('the automatic outline scrolls its article and marks the section', async ({ page }) => {
    await openPage(page, '/controls/page-outline', 'Page outline');
    const live = example(page, 'Automatic outline of an article');
    const nav = live.getByRole('navigation', { name: 'Contents' });
    await expect(nav.getByRole('link')).toHaveText([
      'Overview',
      'Packing',
      'Boxes',
      'Labels',
      'Carriers',
      'Returns',
      'Questions',
    ]);
    const article = live.getByRole('region', { name: 'Shipping guide' });
    await nav.getByRole('link', { name: 'Carriers' }).click();
    await expect(nav.getByRole('link', { name: 'Carriers' })).toHaveAttribute(
      'aria-current',
      'location',
    );
    await expect
      .poll(() =>
        article.evaluate((element) => {
          const heading = [...element.querySelectorAll('h3')].find(
            (item) => item.textContent === 'Carriers',
          )!;
          return Math.round(
            heading.getBoundingClientRect().top - element.getBoundingClientRect().top,
          );
        }),
      )
      .toBeLessThanOrEqual(2);
    // The examples leave the address alone (updateHash is off).
    await expect(page).toHaveURL(/\/controls\/page-outline$/);
    // The shell outline does not list the headings of the examples.
    await expect(outline(page).getByRole('link', { name: 'Carriers' })).toHaveCount(0);
  });

  test('the list of sections binds the active section', async ({ page }) => {
    await openPage(page, '/controls/page-outline', 'Page outline');
    const live = example(page, 'A list of sections');
    const nav = live.getByRole('navigation', { name: 'Trip outline' });
    await nav.getByRole('link', { name: 'Travel day' }).click();
    await expect(live.locator('.docs-output')).toHaveText(
      'Active section: trip-travel-day. Last clicked: Travel day.',
    );
  });
});
