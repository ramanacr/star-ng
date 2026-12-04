import { expect, test } from '@playwright/test';
import { openPage } from './support';

/**
 * In forced colors the browser drops every box shadow, so a focus ring drawn with one vanishes
 * (#217). Each control below draws its ring with a box shadow; with forced colors emulated, the
 * focused control (or the frame that shows its focus) must have a painted outline: a style, a
 * width and a color that is not transparent. `tools/focus-rings.test.mjs` checks every focus rule
 * of the CSS; this test checks that the browser paints the outline.
 */
const CASES: readonly {
  path: string;
  heading: string;
  /** The element that takes the focus. */
  focus: string;
  /** The element that shows the focus: the focused one, or its closest ancestor of this class. */
  ring?: string;
}[] = [
  { path: '/controls/button', heading: 'Button', focus: '.star-btn' },
  {
    path: '/controls/input-number',
    heading: 'Input number',
    focus: 'input',
    ring: '.star-number__control',
  },
  {
    path: '/controls/password',
    heading: 'Password',
    focus: 'input',
    ring: '.star-password__control',
  },
  {
    path: '/controls/select',
    heading: 'Select',
    focus: '.star-select__trigger',
    ring: '.star-select__control',
  },
  {
    path: '/controls/autocomplete',
    heading: 'Autocomplete',
    focus: 'input',
    ring: '.star-ac__control',
  },
  {
    path: '/controls/date-picker',
    heading: 'Date picker',
    focus: 'input',
    ring: '.star-date__control',
  },
  { path: '/controls/checkbox', heading: 'Checkbox', focus: 'input', ring: '.star-check' },
  {
    path: '/controls/toggle-switch',
    heading: 'Toggle switch',
    focus: 'input',
    ring: '.star-switch',
  },
  {
    path: '/controls/listbox',
    heading: 'Listbox',
    focus: '.star-listbox',
    ring: '.star-listbox-box',
  },
  { path: '/controls/slider', heading: 'Slider', focus: '.star-slider__input' },
  { path: '/controls/knob', heading: 'Knob', focus: '.star-knob svg' },
  { path: '/controls/tree', heading: 'Tree', focus: '.star-tree__item' },
  {
    path: '/controls/paginator',
    heading: 'Paginator',
    focus: '.star-paginator__btn:not(:disabled)',
  },
  { path: '/controls/calendar', heading: 'Calendar', focus: '.star-calendar__day[tabindex="0"]' },
  { path: '/controls/panel', heading: 'Panel', focus: '.star-panel-box__header-toggle' },
  {
    path: '/controls/scheduler',
    heading: 'Scheduler',
    focus: '.star-scheduler__cell[tabindex="0"]',
  },
];

for (const item of CASES) {
  test(`forced colors: ${item.heading} shows the focus with an outline`, async ({
    page,
    browserName,
  }) => {
    test.skip(browserName === 'webkit', 'WebKit has no forced colors mode');
    await page.emulateMedia({ forcedColors: 'active' });
    await openPage(page, item.path, item.heading);
    const target = page.locator(`#main .docs-example__live ${item.focus}`).first();
    await target.scrollIntoViewIfNeeded();
    // A key press first: the focus that follows counts as keyboard focus (`:focus-visible`).
    await page.keyboard.press('Shift');
    await target.focus();
    const ring = await target.evaluate((node, ringClass) => {
      const shown = (ringClass ? node.closest(ringClass) : node) ?? node;
      // For a box (checkbox, switch), the ring is on the box after the input.
      const box = ringClass && !shown.contains(node) ? node : shown;
      const owner = box.matches('.star-check, .star-switch')
        ? (box.querySelector('.star-check__box, .star-switch__track') as Element)
        : box;
      const style = getComputedStyle(owner);
      return {
        focused: node.matches(':focus-visible'),
        style: style.outlineStyle,
        width: parseFloat(style.outlineWidth),
        color: style.outlineColor,
      };
    }, item.ring ?? null);
    expect(ring.focused).toBe(true);
    expect(ring.style).not.toBe('none');
    expect(ring.width).toBeGreaterThan(0);
    expect(ring.color).not.toMatch(/^(transparent|rgba\(\d+, \d+, \d+, 0\))$/);
  });
}
