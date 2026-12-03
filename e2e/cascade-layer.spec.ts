import { expect, Page, test } from '@playwright/test';
import { example, openPage } from './support';

/**
 * The library CSS is in the cascade layer `starng` (#210): a rule of the application outside a
 * layer wins over every library rule, whatever the order of the stylesheets and the specificity of
 * the selectors. Each test puts an application rule of LOWER specificity than the library rule
 * BEFORE every stylesheet of the page (the first child of `<head>`), where it lost before.
 */

/** Adds a stylesheet as the first child of `<head>`: before the library CSS in the cascade. */
async function firstStylesheet(page: Page, css: string): Promise<void> {
  await page.evaluate((text) => {
    const style = document.createElement('style');
    style.textContent = text;
    document.head.prepend(style);
  }, css);
  expect(
    await page.evaluate(() => document.styleSheets[0]?.ownerNode === document.head.firstChild),
  ).toBe(true);
}

test.describe('the library CSS is in the cascade layer starng', () => {
  test.beforeEach(async ({ page }) => {
    await openPage(page, '/controls/button', 'Button');
  });

  test('the layer is declared, and the library rules are in it', async ({ page }) => {
    const layers = await page.evaluate(() => {
      const names: string[] = [];
      for (const sheet of Array.from(document.styleSheets)) {
        for (const rule of Array.from(sheet.cssRules)) {
          if (rule instanceof CSSLayerStatementRule) names.push(...rule.nameList);
          if (rule instanceof CSSLayerBlockRule) names.push(rule.name);
        }
      }
      return [...new Set(names)];
    });
    expect(layers).toContain('starng');
  });

  test('an application rule of lower specificity, loaded first, wins over a control rule', async ({
    page,
  }) => {
    const button = example(page, 'Sizes').locator('button.star-btn.star-btn--md').first();
    await expect(button).toBeVisible();
    await expect(button).not.toHaveCSS('padding-inline-start', '23px');
    await expect(button).not.toHaveCSS('color', 'rgb(1, 2, 3)');
    // `button` (0,0,1) against `.star-btn--md` and `.star-btn--primary` (0,1,0). The color has a
    // transition: `toHaveCSS` waits for its end.
    await firstStylesheet(page, 'button { padding-inline-start: 23px; color: rgb(1, 2, 3); }');
    await expect(button).toHaveCSS('padding-inline-start', '23px');
    await expect(button).toHaveCSS('color', 'rgb(1, 2, 3)');
  });

  test('an application rule wins over the component styles of a control', async ({ page }) => {
    // `star-button` (0,0,1) against the host rule of the button component (`:host`, emulated
    // as an attribute: 0,1,0), which Angular adds to the page after every global stylesheet. The
    // live area is a flex container, so `inline-flex` computes to `flex` and `inline-block` to
    // `block`.
    const host = example(page, 'Sizes').locator('star-button').first();
    await expect(host).toHaveCSS('display', 'flex');
    await firstStylesheet(page, 'star-button { display: inline-block; }');
    await expect(host).toHaveCSS('display', 'block');
  });

  test('a theme in the layer after the library wins by order, and the application over it', async ({
    page,
  }) => {
    // A generated theme (`themes/glass.css`, `starThemeCss`) is in the layer `starng`, after the
    // control rules: with the same specificity it wins by order, as before the layer.
    const button = example(page, 'Sizes').locator('button.star-btn.star-btn--md').first();
    await page.addStyleTag({
      content: '@layer starng { .star-btn--md { padding-inline-start: 31px; } }',
    });
    await expect(button).toHaveCSS('padding-inline-start', '31px');
    await firstStylesheet(page, 'button { padding-inline-start: 23px; }');
    await expect(button).toHaveCSS('padding-inline-start', '23px');
  });

  test('an application rule wins over a token rule of the library', async ({ page }) => {
    // `html` (0,0,1) against `:root` (0,1,0) of the library tokens.
    await firstStylesheet(page, 'html { --star-primary: rgb(4, 5, 6); }');
    expect(
      await page.evaluate(() =>
        getComputedStyle(document.documentElement).getPropertyValue('--star-primary').trim(),
      ),
    ).toBe('rgb(4, 5, 6)');
  });
});
