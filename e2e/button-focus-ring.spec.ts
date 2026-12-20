import { expect, test } from '@playwright/test';
import { openPage } from './support';

/**
 * Every appearance of a button shows the keyboard focus ring (#326, WCAG 2.4.7). A later
 * `box-shadow: none` of the outlined, text and link appearances once beat `:focus-visible`.
 */
const CASES = [
  {
    name: 'filled',
    selector: '.star-btn:not(.star-btn--outlined, .star-btn--text, .star-btn--link)',
  },
  { name: 'outlined', selector: '.star-btn--outlined' },
  { name: 'text', selector: '.star-btn--text' },
  { name: 'link', selector: '.star-btn--link' },
  { name: 'raised', selector: '.star-btn--raised' },
] as const;

for (const item of CASES) {
  test(`button: ${item.name} shows the focus ring on keyboard focus`, async ({ page }) => {
    await openPage(page, '/controls/button', 'Button');
    const target = page
      .locator(`#main .docs-example__live ${item.selector}:not([disabled], [aria-disabled="true"])`)
      .first();
    await target.scrollIntoViewIfNeeded();
    // A key press first: the focus that follows counts as keyboard focus (`:focus-visible`).
    await page.keyboard.press('Shift');
    await target.focus();
    expect(await target.evaluate((node) => node.matches(':focus-visible'))).toBe(true);
    // The ring is the value of the token, as the browser computes it; the shadow of a button
    // transitions, so wait until it has arrived.
    const ring = await page.evaluate(() => {
      const probe = document.createElement('div');
      probe.style.boxShadow = 'var(--star-focus-ring)';
      document.body.append(probe);
      const value = getComputedStyle(probe).boxShadow;
      probe.remove();
      return value;
    });
    expect(ring).not.toBe('none');
    await expect.poll(() => target.evaluate((node) => getComputedStyle(node).boxShadow)).toBe(ring);
  });
}

test('button: a hovered secondary button keeps the focus ring on keyboard focus', async ({
  page,
}) => {
  await openPage(page, '/controls/button', 'Button');
  const target = page
    .locator(
      '#main .docs-example__live .star-btn--secondary:not(.star-btn--outlined, .star-btn--text, .star-btn--link, .star-btn--raised, [disabled], [aria-disabled="true"])',
    )
    .first();
  await target.scrollIntoViewIfNeeded();
  // The hover rule of `secondary` (`box-shadow`) must not replace the ring while the pointer stays.
  await target.hover();
  await page.keyboard.press('Shift');
  await target.focus();
  expect(await target.evaluate((node) => node.matches(':hover'))).toBe(true);
  expect(await target.evaluate((node) => node.matches(':focus-visible'))).toBe(true);
  const ring = await page.evaluate(() => {
    const probe = document.createElement('div');
    probe.style.boxShadow = 'var(--star-focus-ring)';
    document.body.append(probe);
    const value = getComputedStyle(probe).boxShadow;
    probe.remove();
    return value;
  });
  expect(ring).not.toBe('none');
  await expect.poll(() => target.evaluate((node) => getComputedStyle(node).boxShadow)).toBe(ring);
});
