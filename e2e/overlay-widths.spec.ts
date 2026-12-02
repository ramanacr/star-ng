import { expect, Locator, Page, test } from '@playwright/test';
import { example, openPage } from './support';

/**
 * Widths of the overlays, measured in the browser (jsdom has no layout): the size inputs and
 * tokens of the popover, the minimum width of the select panels, and the size tokens of the other
 * overlays. Sizes are rounded to 1/100 px (Firefox and WebKit report sub-pixel values).
 */

/** Rounds to 1/100 px. */
const px = (value: number) => Math.round(value * 100) / 100;

async function width(locator: Locator): Promise<number> {
  return px((await locator.boundingBox())!.width);
}

/** Adds a stylesheet after the library, as a theme does. */
async function theme(page: Page, css: string): Promise<void> {
  await page.addStyleTag({ content: css });
}

test.describe('popover size', () => {
  test.beforeEach(async ({ page }) => {
    await openPage(page, '/controls/popover', 'Popover');
  });

  test('width is the width of the surface, also above 24rem, and maxHeight scrolls @cross-browser', async ({
    page,
  }) => {
    await example(page, 'Width and height').getByRole('button', { name: 'Suggestions' }).click();
    const surface = page.getByRole('dialog', { name: 'Suggestions' });
    await expect(surface).toBeVisible();
    expect(await width(surface)).toBe(420);
    const box = await surface.evaluate((node) => ({
      height: node.getBoundingClientRect().height,
      scrolls: node.scrollHeight > node.clientHeight,
      overflowX: node.scrollWidth - node.clientWidth,
    }));
    // 16rem: the content is taller, so it scrolls inside the surface, never sideways.
    expect(px(box.height)).toBe(256);
    expect(box.scrolls).toBe(true);
    expect(box.overflowX).toBe(0);
  });

  test('the default maximum stays 24rem, and a theme token changes it @cross-browser', async ({
    page,
  }) => {
    await example(page, 'Details popover').getByRole('button', { name: 'Details' }).click();
    const surface = page.getByRole('dialog', { name: 'Order details' });
    await expect(surface).toBeVisible();
    // Long content: the surface stops at 24rem (the docs use border-box sizing, as most pages).
    await surface.evaluate((node) => {
      const text = document.createElement('p');
      text.textContent = 'A long line of text without a break. '.repeat(20);
      node.append(text);
    });
    expect(await width(surface)).toBe(384);
    await theme(page, ':root { --star-popover-max-width: 300px; }');
    expect(await width(surface)).toBe(300);
    await theme(page, ':root { --star-popover-max-width: initial; --star-popover-width: 30rem; }');
    expect(await width(surface)).toBe(480);
  });

  test('a wide popover never gets wider than the window minus 2rem', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 800 });
    await example(page, 'Width and height').getByRole('button', { name: 'Suggestions' }).click();
    const surface = page.getByRole('dialog', { name: 'Suggestions' });
    await expect(surface).toBeVisible();
    expect(await width(surface)).toBe(390 - 32);
    const box = (await surface.boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(390);
  });
});

test.describe('select panel minimum width', () => {
  test('a narrow select opens a panel where the long options fit @cross-browser', async ({
    page,
  }) => {
    await openPage(page, '/controls/select', 'Select');
    const select = example(page, 'Narrow select').locator('star-select');
    expect(await width(select)).toBe(104);
    await select.getByRole('combobox', { name: 'Translate to' }).click();
    const listbox = page.getByRole('listbox', { name: 'Translate to' });
    await expect(listbox).toBeVisible();
    const panel = page.locator('.star-panel').filter({ has: listbox });
    // panelMinWidth="10rem": wider than the 104px trigger, and no option is cut.
    expect(await width(panel)).toBeGreaterThanOrEqual(160);
    const cut = await listbox.locator('[role=option]').evaluateAll((options) =>
      options
        .filter((option) => {
          const text = option.querySelector<HTMLElement>('.star-listbox__label') ?? option;
          return text.scrollWidth > text.clientWidth + 0.5;
        })
        .map((option) => option.textContent?.trim()),
    );
    expect(cut).toEqual([]);
    const box = (await panel.boundingBox())!;
    expect(box.x + box.width).toBeLessThanOrEqual(page.viewportSize()!.width);
  });

  test('panelMinWidth widens the overlay, so the panel stays inside its pane', async ({ page }) => {
    await openPage(page, '/controls/select', 'Select');
    await example(page, 'Panel options')
      .getByRole('combobox', { name: 'City, panel in the body' })
      .click();
    const panel = page.locator('.star-panel.orders-panel');
    await expect(panel).toBeVisible();
    const sizes = await panel.evaluate((node) => ({
      panel: node.getBoundingClientRect().width,
      pane: node.closest('.cdk-overlay-pane')!.getBoundingClientRect().width,
    }));
    expect(px(sizes.panel)).toBeGreaterThanOrEqual(352);
    expect(px(sizes.panel)).toBe(px(sizes.pane));
  });
});

test.describe('overlay size tokens', () => {
  test('a theme sets the minimum width of a menu', async ({ page }) => {
    await openPage(page, '/controls/menu', 'Menu');
    await theme(page, ':root { --star-menu-min-width: 20rem; }');
    await page
      .locator('.docs-example__live star-button, .docs-example__live button')
      .first()
      .click();
    const menu = page.getByRole('menu').first();
    await expect(menu).toBeVisible();
    expect(await width(menu)).toBeGreaterThanOrEqual(320);
  });

  test('a theme sets the width of the calendar and of its days', async ({ page }) => {
    await openPage(page, '/controls/calendar', 'Calendar');
    const calendar = page.locator('.docs-example__live .star-calendar').first();
    expect(await width(calendar)).toBe(296);
    await theme(page, ':root { --star-calendar-width: 22rem; --star-calendar-day-size: 2.75rem; }');
    expect(await width(calendar)).toBe(352);
    expect(await width(calendar.locator('.star-calendar__day').first())).toBe(44);
  });

  test('a theme sets the width of a dialog size', async ({ page }) => {
    await openPage(page, '/controls/dialog', 'Dialog');
    await theme(page, ':root { --star-dialog-width-md: 30rem; }');
    const dialog = await page.evaluate(() => {
      const node = document.createElement('dialog');
      node.className = 'star-dialog';
      document.body.append(node);
      node.show();
      // The layout width: the open motion scales the dialog for a moment.
      const result = node.offsetWidth;
      node.remove();
      return result;
    });
    expect(px(dialog)).toBe(480);
  });
});
