import AxeBuilder from '@axe-core/playwright';
import { expect, Page, test } from '@playwright/test';
import { example, openPage } from './support';

/**
 * Issue #222: radios in the rows of a table, linked to one `star-radio-group` with `group`. The
 * example "Linked radios in a table" of the Radio page has three rows (Contract, Invoice, Floor
 * plan) and a "Primary" column; Invoice is selected at rest. The unit tests
 * (`radio/radio-link.spec.ts`) cover the registry and the forms; this file covers the real keys,
 * the tab order, the focus (the label of the `star-field` around the group calls `focus()`) and the
 * accessibility tree.
 */

const live = (page: Page) => example(page, 'Linked radios in a table');
const radio = (page: Page, name: string) => live(page).getByRole('radio', { name, exact: true });
const status = (page: Page) => live(page).getByRole('status');

async function open(page: Page): Promise<void> {
  await openPage(page, '/controls/radio', 'Radio');
  await expect(radio(page, 'Invoice')).toBeChecked();
}

/**
 * Disables the native input of one radio, as a disabled `fieldset` around it would. The `disabled`
 * input of `star-radio` is covered by the unit tests.
 */
async function disable(page: Page, name: string): Promise<void> {
  await radio(page, name).evaluate((input: HTMLInputElement) => {
    input.disabled = true;
  });
}

test.describe('linked radios in a table (#222)', () => {
  test('one value for the column: a click selects a row and clears the others', async ({
    page,
  }) => {
    await open(page);
    await expect(status(page)).toHaveText('Primary: d2');
    await radio(page, 'Floor plan').check();
    await expect(status(page)).toHaveText('Primary: d3');
    await expect(radio(page, 'Invoice')).not.toBeChecked();
    await expect(radio(page, 'Contract')).not.toBeChecked();
  });

  test('Tab reaches the column once, on the selected radio', async ({ page }) => {
    await open(page);
    // Start at the anchor link of the example heading, then walk the tab order through the example
    // and back with Shift+Tab: each way, the column is one stop.
    await page.getByRole('link', { name: 'Link to Linked radios in a table' }).focus();
    const stops = async (key: 'Tab' | 'Shift+Tab', count: number) => {
      const reached: string[] = [];
      for (let i = 0; i < count; i++) {
        await page.keyboard.press(key);
        const id = await page.evaluate(() => {
          const active = document.activeElement as HTMLInputElement | null;
          return active?.type === 'radio' ? active.getAttribute('aria-labelledby') : null;
        });
        if (id) reached.push(id);
      }
      return reached;
    };
    expect(await stops('Tab', 6)).toEqual(['doc-name-d2']);
    expect(await stops('Shift+Tab', 6)).toEqual(['doc-name-d2']);
  });

  test('the arrow keys move and select in document order and wrap', async ({ page }) => {
    await open(page);
    await radio(page, 'Invoice').focus();
    await page.keyboard.press('ArrowDown');
    await expect(radio(page, 'Floor plan')).toBeFocused();
    await expect(radio(page, 'Floor plan')).toBeChecked();
    await expect(status(page)).toHaveText('Primary: d3');
    await page.keyboard.press('ArrowRight');
    await expect(radio(page, 'Contract')).toBeFocused();
    await expect(status(page)).toHaveText('Primary: d1');
    await page.keyboard.press('ArrowUp');
    await expect(radio(page, 'Floor plan')).toBeFocused();
    await page.keyboard.press('ArrowLeft');
    await expect(radio(page, 'Invoice')).toBeFocused();
    await expect(status(page)).toHaveText('Primary: d2');
  });

  test('the arrow keys skip a disabled radio', async ({ page }) => {
    await open(page);
    await disable(page, 'Floor plan');
    await radio(page, 'Invoice').focus();
    await page.keyboard.press('ArrowDown');
    await expect(radio(page, 'Contract')).toBeFocused();
    await expect(status(page)).toHaveText('Primary: d1');
    await page.keyboard.press('ArrowUp');
    await expect(radio(page, 'Invoice')).toBeFocused();
  });

  test('right-to-left: Arrow left is the next radio, as in a native radio group', async ({
    page,
  }) => {
    await page.addInitScript(() => localStorage.setItem('star-direction', 'rtl'));
    await open(page);
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
    await radio(page, 'Invoice').focus();
    await page.keyboard.press('ArrowLeft');
    await expect(radio(page, 'Floor plan')).toBeFocused();
    await expect(status(page)).toHaveText('Primary: d3');
    await page.keyboard.press('ArrowRight');
    await expect(radio(page, 'Invoice')).toBeFocused();
    await expect(status(page)).toHaveText('Primary: d2');
  });

  test('the group has no radiogroup role; each radio has its row, column and state', async ({
    page,
  }) => {
    await open(page);
    await expect(live(page).getByRole('radiogroup')).toHaveCount(0);
    await expect(live(page).locator('star-radio-group')).toBeHidden();
    // The table keeps its rows and cells: each radio is in the Primary cell of its row.
    const rows = live(page).getByRole('row');
    await expect(rows).toHaveCount(4);
    const invoiceRow = rows.filter({ has: page.getByRole('rowheader', { name: 'Invoice' }) });
    await expect(invoiceRow.getByRole('cell').getByRole('radio')).toHaveAccessibleName('Invoice');
    await expect(radio(page, 'Invoice')).toHaveAccessibleDescription('Primary document');
    const names = await live(page)
      .locator('input[type=radio]')
      .evaluateAll((inputs) => [
        ...new Set(inputs.map((input) => (input as HTMLInputElement).name)),
      ]);
    expect(names).toHaveLength(1);
  });

  test('a click on the field label focuses the selected radio', async ({ page }) => {
    await open(page);
    await radio(page, 'Floor plan').check();
    await live(page).locator('.star-field__label', { hasText: 'Primary document' }).click();
    await expect(radio(page, 'Floor plan')).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(radio(page, 'Contract')).toBeFocused();
  });

  test('axe finds no violation in the example @a11y', async ({ page }) => {
    await open(page);
    const results = await new AxeBuilder({ page })
      .include('docs-example:has(#primary-doc)')
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
      .analyze();
    expect(results.violations.map((violation) => violation.id)).toEqual([]);
  });
});
