import { expect, Locator, Page, test } from '@playwright/test';
import { example, openPage, px } from './support';

/**
 * Theming tokens of the button, the select family and the select button, measured in the browser.
 * jsdom has no layout, so the sizes and the computed styles are read here, on the docs pages.
 * Sizes are rounded to 1/100 px: Firefox reports values such as 32.000244 for a 32px box.
 * A test that reads `scrollbar-width` compares it with `scrollbarWidthOf()` of `support.ts`: the
 * headless Firefox of Playwright reports `none` for all.
 */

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
    // A theme that loads after the library, in its cascade layer (`@layer starng`, where the
    // generated themes are), and sets the padding of the medium size. The icon-only rule wins by
    // specificity. (A rule outside a layer wins over every library rule, #210: a theme sets the
    // size tokens instead, see the test below.)
    await theme(page, '@layer starng { .star-btn--md { padding: 0.6rem 1.2rem; } }');
    expect(await size(settings)).toEqual({ width: 36, height: 36 });
    expect(await settings.evaluate((node) => getComputedStyle(node).paddingLeft)).toBe('0px');
    // The same for the other sizes and for a button of the library classes.
    await theme(page, '@layer starng { .star-btn--sm, .star-btn--lg { padding: 1rem 2rem; } }');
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
    // WebKit reports 0.6rem x 2 as 19.200001px, so compare rounded numbers.
    const after = await save.evaluate((node) => ({
      left: parseFloat(getComputedStyle(node).paddingLeft),
      top: parseFloat(getComputedStyle(node).paddingTop),
    }));
    expect(px(after.left)).toBe(19.2);
    expect(px(after.top)).toBe(9.6);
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

  test('without the token a Phosphor glyph keeps its 1.25em size @cross-browser', async ({
    page,
  }) => {
    const row = await mount(
      page,
      'glyph-defaults',
      iconButton('star-btn--sm') + iconButton('star-btn--md') + iconButton('star-btn--lg'),
    );
    const fonts = await row
      .locator('button i')
      .evaluateAll((nodes) => nodes.map((node) => parseFloat(getComputedStyle(node).fontSize)));
    // 1.25 x the font size of the button (12, 13 and 15px), as before the token existed.
    expect(fonts.map(px)).toEqual([15, 16.25, 18.75]);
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
    // No transition (a rule outside the layer wins): the value read is the one that applies, not
    // the start of a transition.
    await theme(page, '.star-btn { transition: none; }');
    // A generated theme loads in the library layer (`@layer starng`). A rule outside the layer
    // would win over every library rule (#210), so it would not test the appearance rule.
    await theme(
      page,
      '@layer starng { .star-btn--primary { background: rgb(255, 0, 0); box-shadow: none; } }',
    );
    expect(await outlined.evaluate((node) => getComputedStyle(node).backgroundColor)).toBe(
      'rgba(0, 0, 0, 0)',
    );
    const style = await outlined.evaluate((node) => {
      const computed = getComputedStyle(node);
      return { border: computed.borderTopColor, color: computed.color };
    });
    expect(style.border).toBe(style.color);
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

/** The computed value that a property gets from a CSS value (a token or a keyword). */
async function resolved(page: Page, property: string, value: string): Promise<string> {
  return page.evaluate(
    ({ property, value }) => {
      const probe = document.createElement('span');
      probe.style.setProperty(property, value);
      document.body.append(probe);
      const computed = getComputedStyle(probe).getPropertyValue(property);
      probe.remove();
      return computed;
    },
    { property, value },
  );
}

/** Computed styles of an element, as a plain record. */
async function styles(locator: Locator, names: readonly string[]): Promise<Record<string, string>> {
  return locator.evaluate(
    (node, names) =>
      Object.fromEntries(
        names.map((name) => [name, getComputedStyle(node).getPropertyValue(name)]),
      ),
    names,
  );
}

test.describe('select button tokens', () => {
  const PAGE = '/controls/select-button';
  const HEADING = 'Select button and toggle button';

  // No colour transitions, so a read right after a hover or a click sees the final colours. The
  // pills drop their transitions under reduced motion, the segmented bar does not: the test
  // turns them off for both.
  test.beforeEach(async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await openPage(page, PAGE, HEADING);
    await theme(page, '.star-segmented__item { transition: none !important; }');
  });

  const single = (page: Page) =>
    example(page, 'Single choice').getByRole('radiogroup', { name: 'Period' });

  test('the defaults of the segmented look are unchanged @cross-browser', async ({ page }) => {
    const group = single(page);
    const track = await styles(group, [
      'padding-top',
      'border-top-width',
      'border-top-style',
      'column-gap',
      'background-color',
    ]);
    expect(track['padding-top']).toBe('4px');
    expect(track['border-top-width']).toBe('1px');
    expect(track['column-gap']).toBe('4px');
    expect(track['background-color']).toBe(
      await resolved(page, 'color', 'var(--star-surface-muted)'),
    );
    const day = group.getByRole('radio', { name: 'Day' });
    const week = group.getByRole('radio', { name: 'Week' });
    const item = await styles(day, [
      'padding-top',
      'padding-left',
      'font-size',
      'font-weight',
      'line-height',
    ]);
    expect(item).toEqual({
      'padding-top': '8px',
      'padding-left': '16px',
      'font-size': '14px',
      'font-weight': '600',
      'line-height': '22px',
    });
    expect(px((await day.boundingBox())!.height)).toBe(38);
    const selected = await styles(week, ['background-color', 'color', 'box-shadow']);
    expect(selected['background-color']).toBe(await resolved(page, 'color', 'var(--star-surface)'));
    expect(selected['color']).toBe(await resolved(page, 'color', 'var(--star-primary-text)'));
    expect(selected['box-shadow']).not.toBe('none');
    const small = example(page, 'Multiple and small').getByRole('group', { name: 'Text style' });
    const bold = small.getByRole('button', { name: 'Bold' });
    expect(await styles(bold, ['padding-top', 'padding-left', 'font-size'])).toEqual({
      'padding-top': '4.8px',
      'padding-left': '12px',
      'font-size': '12px',
    });
  });

  test('hover does not recolour the selected item, it colours the others @cross-browser', async ({
    page,
  }) => {
    const group = single(page);
    const week = group.getByRole('radio', { name: 'Week' });
    const day = group.getByRole('radio', { name: 'Day' });
    const before = await styles(week, ['color', 'background-color']);
    await week.hover();
    expect(await styles(week, ['color', 'background-color'])).toEqual(before);
    const rest = (await styles(day, ['color']))['color'];
    await day.hover();
    const hovered = (await styles(day, ['color']))['color'];
    expect(hovered).toBe(await resolved(page, 'color', 'var(--star-text-strong)'));
    expect(hovered).not.toBe(rest);
  });

  test('the tokens give a track, items and a filled selected item @cross-browser', async ({
    page,
  }) => {
    const live = example(page, 'Filled selected item');
    const group = live.getByRole('radiogroup', { name: 'Answer' });
    const yes = group.getByRole('radio', { name: 'Yes' });
    const no = group.getByRole('radio', { name: 'No', exact: true });
    await expect(yes).toBeChecked();
    const track = await styles(group, ['padding-top', 'border-top-width', 'background-color']);
    expect(track['padding-top']).toBe('2px');
    expect(track['border-top-width']).toBe('1px');
    expect(track['background-color']).toBe(await resolved(page, 'color', 'var(--star-surface)'));
    // Items are 28px high with 14px of side padding and 12.5px text of weight 600.
    expect(px((await no.boundingBox())!.height)).toBe(28);
    expect(await styles(no, ['padding-left', 'font-size', 'font-weight'])).toEqual({
      'padding-left': '14px',
      'font-size': '12.5px',
      'font-weight': '600',
    });
    // 28 + 2 x 2 (padding) + 2 x 1 (border).
    expect(px((await group.boundingBox())!.height)).toBe(34);
    // The chosen item is filled, with the text of the surface.
    const fill = await resolved(page, 'color', 'var(--star-text-strong)');
    expect(await styles(yes, ['background-color', 'color'])).toEqual({
      'background-color': fill,
      color: await resolved(page, 'color', 'var(--star-surface)'),
    });
    // Hover tints the items that are not chosen, and leaves the chosen one as it is.
    await yes.hover();
    expect(await styles(yes, ['background-color', 'color'])).toEqual({
      'background-color': fill,
      color: await resolved(page, 'color', 'var(--star-surface)'),
    });
    await no.hover();
    expect((await styles(no, ['background-color']))['background-color']).toBe(
      await resolved(page, 'color', 'var(--star-surface-muted)'),
    );
  });

  test('a token that is unset leaves the selected item as before, one set changes only it', async ({
    page,
  }) => {
    const group = single(page);
    const week = group.getByRole('radio', { name: 'Week' });
    await group.evaluate((node) => {
      node.style.setProperty('--star-select-button-selected-bg', 'rgb(1, 2, 3)');
      node.style.setProperty('--star-select-button-selected-color', 'rgb(250, 251, 252)');
      node.style.setProperty('--star-select-button-selected-shadow', 'none');
    });
    expect(await styles(week, ['background-color', 'color', 'box-shadow'])).toEqual({
      'background-color': 'rgb(1, 2, 3)',
      color: 'rgb(250, 251, 252)',
      'box-shadow': 'none',
    });
    // The hover keeps it, also with the token.
    await week.hover();
    expect((await styles(week, ['color']))['color']).toBe('rgb(250, 251, 252)');
  });

  test('a selected item that is disabled keeps its look at the disabled opacity', async ({
    page,
  }) => {
    const group = single(page);
    const week = group.getByRole('radio', { name: 'Week' });
    await week.evaluate((node: HTMLButtonElement) => (node.disabled = true));
    const normal = await styles(week, ['opacity', 'background-color', 'color']);
    expect(normal['opacity']).toBe('0.5');
    await group.evaluate((node) => {
      node.style.setProperty('--star-select-button-selected-disabled-bg', 'rgb(9, 9, 9)');
      node.style.setProperty('--star-select-button-disabled-opacity', '0.3');
    });
    expect(await styles(week, ['opacity', 'background-color'])).toEqual({
      opacity: '0.3',
      'background-color': 'rgb(9, 9, 9)',
    });
  });

  test('the focus ring of the item is a token, and a keyboard focus draws it', async ({ page }) => {
    const group = single(page);
    const week = group.getByRole('radio', { name: 'Week' });
    await week.focus();
    await page.keyboard.press('ArrowRight');
    const focused = group.getByRole('radio', { name: 'Month' });
    await expect(focused).toBeFocused();
    expect((await styles(focused, ['box-shadow']))['box-shadow']).not.toBe('none');
    await group.evaluate((node) =>
      node.style.setProperty('--star-select-button-focus-ring', '0 0 0 3px rgb(255, 0, 0)'),
    );
    expect((await styles(focused, ['box-shadow']))['box-shadow']).toContain('rgb(255, 0, 0)');
  });

  test('the pill look has the matching tokens, and the old names still work @cross-browser', async ({
    page,
  }) => {
    const group = example(page, 'Pills with counts').getByRole('radiogroup', {
      name: 'Order status',
    });
    const all = group.getByRole('radio', { name: 'All', exact: true });
    const open = group.getByRole('radio', { name: 'Open, 3' });
    expect(px((await all.boundingBox())!.height)).toBe(30);
    expect((await styles(group, ['column-gap']))['column-gap']).toBe('8px');
    // The old name sets the gap; the name of the matching scheme wins over it.
    await group.evaluate((node) => node.style.setProperty('--star-select-button-pill-gap', '12px'));
    expect((await styles(group, ['column-gap']))['column-gap']).toBe('12px');
    await group.evaluate((node) =>
      node.style.setProperty('--star-select-button-pill-track-gap', '16px'),
    );
    expect((await styles(group, ['column-gap']))['column-gap']).toBe('16px');
    // Item size, hover and selected look.
    await group.evaluate((node) => {
      node.style.setProperty('--star-select-button-pill-item-height', '36px');
      node.style.setProperty('--star-select-button-pill-item-padding-inline', '20px');
      node.style.setProperty('--star-select-button-pill-hover-bg', 'rgb(5, 6, 7)');
      node.style.setProperty('--star-select-button-pill-selected-shadow', '0 1px 2px rgb(0, 0, 0)');
    });
    expect(px((await open.boundingBox())!.height)).toBe(36);
    expect((await styles(open, ['padding-left']))['padding-left']).toBe('20px');
    await open.hover();
    expect((await styles(open, ['background-color']))['background-color']).toBe('rgb(5, 6, 7)');
    expect((await styles(all, ['box-shadow']))['box-shadow']).toContain('rgb(0, 0, 0)');
  });

  test('forced colors show the selected item by a fill and a frame, not by color alone', async ({
    page,
    browserName,
  }) => {
    test.skip(browserName === 'webkit', 'WebKit has no forced colors mode');
    await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' });
    for (const group of [
      single(page),
      example(page, 'Pills with counts').getByRole('radiogroup', { name: 'Order status' }),
    ]) {
      const selected = group.locator('[aria-checked="true"]');
      const other = group.locator('[aria-checked="false"]').first();
      const chosen = await styles(selected, ['box-shadow', 'forced-color-adjust']);
      // The inset frame is a shape: the chosen item has it, the others do not.
      expect(chosen['box-shadow']).toContain('inset');
      expect(chosen['forced-color-adjust']).toBe('none');
      expect((await styles(other, ['box-shadow']))['box-shadow']).toBe('none');
      // A key press before the focus makes it a keyboard focus (`:focus-visible`).
      await page.keyboard.press('Shift');
      await other.focus();
      expect(await other.evaluate((node) => node.matches(':focus-visible'))).toBe(true);
      expect((await styles(other, ['outline-style']))['outline-style']).toBe('solid');
    }
  });
});
