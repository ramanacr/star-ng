import { expect, Locator, Page, test } from '@playwright/test';
import { example, expectClose, openPage, px } from './support';

/**
 * Compact fields: the `--star-control-sm-*` custom properties make every control with `size="sm"`
 * 32px high (1px borders included). Example: Field and input, "Compact fields", which sets the
 * properties on a wrapper. With the properties removed (`initial`, the guaranteed-invalid value)
 * the same controls must keep the height that `sm` had before the properties existed.
 */

const PAGE = '/controls/field';
const HEADING = 'Field and input';
const EXAMPLE = 'Compact fields';
const TOKENS = [
  'padding-block',
  'padding-inline',
  'font-size',
  'line-height',
  'toggle-size',
  'icon-size',
  'min-height',
];

/** One control of the example: the box that has the borders, found by its host. */
interface Entry {
  name: string;
  host: string;
  /** The box with the border; the host itself for a native input. */
  box?: string;
}
const CONTROLS: Entry[] = [
  { name: 'partial date picker', host: 'star-partial-date-picker', box: '.star-date__control' },
  { name: 'number', host: 'star-input-number:not([showbuttons])', box: '.star-number__control' },
  { name: 'select', host: 'star-select', box: '.star-select__control' },
  {
    name: 'number with buttons',
    host: 'star-input-number[showbuttons]',
    box: '.star-number__control',
  },
  { name: 'autocomplete', host: 'star-autocomplete', box: '.star-select__control' },
  { name: 'time picker', host: 'star-time-picker', box: '.star-date__control' },
  { name: 'input', host: 'input[starInput]' },
  { name: 'textarea', host: 'textarea[starInput]' },
  { name: 'multi select', host: 'star-multi-select', box: '.star-select__control' },
  { name: 'cascade select', host: 'star-cascade-select', box: '.star-select__control' },
  { name: 'date picker', host: 'star-date-picker', box: '.star-date__control' },
  { name: 'input in an icon field', host: 'star-icon-field input[starInput]' },
];

const grid = (page: Page) => example(page, EXAMPLE).locator('.docs-form-grid');
const boxOf = (page: Page, entry: Entry): Locator => {
  const host = grid(page).locator(entry.host).first();
  return entry.box ? host.locator(entry.box).first() : host;
};
const height = async (locator: Locator) => px((await locator.boundingBox())!.height);

/** Removes the tokens from the wrapper, so the fallbacks (the look before the tokens) apply. */
async function withoutTokens(page: Page): Promise<void> {
  await grid(page).evaluate((element, names) => {
    for (const name of names) element.style.setProperty(`--star-control-sm-${name}`, 'initial');
  }, TOKENS);
}

async function open(page: Page): Promise<void> {
  await openPage(page, PAGE, HEADING);
  await expect(grid(page).locator('star-multi-select .star-chip').first()).toBeVisible();
}

test.describe('Compact fields', () => {
  for (const entry of CONTROLS) {
    test(`${entry.name} is 32px high with the tokens @cross-browser`, async ({ page }) => {
      await open(page);
      expect(await height(boxOf(page, entry))).toBe(32);
    });
  }

  test('the trailing buttons are 28px and fit inside the borders @cross-browser', async ({
    page,
  }) => {
    await open(page);
    let buttons = 0;
    const kinds: Record<string, number> = {};
    for (const entry of CONTROLS.filter((item) => item.box)) {
      const box = (await boxOf(page, entry).boundingBox())!;
      for (const button of await boxOf(page, entry)
        .locator(
          '[data-star-part="toggleButton"], [data-star-part="clearButton"], [data-star-part="stepButton"], [data-star-part="removeButton"]',
        )
        .all()) {
        if (!(await button.isVisible())) continue;
        const rect = (await button.boundingBox())!;
        buttons++;
        kinds[entry.name] = (kinds[entry.name] ?? 0) + 1;
        // `.star-chip__remove` is 24px by design; every other button is the toggle size.
        const isRemove = await button.evaluate((node) =>
          node.classList.contains('star-chip__remove'),
        );
        if (!isRemove) expect(px(rect.height), `${entry.name} button height`).toBe(28);
        if (!isRemove) expect(px(rect.width), `${entry.name} button width`).toBe(28);
        expect(rect.y, `${entry.name} button top`).toBeGreaterThanOrEqual(box.y + 1);
        expect(rect.y + rect.height, `${entry.name} button bottom`).toBeLessThanOrEqual(
          box.y + box.height - 1,
        );
      }
    }
    // Not vacuous: the clear and toggle buttons of the partial date picker, the two step buttons,
    // the dropdown button of the autocomplete, the toggles of the time and date pickers and the
    // remove button of the chip.
    expect(buttons).toBe(8);
    expect(kinds).toEqual({
      'partial date picker': 2,
      'number with buttons': 2,
      autocomplete: 1,
      'time picker': 1,
      'multi select': 1,
      'date picker': 1,
    });
  });

  test('a multi select with chips is 32px high and the chips fit inside it @cross-browser', async ({
    page,
  }) => {
    await open(page);
    const host = grid(page).locator('star-multi-select');
    // Wide enough for the chips to stay on one row.
    await host.evaluate((element) => ((element as HTMLElement).style.width = '24rem'));
    const control = host.locator('.star-select__control');
    expect(await height(control)).toBe(32);
    const box = (await control.boundingBox())!;
    const chips = await host.locator('.star-chip').all();
    expect(chips.length).toBeGreaterThan(0);
    for (const chip of chips) {
      const rect = (await chip.boundingBox())!;
      expect(rect.y).toBeGreaterThanOrEqual(box.y + 1);
      expect(rect.y + rect.height).toBeLessThanOrEqual(box.y + box.height - 1);
    }
  });

  test('the time input is as high as a text input in the same box @cross-browser', async ({
    page,
  }) => {
    await open(page);
    const picker = grid(page).locator('star-time-picker');
    const [time, text] = await picker.locator('.star-date__control').evaluate((control) => {
      // The same control with a text input: same classes, same styles.
      const copy = control.cloneNode(true) as HTMLElement;
      copy.querySelector('input')!.type = 'text';
      control.after(copy);
      const heights = [control, copy].map(
        (node) =>
          Math.round(node.querySelector('input')!.getBoundingClientRect().height * 100) / 100,
      );
      copy.remove();
      return heights;
    });
    expectClose(time, text, 'time input against a text input');
    expect(time).toBe(30);
  });

  test('the time input has the height of a text input at the medium size too @cross-browser', async ({
    page,
  }) => {
    await openPage(page, '/controls/time-picker', 'Time picker');
    const [time, text] = await page
      .locator('star-time-picker:not(.star-date--sm) .star-date__control')
      .first()
      .evaluate((control) => {
        const copy = control.cloneNode(true) as HTMLElement;
        copy.querySelector('input')!.type = 'text';
        control.after(copy);
        const heights = [control, copy].map(
          (node) =>
            Math.round(node.querySelector('input')!.getBoundingClientRect().height * 100) / 100,
        );
        copy.remove();
        return heights;
      });
    expectClose(time, text, 'time input against a text input');
  });

  test('right-to-left: the same heights, the gutter and the icon move to the right', async ({
    page,
  }) => {
    await open(page);
    await page.evaluate(() => document.documentElement.setAttribute('dir', 'rtl'));
    for (const entry of CONTROLS) {
      expect(await height(boxOf(page, entry)), entry.name).toBe(32);
    }
    const input = grid(page).locator('input[starInput]').first();
    expect(await input.evaluate((node) => getComputedStyle(node).paddingRight)).toBe('10px');
    // The icon of the icon field sits 10px from the right edge of its input.
    const field = grid(page).locator('star-icon-field');
    const inputBox = (await field.locator('input').boundingBox())!;
    const iconBox = (await field.locator('.star-icon-field__icon').boundingBox())!;
    expect(Math.round(inputBox.x + inputBox.width - (iconBox.x + iconBox.width))).toBe(10);
  });

  test('forced colors: the same heights', async ({ page }) => {
    await page.emulateMedia({ forcedColors: 'active' });
    await open(page);
    for (const entry of CONTROLS) {
      expect(await height(boxOf(page, entry)), entry.name).toBe(32);
    }
  });

  test('the icon and the text gutter of an icon field follow the tokens', async ({ page }) => {
    await open(page);
    const field = grid(page).locator('star-icon-field');
    const input = field.locator('input');
    const icon = field.locator('.star-icon-field__icon');
    // 10px gutter + 14px icon + 8px space.
    expect(await input.evaluate((node) => getComputedStyle(node).paddingLeft)).toBe('32px');
    expect(await icon.evaluate((node) => getComputedStyle(node).fontSize)).toBe('14px');
    const inputBox = (await input.boundingBox())!;
    const iconBox = (await icon.boundingBox())!;
    expect(Math.round(iconBox.x - inputBox.x)).toBe(10);
  });

  test.describe('without the tokens, sm keeps its look', () => {
    // The sizes of `sm` before the tokens: 2 x 1px border + 2 x 0.5rem padding + a 22px line.
    // The number field had no `sm` before, so it shows the new `sm`, which matches the others.
    const BEFORE: Record<string, number> = {
      'partial date picker': 40,
      number: 40,
      select: 40,
      'number with buttons': 40,
      autocomplete: 40,
      // The time input was 2px taller than a text input; now it is as high as the date picker.
      'time picker': 40,
      input: 40,
      // The textarea keeps its 5.5rem minimum.
      textarea: 88,
      // Chips, not the line of text, set the height of a multi select: 2 + 2 x 8 + 14.
      'multi select': 32,
      'date picker': 40,
      'input in an icon field': 40,
    };

    for (const [name, expected] of Object.entries(BEFORE)) {
      test(`${name} is ${expected}px @cross-browser`, async ({ page }) => {
        await open(page);
        await withoutTokens(page);
        const entry = CONTROLS.find((item) => item.name === name)!;
        expect(await height(boxOf(page, entry))).toBe(expected);
      });
    }

    test('the cascade select takes the line height of the page, as a text input (#203)', async ({
      page,
    }) => {
      await open(page);
      await withoutTokens(page);
      const entry = CONTROLS.find((item) => item.name === 'cascade select')!;
      // 2px border + 16px padding + the 22px line of the page. Its native button had the
      // `line-height: normal` of the browser (34px) before #203.
      expect(await height(boxOf(page, entry))).toBe(40);
    });

    test('the buttons keep their sizes: date toggle 36px, number step 32px, clear 24px', async ({
      page,
    }) => {
      await open(page);
      await withoutTokens(page);
      const size = async (selector: string) =>
        px((await grid(page).locator(selector).first().boundingBox())!.height);
      expect(await size('star-date-picker .star-date__toggle')).toBe(36);
      expect(await size('.star-number__btn')).toBe(32);
      expect(await size('star-autocomplete .star-select__icon-btn')).toBe(24);
    });

    test('the sm font size and padding are those of sm before the tokens', async ({ page }) => {
      await open(page);
      await withoutTokens(page);
      const style = await grid(page)
        .locator('input[starInput]')
        .first()
        .evaluate((node) => {
          const computed = getComputedStyle(node);
          return [
            computed.paddingTop,
            computed.paddingLeft,
            computed.fontSize,
            computed.lineHeight,
          ];
        });
      const body = await page.evaluate(() => getComputedStyle(document.body).lineHeight);
      expect(style).toEqual(['8px', '12px', '13px', body]);
    });
  });

  // #229: a small field had a fixed radius (`--star-radius-md`), so a theme that set
  // `--star-input-radius` changed only the default size.
  test('every small field follows the input radius, and its own token wins @cross-browser', async ({
    page,
  }) => {
    await open(page);
    const radii = async () => {
      const out: Record<string, string> = {};
      for (const entry of CONTROLS) {
        out[entry.name] = await boxOf(page, entry).evaluate(
          (node) => getComputedStyle(node).borderTopLeftRadius,
        );
      }
      return out;
    };
    const every = (value: string) =>
      Object.fromEntries(CONTROLS.map((entry) => [entry.name, value]));
    // The default radius is unchanged: `--star-input-radius` is `--star-radius-md`, 8px.
    expect(await radii()).toEqual(every('8px'));
    await grid(page).evaluate((element) => element.style.setProperty('--star-input-radius', '3px'));
    expect(await radii()).toEqual(every('3px'));
    await grid(page).evaluate((element) =>
      element.style.setProperty('--star-control-sm-radius', '5px'),
    );
    expect(await radii()).toEqual(every('5px'));
  });
});
