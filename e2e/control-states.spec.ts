import { expect, Page, test } from '@playwright/test';
import { openPage } from './support';

/**
 * The shared states of the controls in the browser: one disabled opacity (#215), the state tokens
 * of the selection controls (#216) and the pressed state (#214). `tools/control-states.test.mjs`
 * checks the rules; here the computed styles show that the tokens reach the controls.
 */

/** A computed style of the first element of `selector` in the examples. */
async function style(page: Page, selector: string, property: string): Promise<string> {
  return page
    .locator(`#main .docs-example__live ${selector}`)
    .first()
    .evaluate((node, name) => getComputedStyle(node).getPropertyValue(name), property);
}

/** Sets custom properties on `<html>`, as a theme does. */
async function theme(page: Page, values: Record<string, string>): Promise<void> {
  await page.evaluate((entries) => {
    for (const [name, value] of Object.entries(entries)) {
      document.documentElement.style.setProperty(name, value);
    }
  }, values);
}

test('a disabled button and a disabled checkbox share one opacity, and the tokens set it', async ({
  page,
}) => {
  await openPage(page, '/controls/button', 'Button');
  expect(await style(page, '.star-btn:disabled', 'opacity')).toBe('0.5');
  await theme(page, { '--star-state-disabled-opacity': '0.3' });
  expect(await style(page, '.star-btn:disabled', 'opacity')).toBe('0.3');
  await theme(page, { '--star-button-disabled-opacity': '0.7' });
  expect(await style(page, '.star-btn:disabled', 'opacity')).toBe('0.7');

  await openPage(page, '/controls/checkbox', 'Checkbox');
  expect(await style(page, '.star-check--disabled', 'opacity')).toBe('0.5');
});

test('forced colors give a disabled checkbox GrayText', async ({ page }) => {
  await page.emulateMedia({ forcedColors: 'active' });
  await openPage(page, '/controls/checkbox', 'Checkbox');
  const gray = await page.evaluate(() => {
    const probe = document.createElement('span');
    probe.style.color = 'GrayText';
    document.body.append(probe);
    const value = getComputedStyle(probe).color;
    probe.remove();
    return value;
  });
  expect(await style(page, '.star-check--disabled', 'color')).toBe(gray);
});

test('the shared selected tokens reach the list box and the tree, a control token wins', async ({
  page,
}) => {
  await openPage(page, '/controls/listbox', 'Listbox');
  const option = '.star-listbox__option--selected';
  const before = await style(page, option, 'background-color');
  await theme(page, {
    '--star-state-selected-bg': 'rgb(1, 2, 3)',
    '--star-state-selected-color': 'rgb(250, 250, 250)',
  });
  expect(before).not.toBe('rgb(1, 2, 3)');
  expect(await style(page, option, 'background-color')).toBe('rgb(1, 2, 3)');
  expect(await style(page, option, 'color')).toBe('rgb(250, 250, 250)');
  await theme(page, { '--star-listbox-option-selected-bg': 'rgb(4, 5, 6)' });
  expect(await style(page, option, 'background-color')).toBe('rgb(4, 5, 6)');

  await openPage(page, '/controls/tabs', 'Tabs');
  const tab = '.star-tabs__tab--active';
  const color = await style(page, tab, 'color');
  // The tabs mark the selected tab with a color only: the shared text color does not reach them.
  await theme(page, { '--star-state-selected-color': 'rgb(250, 250, 250)' });
  expect(await style(page, tab, 'color')).toBe(color);
});

test('a pressed button is smaller and a pressed menu item darker, while the pointer is down', async ({
  page,
}) => {
  await openPage(page, '/controls/button', 'Button');
  const button = page.locator('#main .docs-example__live .star-btn:not(:disabled)').first();
  await button.hover();
  await page.mouse.down();
  expect(await button.evaluate((node) => getComputedStyle(node).scale)).toBe('0.97');
  await page.mouse.up();
  expect(await button.evaluate((node) => getComputedStyle(node).scale)).toBe('none');

  await openPage(page, '/controls/panel-menu', 'Panel menu');
  const item = page
    .locator('#main .docs-example__live .star-panel-menu__item:not(.star-panel-menu__item--active)')
    .first();
  await item.hover();
  const hover = await item.evaluate((node) => getComputedStyle(node).backgroundColor);
  await page.mouse.down();
  const pressed = await item.evaluate((node) => getComputedStyle(node).backgroundColor);
  await page.mouse.up();
  expect(pressed).not.toBe(hover);
});

test('reduced motion keeps the size of a pressed button', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openPage(page, '/controls/button', 'Button');
  const button = page.locator('#main .docs-example__live .star-btn:not(:disabled)').first();
  await button.hover();
  await page.mouse.down();
  expect(await button.evaluate((node) => getComputedStyle(node).scale)).toBe('none');
  await page.mouse.up();
});
