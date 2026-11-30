import { expect, Locator, Page, test } from '@playwright/test';
import { collectErrors, example, openPage as openDocsPage } from './support';

/**
 * Keyboard shortcuts of the date pickers on the date picker page: P, T and N set yesterday, today
 * and tomorrow in an empty text field of `star-date-picker` and `star-partial-date-picker`. The page
 * clock is fixed to Monday 15 June 2026, noon (so no time zone moves it to another day).
 */

/** Opens the date picker page with the fixed clock, hydrated. */
async function openPage(page: Page): Promise<void> {
  await page.clock.setFixedTime('2026-06-15T12:00:00');
  await openDocsPage(page, '/controls/date-picker', 'Date picker');
}

const announcer = (page: Page) => page.locator('.cdk-live-announcer-element');

/** The text of the elements that `aria-describedby` of an input points at. */
async function description(input: Locator): Promise<string> {
  return input.evaluate((element) =>
    (element.getAttribute('aria-describedby') ?? '')
      .split(' ')
      .map((id) => document.getElementById(id)?.textContent?.trim() ?? '')
      .join(' ')
      .trim(),
  );
}

test.describe('date shortcuts', () => {
  test('P, T and N set yesterday, today and tomorrow, in both letter cases', async ({ page }) => {
    const errors = collectErrors(page);
    await openPage(page);
    const live = example(page, 'Keyboard shortcuts');
    const input = live.getByRole('textbox', { name: 'Shortcut date', exact: true });
    const status = live.getByRole('status');
    await expect(input).toHaveValue('');

    for (const [key, text, iso] of [
      ['p', '14/06/2026', '2026-06-14'],
      ['t', '15/06/2026', '2026-06-15'],
      ['n', '16/06/2026', '2026-06-16'],
      ['P', '14/06/2026', '2026-06-14'],
      ['T', '15/06/2026', '2026-06-15'],
      ['N', '16/06/2026', '2026-06-16'],
    ]) {
      await input.clear();
      await input.press(key);
      await expect(input).toHaveValue(text);
      await expect(status).toContainText(`Date: ${iso}.`);
    }

    // Shift alone gives the capital letter.
    await input.clear();
    await input.press('Shift+p');
    await expect(input).toHaveValue('14/06/2026');

    // The key is not typed and the popup does not open.
    await expect(page.getByRole('dialog', { name: 'Choose date' })).toHaveCount(0);
    await expect(input).toBeFocused();
    expect(errors).toEqual([]);
  });

  test('a field with text types the letter, and Ctrl and Alt combinations pass through', async ({
    page,
  }) => {
    await openPage(page);
    const live = example(page, 'Keyboard shortcuts');
    const input = live.getByRole('textbox', { name: 'Shortcut date', exact: true });
    const status = live.getByRole('status');

    await input.pressSequentially('1t');
    await expect(input).toHaveValue('1t');
    await expect(status).toContainText('Date: none.');

    await input.clear();
    await input.press('Control+t');
    await input.press('Alt+n');
    await expect(input).toHaveValue('');
    await expect(status).toContainText('Date: none.');
  });

  test('pressing a key again does nothing new: the field has text, and a letter is typed', async ({
    page,
  }) => {
    await openPage(page);
    const live = example(page, 'Keyboard shortcuts');
    const input = live.getByRole('textbox', { name: 'Shortcut date', exact: true });
    await input.press('n');
    await expect(input).toHaveValue('16/06/2026');
    await input.press('p');
    await expect(input).toHaveValue('16/06/2026p');
    // The invalid text goes back to the value when the field loses the focus.
    await input.blur();
    await expect(input).toHaveValue('16/06/2026');
  });

  test('with a time, the day takes the time of a click on a day', async ({ page }) => {
    await openPage(page);
    const live = example(page, 'Keyboard shortcuts');
    const input = live.getByRole('textbox', { name: 'Shortcut date and time' });
    await input.press('n');
    await expect(input).toHaveValue(/^16\/06\/2026, 12:00/);
    await expect(live.getByRole('status')).toContainText('Date and time: 2026-06-16 12:00.');
  });

  test('a day that is not allowed leaves the field empty and is announced', async ({ page }) => {
    await openPage(page);
    const live = example(page, 'Keyboard shortcuts');
    const input = live.getByRole('textbox', { name: 'Shortcut weekday' });
    // 14 June 2026 is a Sunday: disabled.
    await input.press('p');
    await expect(input).toHaveValue('');
    await expect(announcer(page)).toContainText('Yesterday is not available');
    await input.press('t');
    await expect(input).toHaveValue('15/06/2026');
    await expect(live.getByRole('status')).toContainText('Weekday: 2026-06-15.');
  });

  test('custom keys replace the default keys', async ({ page }) => {
    await openPage(page);
    const live = example(page, 'Keyboard shortcuts');
    const input = live.getByRole('textbox', { name: 'Shortcut with custom keys' });
    await input.press('t');
    await expect(input).toHaveValue('t');
    await input.clear();
    await input.press('Y');
    await expect(input).toHaveValue('14/06/2026');
    await input.clear();
    await input.press('+');
    await expect(input).toHaveValue('16/06/2026');
    await input.clear();
    await input.press('.');
    await expect(input).toHaveValue('15/06/2026');
  });

  test('shortcuts can be turned off', async ({ page }) => {
    await openPage(page);
    const live = example(page, 'Keyboard shortcuts');
    const input = live.getByRole('textbox', { name: 'Shortcuts off' });
    await input.press('t');
    await expect(input).toHaveValue('t');
    await expect(input).not.toHaveAttribute('aria-describedby', /.+/);
  });

  test('the field is described by a hidden text that lists the keys', async ({ page }) => {
    await openPage(page);
    const live = example(page, 'Keyboard shortcuts');
    const input = live.getByRole('textbox', { name: 'Shortcut date', exact: true });
    expect(await description(input)).toBe(
      'Shortcuts in an empty field: P yesterday, T today, N tomorrow',
    );
    // The visible hint is the placeholder, and it does not change.
    await expect(input).toHaveAttribute('placeholder', 'dd/mm/yyyy');
    const custom = live.getByRole('textbox', { name: 'Shortcut with custom keys' });
    expect(await description(custom)).toBe(
      'Shortcuts in an empty field: Y yesterday, . today, + tomorrow',
    );
  });

  test('the keys work in a right-to-left page', async ({ page }) => {
    await openPage(page);
    await page.evaluate(() => document.documentElement.setAttribute('dir', 'rtl'));
    const live = example(page, 'Keyboard shortcuts');
    const input = live.getByRole('textbox', { name: 'Shortcut date', exact: true });
    await input.press('n');
    await expect(input).toHaveValue('16/06/2026');
  });

  test('the partial date picker fills the full date of an empty field', async ({ page }) => {
    const errors = collectErrors(page);
    await openPage(page);
    const live = example(page, 'Keyboard shortcuts in the partial date picker');
    const input = live.getByRole('textbox', { name: 'Partial date with shortcuts' });
    const status = live.getByRole('status');
    await input.press('n');
    await expect(input).toHaveValue('16-Jun-2026');
    await expect(status).toContainText('Full date: {"year":2026,"month":6,"day":16}.');
    await expect(page.getByRole('dialog', { name: 'Choose date' })).toHaveCount(0);

    // A field with text types the letter.
    await input.press('t');
    await expect(input).toHaveValue('16-Jun-2026t');
    await input.clear();
    await input.press('P');
    await expect(input).toHaveValue('14-Jun-2026');

    // A picker without the full date does nothing and says so.
    const month = live.getByRole('textbox', { name: 'Partial month or year with shortcuts' });
    await month.press('t');
    await expect(month).toHaveValue('');
    await expect(announcer(page)).toContainText('Today is not available');
    expect(errors).toEqual([]);
  });
});
