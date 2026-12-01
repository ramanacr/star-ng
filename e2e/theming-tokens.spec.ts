import { expect, Locator, Page, test } from '@playwright/test';
import { example, openPage } from './support';

/**
 * Theming tokens of the button, the select family and the select button, measured in the browser.
 * jsdom has no layout, so the sizes and the computed styles are read here, on the docs pages.
 * Sizes are rounded to 1/100 px: Firefox reports values such as 32.000244 for a 32px box.
 * No test reads `scrollbar-width`: the headless Firefox of Playwright reports `none` for all.
 */

/** Rounds to 1/100 px. */
const px = (value: number) => Math.round(value * 100) / 100;

/** The size of an element, rounded. */
async function size(locator: Locator): Promise<{ width: number; height: number }> {
  const box = (await locator.boundingBox())!;
  return { width: px(box.width), height: px(box.height) };
}

/** Adds a stylesheet to the end of the document, so it comes after the library: a later theme. */
async function theme(page: Page, css: string): Promise<void> {
  await page.addStyleTag({ content: css });
}

/** Appends markup to the main area of the page and returns the locator of its first element. */
async function mount(page: Page, id: string, html: string): Promise<Locator> {
  await page.evaluate(
    ({ id, html }) => {
      const wrapper = document.createElement('div');
      wrapper.id = id;
      wrapper.style.cssText = 'display:flex;gap:12px;align-items:flex-start;padding:8px';
      wrapper.innerHTML = html;
      document.querySelector('#main')!.prepend(wrapper);
    },
    { id, html },
  );
  return page.locator(`#${id}`);
}

const icon = '<i class="ph-bold ph-gear" aria-hidden="true"></i>';
const iconButton = (extra: string) =>
  `<button type="button" class="star-btn star-btn--ghost star-btn--icon ${extra}" aria-label="Settings">${icon}</button>`;

test.describe('button tokens', () => {
  const PAGE = '/controls/button';

  test.beforeEach(async ({ page }) => {
    await openPage(page, PAGE, 'Button');
  });

  test('icon-only buttons are 32, 36 and 40px squares by default @cross-browser', async ({
    page,
  }) => {
    const row = await mount(
      page,
      'icon-sizes',
      iconButton('star-btn--sm') + iconButton('star-btn--md') + iconButton('star-btn--lg'),
    );
    const sizes = await Promise.all(
      [0, 1, 2].map((index) => size(row.locator('button').nth(index))),
    );
    expect(sizes).toEqual([
      { width: 32, height: 32 },
      { width: 36, height: 36 },
      { width: 40, height: 40 },
    ]);
  });

  test('a theme padding on a size class does not widen an icon-only button @cross-browser', async ({
    page,
  }) => {
    const settings = example(page, 'Icons').getByRole('button', { name: 'Settings' });
    expect(await size(settings)).toEqual({ width: 36, height: 36 });
    // A theme that loads after the library and sets the padding of the medium size.
    await theme(page, '.star-btn--md { padding: 0.6rem 1.2rem; }');
    expect(await size(settings)).toEqual({ width: 36, height: 36 });
    expect(await settings.evaluate((node) => getComputedStyle(node).paddingLeft)).toBe('0px');
    // The same for the other sizes and for a button of the library classes.
    await theme(page, '.star-btn--sm, .star-btn--lg { padding: 1rem 2rem; }');
    const row = await mount(
      page,
      'themed-sizes',
      iconButton('star-btn--sm') + iconButton('star-btn--lg'),
    );
    expect(await size(row.locator('button').nth(0))).toEqual({ width: 32, height: 32 });
    expect(await size(row.locator('button').nth(1))).toEqual({ width: 40, height: 40 });
  });

  test('a button with text still takes the padding of a theme size rule @cross-browser', async ({
    page,
  }) => {
    const save = example(page, 'Sizes').getByRole('button', { name: 'Medium' });
    const before = await size(save);
    await theme(page, '.star-btn--md { padding: 0.6rem 1.2rem; }');
    const after = await save.evaluate((node) => ({
      left: getComputedStyle(node).paddingLeft,
      top: getComputedStyle(node).paddingTop,
    }));
    expect(after.left).toBe('19.2px');
    expect(after.top).toBe('9.6px');
    expect((await size(save)).width).toBeGreaterThan(before.width);
  });

  test('the box and glyph tokens set the size of an icon-only button @cross-browser', async ({
    page,
  }) => {
    const live = example(page, 'Icon button box and glyph');
    const md = live.getByRole('button', { name: 'History', exact: true });
    const sm = live.getByRole('button', { name: 'History, small' });
    expect(await size(md)).toEqual({ width: 38, height: 38 });
    expect(await size(sm)).toEqual({ width: 34, height: 34 });
    expect(await md.locator('i').evaluate((node) => getComputedStyle(node).fontSize)).toBe('20px');
    expect(await sm.locator('i').evaluate((node) => getComputedStyle(node).fontSize)).toBe('18px');
  });

  test('the glyph defaults to the font size of the button @cross-browser', async ({ page }) => {
    const row = await mount(
      page,
      'glyph-defaults',
      iconButton('star-btn--sm') + iconButton('star-btn--md') + iconButton('star-btn--lg'),
    );
    const fonts = await row
      .locator('button i')
      .evaluateAll((nodes) => nodes.map((node) => getComputedStyle(node).fontSize));
    expect(fonts).toEqual(['12px', '13px', '15px']);
  });

  test('the height token sets the height of a button and the box of an icon-only one @cross-browser', async ({
    page,
  }) => {
    const row = await mount(
      page,
      'height-token',
      `<button type="button" class="star-btn star-btn--primary star-btn--md">Save</button>${iconButton('star-btn--md')}`,
    );
    await row.evaluate((node) => node.style.setProperty('--star-button-height-md', '44px'));
    expect((await size(row.locator('button').nth(0))).height).toBe(44);
    // One value keeps the icon-only button a square of the same height.
    expect(await size(row.locator('button').nth(1))).toEqual({ width: 44, height: 44 });
    // The box token wins over the height for the icon-only button.
    await row.evaluate((node) => node.style.setProperty('--star-button-icon-box-md', '30px'));
    expect(await size(row.locator('button').nth(1))).toEqual({ width: 30, height: 30 });
  });

  test('the padding, gap and font tokens change a size, and the defaults do not', async ({
    page,
  }) => {
    const row = await mount(
      page,
      'scale-tokens',
      `<button type="button" class="star-btn star-btn--secondary star-btn--md">${icon}<span>Label</span></button>`,
    );
    const button = row.locator('button');
    const read = () =>
      button.evaluate((node) => {
        const style = getComputedStyle(node);
        return [style.paddingTop, style.paddingLeft, style.columnGap, style.fontSize];
      });
    expect(await read()).toEqual(['8.8px', '18.4px', '6.4px', '13px']);
    await row.evaluate((node) => {
      node.style.setProperty('--star-button-padding-block-md', '4px');
      node.style.setProperty('--star-button-padding-inline-md', '10px');
      node.style.setProperty('--star-button-gap-md', '2px');
      node.style.setProperty('--star-button-font-size-md', '15px');
    });
    expect(await read()).toEqual(['4px', '10px', '2px', '15px']);
  });

  test('an appearance wins over a variant restyled by a later theme', async ({ page }) => {
    const outlined = example(page, 'Appearance, badge and label').getByRole('button', {
      name: 'Outlined',
    });
    await theme(page, '.star-btn--primary { background: rgb(255, 0, 0); box-shadow: none; }');
    const style = await outlined.evaluate((node) => {
      const computed = getComputedStyle(node);
      return { background: computed.backgroundColor, border: computed.borderTopColor };
    });
    expect(style.background).toBe('rgba(0, 0, 0, 0)');
    expect(style.border).toBe(await outlined.evaluate((node) => getComputedStyle(node).color));
  });
});

test.describe('field minimum width', () => {
  test('a narrow select with the token at 0 is as wide as its width, the default is 192px @cross-browser', async ({
    page,
  }) => {
    await openPage(page, '/controls/select', 'Select');
    const select = example(page, 'Narrow select').locator('star-select');
    // The example sets the token to 0 and the width to 104px (the markup of the issue).
    expect(await size(select)).toMatchObject({ width: 104 });
    // Without the token the minimum of 12rem wins over the width.
    await select.evaluate((node) => node.style.removeProperty('--star-select-min-width'));
    expect(await size(select)).toMatchObject({ width: 192 });
    // The shared field token is the next step, a token of the control wins over it.
    await select.evaluate((node) => node.style.setProperty('--star-field-min-width', '120px'));
    expect(await size(select)).toMatchObject({ width: 120 });
    await select.evaluate((node) => node.style.setProperty('--star-select-min-width', '140px'));
    expect(await size(select)).toMatchObject({ width: 140 });
    // The small size has the same default as the medium one.
    await select.evaluate((node) => {
      node.style.removeProperty('--star-select-min-width');
      node.style.removeProperty('--star-field-min-width');
    });
    expect(await size(select)).toMatchObject({ width: 192 });
  });

  test('the text of a narrow select is cut with an ellipsis and the caret stays visible @cross-browser', async ({
    page,
  }) => {
    await openPage(page, '/controls/select', 'Select');
    const select = page.locator('.docs-example__live star-select').first();
    await select.evaluate((node) => {
      node.style.minWidth = '0';
      node.style.width = '104px';
    });
    const measure = await select.evaluate((node) => {
      const host = node.getBoundingClientRect();
      const trigger = node.querySelector<HTMLElement>('.star-select__trigger')!;
      const caret = node.querySelector<HTMLElement>('.star-select__caret')!.getBoundingClientRect();
      return {
        width: host.width,
        overflow: node.scrollWidth - node.clientWidth,
        truncated: trigger.scrollWidth > trigger.clientWidth,
        ellipsis: getComputedStyle(trigger).textOverflow,
        caretInside:
          caret.width > 0 && caret.left >= host.left - 0.5 && caret.right <= host.right + 0.5,
      };
    });
    expect(px(measure.width)).toBe(104);
    expect(measure.overflow).toBeLessThanOrEqual(0);
    expect(measure.truncated).toBe(true);
    expect(measure.ellipsis).toBe('ellipsis');
    expect(measure.caretInside).toBe(true);
  });

  const FIELDS: readonly [path: string, heading: string, tag: string][] = [
    ['/controls/select', 'Select', 'star-select'],
    ['/controls/multi-select', 'Multi-select', 'star-multi-select'],
    ['/controls/cascade-select', 'Cascade select', 'star-cascade-select'],
    ['/controls/tree-select', 'Tree select', 'star-tree-select'],
    ['/controls/autocomplete', 'Autocomplete', 'star-autocomplete'],
    ['/controls/multi-column-combobox', 'Multi-column combobox', 'star-multi-column-combobox'],
    ['/controls/input-tags', 'Tags field', 'star-input-tags'],
    ['/controls/date-picker', 'Date picker', 'star-date-picker'],
    ['/controls/time-picker', 'Time picker', 'star-time-picker'],
  ];

  for (const [path, heading, tag] of FIELDS) {
    test(`${tag} shrinks to 104px without overflowing its host @cross-browser`, async ({
      page,
    }) => {
      await openPage(page, path, heading);
      const host = page.locator(`.docs-example__live ${tag}`).first();
      // The fields of the date family have their own tokens; the shared one reaches all of them.
      await host.evaluate((node) => {
        node.style.setProperty('--star-field-min-width', '0');
        node.style.setProperty('--star-select-min-width', '0');
        node.style.width = '104px';
      });
      const measure = await host.evaluate((node) => {
        // The host of the date and time pickers is the inner element with the class.
        const own = node.getBoundingClientRect();
        return { width: own.width, overflow: node.scrollWidth - node.clientWidth };
      });
      expect(px(measure.width)).toBe(104);
      expect(measure.overflow).toBeLessThanOrEqual(0);
    });
  }

  test('the field token reaches the date and time pickers, their own tokens win', async ({
    page,
  }) => {
    await openPage(page, '/controls/date-picker', 'Date picker');
    const date = page.locator('.docs-example__live .star-date').first();
    await date.evaluate((node) => (node.style.width = '40px'));
    expect(px((await date.boundingBox())!.width)).toBe(176); // 11rem
    await date.evaluate((node) => node.style.setProperty('--star-field-min-width', '100px'));
    expect(px((await date.boundingBox())!.width)).toBe(100);
    await date.evaluate((node) => node.style.setProperty('--star-date-min-width', '60px'));
    expect(px((await date.boundingBox())!.width)).toBe(60);
  });
});
