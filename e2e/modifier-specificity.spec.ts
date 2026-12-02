import { expect, test } from '@playwright/test';
import { openPage, px } from './support';

/**
 * A modifier that must win over another modifier of the same element wins by specificity, not by
 * source order (#211): a theme rule in the cascade layer of the library (`@layer starng`, where the
 * generated themes are), loaded after it, on the size or tone class does not undo it. Each test
 * adds such a rule to the page and reads the computed style of the element with both classes.
 * `tools/modifier-specificity.test.mjs` checks every pair in the CSS. A rule outside a layer wins
 * over every library rule (#210): the last check of each test.
 */

test('a dot badge keeps its size under a theme rule on the size classes', async ({ page }) => {
  await openPage(page, '/controls/badge', 'Badge');
  const rule =
    '.star-badge--sm, .star-badge--md, .star-badge--lg { min-width: 40px; height: 40px; }';
  await page.addStyleTag({ content: `@layer starng { ${rule} }` });
  const dot = page.locator('#main .star-badge--dot').first();
  const count = page.locator('#main .star-badge--md:not(.star-badge--dot)').first();
  const box = await dot.evaluate((node) => {
    const style = getComputedStyle(node);
    return { width: parseFloat(style.width), height: parseFloat(style.height) };
  });
  expect({ width: px(box.width), height: px(box.height) }).toEqual({ width: 8, height: 8 });
  // The theme rule itself applies: a count badge takes it.
  expect(px(await count.evaluate((node) => parseFloat(getComputedStyle(node).height)))).toBe(40);
  // Outside a layer, the rule of the application wins over the dot rule too.
  await page.addStyleTag({ content: rule });
  expect(px(await dot.evaluate((node) => parseFloat(getComputedStyle(node).height)))).toBe(40);
});

test('an invalid chip keeps its fill under a theme rule on the tone and size classes', async ({
  page,
}) => {
  await openPage(page, '/controls/input-tags', 'Tags field');
  const chip = page.locator('#main .star-chip--invalid').first();
  await expect(chip).toBeVisible();
  const before = await chip.evaluate((node) => getComputedStyle(node).backgroundColor);
  const rule =
    '.star-chip--sm, .star-chip--tone, .star-chip--neutral, .star-chip--primary { background: rgb(1, 2, 3); }';
  await page.addStyleTag({ content: `@layer starng { ${rule} }` });
  const after = await chip.evaluate((node) => getComputedStyle(node).backgroundColor);
  expect(after).toBe(before);
  expect(after).not.toBe('rgb(1, 2, 3)');
  // Outside a layer, the rule of the application wins over the invalid fill too.
  await page.addStyleTag({ content: rule });
  await expect(chip).toHaveCSS('background-color', 'rgb(1, 2, 3)');
});
