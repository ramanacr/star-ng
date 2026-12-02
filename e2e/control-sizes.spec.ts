import { expect, Page, test } from '@playwright/test';
import { openPage } from './support';

/**
 * Sizes of the controls and their theming tokens, measured in the browser. jsdom has no layout, so
 * the sizes are read here, on the docs pages. Each test first checks the size of a control without
 * tokens (the look before the tokens), then sets the tokens on the main area and checks the new
 * size. The sizes are the computed width and height (not the bounding box), so the closed actions
 * of the speed dial (scaled to 0.6) and the hover scale of the dock do not change them. Sizes are
 * rounded to 1/100 px: Firefox reports values such as 32.000244 for a 32px box.
 */

/** Rounds to 1/100 px. */
// `+ 0` turns -0 (a tiny negative difference, rounded) into 0, which `toBe(0)` expects.
const px = (value: number) => Math.round(value * 100) / 100 + 0;

/** The computed width and height of the first element of `selector` in the main area. */
async function size(page: Page, selector: string, pseudo?: string) {
  const element = page.locator('#main').locator(selector).first();
  const raw = await element.evaluate((node, pseudo) => {
    const style = getComputedStyle(node, pseudo ?? null);
    return { width: parseFloat(style.width), height: parseFloat(style.height) };
  }, pseudo);
  return { width: px(raw.width), height: px(raw.height) };
}

/** A computed style of the first element of `selector` in the main area, in px. */
async function length(page: Page, selector: string, property: string): Promise<number> {
  const element = page.locator('#main').locator(selector).first();
  return px(
    await element.evaluate(
      (node, property) => parseFloat(getComputedStyle(node).getPropertyValue(property)),
      property,
    ),
  );
}

/** Sets tokens on the main area, as a wrapper of the application does, without transitions. */
async function tokens(page: Page, values: Record<string, string>): Promise<void> {
  await page.addStyleTag({ content: '#main * { transition: none !important; }' });
  await page.locator('#main').evaluate((main, values) => {
    for (const [name, value] of Object.entries(values)) main.style.setProperty(name, value);
  }, values);
}

const square = (side: number) => ({ width: side, height: side });

test.describe('control sizes', () => {
  test('checkbox: 20px, 16px at size sm, and the tokens @cross-browser', async ({ page }) => {
    await openPage(page, '/controls/checkbox', 'Checkbox');
    const md = '.star-check:not(.star-check--sm) .star-check__box';
    const sm = '.star-check--sm .star-check__box';
    expect(await size(page, md)).toEqual(square(20));
    expect(await size(page, sm)).toEqual(square(16));
    expect(await length(page, md, 'font-size')).toBe(12.8);
    await tokens(page, {
      '--star-checkbox-box-md': '24px',
      '--star-checkbox-box-sm': '14px',
      '--star-checkbox-icon-sm': '9px',
    });
    expect(await size(page, md)).toEqual(square(24));
    expect(await size(page, sm)).toEqual(square(14));
    expect(await length(page, sm, 'font-size')).toBe(9);
  });

  test('radio: 20px, 16px at size sm, the ring and the tokens @cross-browser', async ({ page }) => {
    await openPage(page, '/controls/radio', 'Radio');
    const md = '.star-radio:not(.star-radio--sm) .star-radio__dot';
    const sm = '.star-radio--sm .star-radio__dot';
    const mdOn = '.star-radio:not(.star-radio--sm) .star-radio__input:checked + .star-radio__dot';
    const smOn = '.star-radio--sm .star-radio__input:checked + .star-radio__dot';
    expect(await size(page, md)).toEqual(square(20));
    expect(await size(page, sm)).toEqual(square(16));
    expect(await length(page, mdOn, 'border-top-width')).toBe(6);
    expect(await length(page, smOn, 'border-top-width')).toBe(5);
    await tokens(page, {
      '--star-radio-box-md': '24px',
      '--star-radio-checked-border-md': '7px',
      '--star-radio-box-sm': '14px',
      '--star-radio-checked-border-sm': '4px',
    });
    expect(await size(page, md)).toEqual(square(24));
    expect(await size(page, sm)).toEqual(square(14));
    expect(await length(page, mdOn, 'border-top-width')).toBe(7);
    expect(await length(page, smOn, 'border-top-width')).toBe(4);
  });

  test('toggle switch: the track, the thumb and its travel follow the tokens @cross-browser', async ({
    page,
  }) => {
    await openPage(page, '/controls/toggle-switch', 'Toggle switch');
    await tokens(page, {});
    // The small switch of the page starts off.
    await page.getByRole('switch', { name: 'Compact rows' }).check();
    const on = ':has(.star-switch__input:checked)';
    const track = (size: 'md' | 'sm') =>
      `.star-switch${size === 'sm' ? '.star-switch--sm' : ':not(.star-switch--sm)'}${on} .star-switch__track`;
    /** The distance from the inline-start edge of the track to the checked thumb. */
    const travel = (size: 'md' | 'sm') =>
      page
        .locator('#main')
        .locator(track(size))
        .first()
        .evaluate((node) => {
          const thumb = node.querySelector('.star-switch__thumb')!.getBoundingClientRect();
          return Math.round((thumb.left - node.getBoundingClientRect().left) * 100) / 100 + 0;
        });
    expect(await size(page, track('md'))).toEqual({ width: 40, height: 24 });
    expect(await size(page, track('sm'))).toEqual({ width: 32, height: 20 });
    expect(await size(page, `${track('md')} .star-switch__thumb`)).toEqual(square(17));
    // The border (1px), the offset (3px) and the travel (16px, small 12px).
    expect(await travel('md')).toBe(20);
    expect(await travel('sm')).toBe(16);
    await tokens(page, {
      '--star-switch-track-width-md': '48px',
      '--star-switch-track-height-md': '26px',
      '--star-switch-thumb-md': '19px',
      '--star-switch-track-width-sm': '28px',
      '--star-switch-track-height-sm': '16px',
      '--star-switch-thumb-sm': '9px',
    });
    expect(await size(page, track('md'))).toEqual({ width: 48, height: 26 });
    expect(await size(page, `${track('md')} .star-switch__thumb`)).toEqual(square(19));
    expect(await size(page, track('sm'))).toEqual({ width: 28, height: 16 });
    expect(await travel('md')).toBe(4 + 22);
    expect(await travel('sm')).toBe(4 + 12);
  });

  /** One box per page: the selector, the size before the tokens, the tokens and the new size. */
  const BOXES: {
    path: string;
    heading: string;
    selector: string;
    before: { width: number; height: number };
    tokens: Record<string, string>;
    after: { width: number; height: number };
  }[] = [
    {
      path: '/controls/avatar',
      heading: 'Avatar',
      selector: '.star-avatar--md',
      before: square(40),
      tokens: { '--star-avatar-size-md': '44px' },
      after: square(44),
    },
    {
      path: '/controls/avatar',
      heading: 'Avatar',
      selector: '.star-avatar--xl',
      before: square(64),
      tokens: { '--star-avatar-size-xl': '72px' },
      after: square(72),
    },
    {
      path: '/controls/badge',
      heading: 'Badge',
      selector: '.star-badge--dot',
      before: square(8),
      tokens: { '--star-badge-dot-size': '10px' },
      after: square(10),
    },
    {
      path: '/controls/rating',
      heading: 'Rating',
      selector: '.star-rating__star',
      before: square(28),
      tokens: { '--star-rating-star-size': '24px' },
      after: square(24),
    },
    {
      path: '/controls/stepper',
      heading: 'Stepper',
      selector: '.star-stepper__number',
      before: square(32),
      tokens: { '--star-stepper-number-size': '28px' },
      after: square(28),
    },
    {
      path: '/controls/input-otp',
      heading: 'One-time code',
      selector: '.star-otp__box',
      before: { width: 44, height: 52 },
      tokens: { '--star-otp-box-width': '40px', '--star-otp-box-height': '48px' },
      after: { width: 40, height: 48 },
    },
    {
      path: '/controls/speed-dial',
      heading: 'Speed dial',
      selector: '.star-speed-dial__action',
      before: square(36),
      tokens: { '--star-speed-dial-action-size': '40px' },
      after: square(40),
    },
    {
      path: '/controls/dock',
      heading: 'Dock',
      selector: '.star-dock__item',
      before: square(44),
      tokens: { '--star-dock-item-size': '40px' },
      after: square(40),
    },
    {
      path: '/controls/scroll-top',
      heading: 'Scroll top',
      selector: '.star-scroll-top__btn',
      before: square(44),
      tokens: { '--star-scroll-top-size': '40px' },
      after: square(40),
    },
  ];
  for (const box of BOXES) {
    test(`${box.path}: ${box.selector} follows its token @cross-browser`, async ({ page }) => {
      await openPage(page, box.path, box.heading);
      expect(await size(page, box.selector)).toEqual(box.before);
      await tokens(page, box.tokens);
      expect(await size(page, box.selector)).toEqual(box.after);
    });
  }

  test('badge: the height of each size follows its token @cross-browser', async ({ page }) => {
    await openPage(page, '/controls/badge', 'Badge');
    const badge = (size: string) => `.star-badge--${size}:not(.star-badge--dot)`;
    const heights = async () =>
      Promise.all(['sm', 'md', 'lg'].map(async (s) => (await size(page, badge(s))).height));
    expect(await heights()).toEqual([18, 22, 28]);
    await tokens(page, {
      '--star-badge-size-sm': '16px',
      '--star-badge-size-md': '20px',
      '--star-badge-size-lg': '24px',
    });
    expect(await heights()).toEqual([16, 20, 24]);
  });

  test('paginator: the height of a page button follows its token @cross-browser', async ({
    page,
  }) => {
    await openPage(page, '/controls/paginator', 'Paginator');
    expect((await size(page, '.star-paginator__btn')).height).toBe(36);
    await tokens(page, { '--star-paginator-button-size': '32px' });
    expect((await size(page, '.star-paginator__btn')).height).toBe(32);
  });

  test('speed dial: the actions stay centred on the main button @cross-browser', async ({
    page,
  }) => {
    await openPage(page, '/controls/speed-dial', 'Speed dial');
    const dial = page.locator('#main .star-speed-dial--up:not(.star-speed-dial--sm)').first();
    /** The horizontal centre of the main button minus the centre of the first action. */
    const offset = () =>
      dial.evaluate((node) => {
        const center = (element: Element) => {
          const box = element.getBoundingClientRect();
          return box.left + box.width / 2;
        };
        const fab = node.querySelector('.star-speed-dial__fab')!;
        const action = node.querySelector('.star-speed-dial__list li')!;
        // `+ 0`: a tiny negative difference rounds to -0, which `toBe(0)` rejects.
        return Math.round((center(fab) - center(action)) * 100) / 100 + 0;
      });
    expect(
      (await size(page, '.star-speed-dial:not(.star-speed-dial--sm) .star-speed-dial__fab')).width,
    ).toBe(48);
    expect(await offset()).toBe(0);
    await tokens(page, {
      '--star-speed-dial-button-size-md': '56px',
      '--star-speed-dial-action-size': '40px',
    });
    expect(
      (await size(page, '.star-speed-dial:not(.star-speed-dial--sm) .star-speed-dial__fab')).width,
    ).toBe(56);
    expect(await offset()).toBe(0);
  });

  test('progress bar: the height of each size follows its token @cross-browser', async ({
    page,
  }) => {
    await openPage(page, '/controls/progress-bar', 'Progress bar');
    const md = '.star-progress:not(.star-progress--thin) .star-progress__track';
    const sm = '.star-progress--thin .star-progress__track';
    expect([(await size(page, md)).height, (await size(page, sm)).height]).toEqual([8, 4]);
    await tokens(page, {
      '--star-progress-bar-height-md': '6px',
      '--star-progress-bar-height-sm': '2px',
    });
    expect([(await size(page, md)).height, (await size(page, sm)).height]).toEqual([6, 2]);
  });

  test('slider: the thickness of the range track follows its token @cross-browser', async ({
    page,
  }) => {
    await openPage(page, '/controls/slider', 'Slider');
    expect((await size(page, '.star-slider__track', '::before')).height).toBe(6);
    await tokens(page, { '--star-slider-track-size': '4px' });
    expect((await size(page, '.star-slider__track', '::before')).height).toBe(4);
  });

  test('table: the padding of the cells follows the density tokens @cross-browser', async ({
    page,
  }) => {
    await openPage(page, '/controls/table', 'Table');
    const cell = '.star-table:not(.star-table--sm) td';
    expect(await length(page, cell, 'padding-top')).toBe(14);
    expect(await length(page, cell, 'padding-inline-start')).toBe(16);
    await tokens(page, {
      '--star-table-cell-padding-block-md': '6px',
      '--star-table-cell-padding-inline-md': '10px',
    });
    expect(await length(page, cell, 'padding-top')).toBe(6);
    expect(await length(page, cell, 'padding-inline-start')).toBe(10);
  });
});
