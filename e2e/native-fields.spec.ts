import { expect, Page, test } from '@playwright/test';
import { example, openPage } from './support';

/**
 * Text boxes of the fields in the browser (#203, #208). jsdom has no layout, so the heights and the
 * borders are measured here, on the docs pages. Values are rounded to 1/100 px: Firefox and
 * WebKit report sub-pixel heights such as 44.000004.
 */

/** Rounds to 1/100 px. */
const px = (value: number) => Math.round(value * 100) / 100;

/** The native types that `starInput` styles as a text box. */
const TYPES = [
  'text',
  'email',
  'password',
  'search',
  'tel',
  'url',
  'number',
  'date',
  'time',
  'datetime-local',
  'month',
  'week',
  'file',
] as const;

/** Adds one input of each type and a native select at each size to the main area. */
async function addMatrix(page: Page): Promise<void> {
  await page.locator('#main').evaluate((main, types) => {
    const box = document.createElement('div');
    box.id = 'native-matrix';
    for (const size of ['sm', 'md', 'lg']) {
      const sizeClass = size === 'md' ? '' : ` star-input--${size}`;
      for (const type of types) {
        const input = document.createElement('input');
        input.type = type;
        input.className = `star-input${sizeClass}`;
        input.dataset['size'] = size;
        input.dataset['type'] = type;
        input.setAttribute('aria-label', `${type} ${size}`);
        if (type === 'number') input.value = '1234';
        box.append(input);
      }
      const select = document.createElement('select');
      select.className = `star-input${sizeClass}`;
      select.dataset['size'] = size;
      select.dataset['type'] = 'select';
      select.setAttribute('aria-label', `select ${size}`);
      select.append(new Option('One'), new Option('Two'));
      box.append(select);
    }
    main.prepend(box);
  }, TYPES);
}

/** The heights of the matrix: size -> type -> height. */
async function heights(page: Page): Promise<Record<string, Record<string, number>>> {
  const rows = await page
    .locator('#native-matrix [data-type]')
    .evaluateAll((nodes) =>
      nodes.map((node) => [
        (node as HTMLElement).dataset['size']!,
        (node as HTMLElement).dataset['type']!,
        node.getBoundingClientRect().height,
      ]),
    );
  const out: Record<string, Record<string, number>> = {};
  for (const [size, type, height] of rows) {
    (out[size as string] ??= {})[type as string] = px(height as number);
  }
  return out;
}

test.describe('native text boxes (#203)', () => {
  test('every native type and a native select are as high as a text input @cross-browser', async ({
    page,
  }) => {
    await openPage(page, '/controls/field', 'Field and input');
    await addMatrix(page);
    const all = await heights(page);
    for (const [size, row] of Object.entries(all)) {
      const text = row['text'];
      expect(text, size).toBeGreaterThan(30);
      for (const [type, height] of Object.entries(row)) {
        // Within half a pixel: a browser may round the line box of a native part.
        expect(
          Math.abs(height - text),
          `${type} at ${size}: ${height} against ${text}`,
        ).toBeLessThan(0.5);
      }
    }
  });

  test('a number input shows its digits without spin buttons, and a search has no native clear', async ({
    page,
  }) => {
    await openPage(page, '/controls/field', 'Field and input');
    await addMatrix(page);
    const number = page.locator('#native-matrix input[type=number][data-size=md]');
    expect(await number.evaluate((node) => getComputedStyle(node).appearance)).toBe('textfield');
    const search = page.locator('#native-matrix input[type=search][data-size=md]');
    expect(await search.evaluate((node) => getComputedStyle(node).appearance)).toBe('textfield');
  });

  test('the jump input of the paginator has no spin buttons, so its digits have the room', async ({
    page,
  }) => {
    await openPage(page, '/controls/paginator', 'Paginator');
    const jump = page.locator('#main .star-paginator__jump').first();
    await jump.fill('1234');
    // With `appearance: textfield` the browsers draw no spin buttons over the digits.
    expect(await jump.evaluate((node) => getComputedStyle(node).appearance)).toBe('textfield');
    expect(await jump.evaluate((node) => node.scrollWidth <= node.clientWidth)).toBe(true);
  });

  test('the native triggers of the select family are as high as a select @cross-browser', async ({
    page,
  }) => {
    const control = (selector: string) =>
      page
        .locator('#main')
        .locator(selector)
        .first()
        .evaluate((node) => {
          const box = node.querySelector('.star-select__control')!;
          const trigger = node.querySelector('.star-select__trigger')!;
          return {
            height: box.getBoundingClientRect().height,
            lineHeight: getComputedStyle(trigger).lineHeight,
            parentLineHeight: getComputedStyle(node).lineHeight,
            font: getComputedStyle(trigger).fontFamily,
            parentFont: getComputedStyle(node).fontFamily,
          };
        });
    await openPage(page, '/controls/select', 'Select');
    const reference = await control('star-select:not(.star-select--sm)');
    const editable = await example(page, 'Editable')
      .locator('star-select')
      .first()
      .evaluate(
        (node) => node.querySelector('.star-select__control')!.getBoundingClientRect().height,
      );
    expect(px(editable)).toBe(px(reference.height));
    for (const [path, heading, selector] of [
      ['/controls/cascade-select', 'Cascade select', 'star-cascade-select:not(.star-select--sm)'],
      ['/controls/tree-select', 'Tree select', 'star-tree-select'],
      ['/controls/multi-column-combobox', 'Multi-column combobox', 'star-multi-column-combobox'],
    ] as const) {
      await openPage(page, path, heading);
      const own = await control(selector);
      expect(px(own.height), path).toBe(px(reference.height));
      expect(own.lineHeight, path).toBe(own.parentLineHeight);
      expect(own.font, path).toBe(own.parentFont);
    }
  });
});

test.describe('filled variant of the text-like controls (#208)', () => {
  /** The look of the box of a control: the borders and the background. */
  const look = (page: Page, host: string, box: string) =>
    page
      .locator('#main')
      .locator(host)
      .first()
      .evaluate((node, box) => {
        const element = (node.matches(box) ? node : node.querySelector(box))!;
        const style = getComputedStyle(element);
        return {
          top: style.borderTopColor,
          start: style.borderLeftColor,
          bottom: style.borderBottomColor,
          width: style.borderBottomWidth,
          background: style.backgroundColor,
        };
      }, box);

  /** The color of `--star-border-strong`, resolved on the main area. */
  const strong = (page: Page) =>
    page.locator('#main').evaluate((main) => {
      const probe = document.createElement('span');
      probe.style.color = 'var(--star-border-strong)';
      main.append(probe);
      const color = getComputedStyle(probe).color;
      probe.remove();
      return color;
    });

  test('the filled examples of the configuration guide share one look', async ({ page }) => {
    await openPage(page, '/guides/configuration', 'Configuration');
    const live = example(page, 'Filled input');
    const looks = await Promise.all(
      [
        ['input.star-input', 'input'],
        ['star-select', '.star-select__control'],
        ['star-input-number', '.star-number__control'],
      ].map(([host, box]) =>
        live
          .locator(host)
          .first()
          .evaluate((node, box) => {
            const element = (node.matches(box) ? node : node.querySelector(box))!;
            const style = getComputedStyle(element);
            return [style.borderTopColor, style.borderBottomColor, style.backgroundColor].join(
              ' / ',
            );
          }, box),
      ),
    );
    expect(new Set(looks).size, looks.join('\n')).toBe(1);
  });

  for (const [path, heading, host, box, filled] of [
    ['/controls/select', 'Select', 'star-select', '.star-select__control', 'star-select--filled'],
    [
      '/controls/multi-select',
      'Multi-select',
      'star-multi-select',
      '.star-select__control',
      'star-select--filled',
    ],
    [
      '/controls/cascade-select',
      'Cascade select',
      'star-cascade-select',
      '.star-select__control',
      'star-select--filled',
    ],
    [
      '/controls/tree-select',
      'Tree select',
      'star-tree-select',
      '.star-select__control',
      'star-select--filled',
    ],
    [
      '/controls/autocomplete',
      'Autocomplete',
      'star-autocomplete',
      '.star-select__control',
      'star-select--filled',
    ],
    [
      '/controls/multi-column-combobox',
      'Multi-column combobox',
      'star-multi-column-combobox',
      '.star-select__control',
      'star-select--filled',
    ],
    [
      '/controls/input-tags',
      'Tags field',
      'star-input-tags',
      '.star-select__control',
      'star-select--filled',
    ],
    [
      '/controls/date-picker',
      'Date picker',
      'star-date-picker',
      '.star-date__control',
      'star-date--filled',
    ],
    [
      '/controls/time-picker',
      'Time picker',
      'star-time-picker',
      '.star-date__control',
      'star-date--filled',
    ],
    [
      '/controls/password',
      'Password',
      'star-password',
      '.star-password__control',
      'star-password--filled',
    ],
    [
      '/controls/input-otp',
      'One-time code',
      'star-input-otp',
      '.star-otp__box',
      'star-otp--filled',
    ],
  ] as const) {
    test(`${host}: the filled class draws a line at the end of the block`, async ({ page }) => {
      await openPage(page, path, heading);
      // The borders have a color transition: read the end values.
      await page.addStyleTag({ content: '* { transition: none !important; }' });
      const before = await look(page, host, box);
      await page
        .locator('#main')
        .locator(host)
        .first()
        .evaluate((node, filled) => node.classList.add(filled), filled);
      const after = await look(page, host, box);
      expect(after.top).toBe('rgba(0, 0, 0, 0)');
      expect(after.start).toBe('rgba(0, 0, 0, 0)');
      expect(after.bottom).toBe(await strong(page));
      expect(after.width).toBe(before.width);
      expect(after.background).toBe(before.background);
    });
  }
});

test.describe('date and time pickers', () => {
  /** Rounds to 1/100 px; `+ 0` turns -0 into 0. */
  const round = (value: number) => Math.round(value * 100) / 100 + 0;

  for (const [path, heading, host] of [
    ['/controls/date-picker', 'Date picker', 'star-date-picker'],
    ['/controls/time-picker', 'Time picker', 'star-time-picker'],
  ] as const) {
    test(`a ${host} is as high as a text input at sm and md @cross-browser`, async ({ page }) => {
      await openPage(page, path, heading);
      // Text inputs of each size next to the examples, with the font of the page.
      await page.locator('#main').evaluate((main) => {
        for (const size of ['sm', 'md']) {
          const input = document.createElement('input');
          input.className = size === 'md' ? 'star-input' : 'star-input star-input--sm';
          input.dataset['size'] = size;
          input.setAttribute('aria-label', `text ${size}`);
          main.prepend(input);
        }
      });
      const heights = await page.locator('#main').evaluate((main, host) => {
        const out: Record<string, { input: number; picker: number }> = {};
        for (const size of ['sm', 'md']) {
          const input = main.querySelector<HTMLElement>(`input[data-size="${size}"]`)!;
          const picker = [...main.querySelectorAll<HTMLElement>(`${host}:not(.star-date--range)`)]
            .filter((node) => node.classList.contains('star-date--sm') === (size === 'sm'))
            .map((node) => node.querySelector('.star-date__control')!)[0];
          out[size] = {
            input: input.getBoundingClientRect().height,
            picker: picker.getBoundingClientRect().height,
          };
        }
        return out;
      }, host);
      for (const [size, { input, picker }] of Object.entries(heights)) {
        expect(round(input), size).toBeGreaterThan(30);
        expect(
          Math.abs(round(picker) - round(input)),
          `${host} at ${size}: ${round(picker)} against ${round(input)}`,
        ).toBeLessThanOrEqual(0.5);
      }
    });
  }
});
