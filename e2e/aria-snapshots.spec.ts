import { expect, test } from '@playwright/test';
import { example, openPage } from './support';

/**
 * Screen-reader proxy (#36): the accessibility tree of key controls in their main states, as
 * Playwright reads it (role, name, state, value). A screen reader announces what this tree holds,
 * so a change here is a change in what a user hears. The manual NVDA and VoiceOver script in
 * `docs/screen-reader-test-script.md` covers what a tree cannot: speech order, live
 * announcements and browse-mode behaviour.
 *
 * The snapshots match partially: an item not listed may exist, but each listed one must be there
 * in that order, with that name and state.
 */

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-06-15T10:00:00Z'));
});

test.describe('screen-reader proxy: form controls at rest', () => {
  test('checkbox: checked and mixed', async ({ page }) => {
    await openPage(page, '/controls/checkbox', 'Checkbox');
    await expect(example(page, 'Two-way binding')).toMatchAriaSnapshot(`
      - checkbox "Send me product news" [checked]
      - status: "Subscribed: true"
    `);
    await expect(example(page, 'Indeterminate')).toMatchAriaSnapshot(`
      - checkbox "All regions" [checked=mixed]
    `);
    await example(page, 'Two-way binding').getByRole('checkbox').press('Space');
    await expect(example(page, 'Two-way binding')).toMatchAriaSnapshot(`
      - checkbox "Send me product news" [checked=false]
      - status: "Subscribed: false"
    `);
  });

  test('radio group: a named group with one checked radio', async ({ page }) => {
    await openPage(page, '/controls/radio', 'Radio');
    await expect(example(page, 'Group')).toMatchAriaSnapshot(`
      - radiogroup "Plan":
        - radio "Starter" [checked=false]
        - radio "Team" [checked]
        - radio "Business" [checked=false]
    `);
  });

  test('toggle switch: a switch with its state', async ({ page }) => {
    await openPage(page, '/controls/toggle-switch', 'Toggle switch');
    await expect(example(page, 'Two-way binding')).toMatchAriaSnapshot(`
      - switch "Email alerts" [checked]
      - status: "Alerts: on"
    `);
  });

  test('slider and input number: named, with their values', async ({ page }) => {
    await openPage(page, '/controls/slider', 'Slider');
    await expect(example(page, 'Single value')).toMatchAriaSnapshot(`
      - slider "Volume": "40"
    `);
    await example(page, 'Single value').getByRole('slider').press('ArrowRight');
    await expect(example(page, 'Single value')).toMatchAriaSnapshot(`
      - slider "Volume": "41"
    `);
    await openPage(page, '/controls/input-number', 'Input number');
    await expect(example(page, 'Decimal with buttons')).toMatchAriaSnapshot(`
      - button "Decrease"
      - spinbutton "Quantity": "3"
      - button "Increase"
    `);
  });

  test('date input: a named text box and a named calendar button', async ({ page }) => {
    await openPage(page, '/controls/date-picker', 'Date picker');
    await expect(example(page, 'Single date')).toMatchAriaSnapshot(`
      - textbox "Delivery date"
      - button "Choose date"
    `);
  });
});

test.describe('screen-reader proxy: disclosure and navigation', () => {
  test('tabs: tab list, selected and disabled tabs, named panel', async ({ page }) => {
    await openPage(page, '/controls/tabs', 'Tabs');
    const live = example(page, 'Basic tabs');
    await expect(live).toMatchAriaSnapshot(`
      - tablist "Order sections":
        - tab "Details" [selected]
        - tab "Items 12"
        - tab "Billing" [disabled]
        - tab "History"
      - tabpanel "Details"
    `);
    await live.getByRole('tab', { name: 'Details' }).press('ArrowRight');
    await expect(live).toMatchAriaSnapshot(`
      - tablist "Order sections":
        - tab "Items 12" [selected]
      - tabpanel "Items 12"
    `);
  });

  test('accordion: heading buttons with expanded state', async ({ page }) => {
    await openPage(page, '/controls/accordion', 'Accordion');
    await expect(example(page, 'One section at a time')).toMatchAriaSnapshot(`
      - heading "Shipping" [level=3]:
        - button "Shipping" [expanded]
      - region "Shipping": Orders ship within two working days.
      - heading "Returns" [level=3]:
        - button "Returns" [expanded=false]
      - heading "Billing" [level=3]:
        - button "Billing" [disabled]
    `);
  });

  test('accordion: the browser hides a collapsed panel from assistive technology', async ({
    page,
    browserName,
  }) => {
    // The browser's accessibility tree is read over CDP, which only Chromium has.
    test.skip(browserName !== 'chromium', 'reads the accessibility tree over CDP');
    // Playwright's snapshot does not model `inert`; the browser's own tree does, and it is the
    // tree a screen reader reads.
    await openPage(page, '/controls/accordion', 'Accordion');
    const cdp = await page.context().newCDPSession(page);
    const { nodes } = await cdp.send('Accessibility.getFullAXTree');
    const regions = nodes
      .filter((node) => node.role?.value === 'region' && !node.ignored)
      .map((node) => String(node.name?.value));
    expect(regions).toContain('Shipping');
    expect(regions).not.toContain('Returns');
    expect(regions).not.toContain('Billing');
  });
});

test.describe('screen-reader proxy: popups', () => {
  test('select: collapsed and expanded combobox with its list box', async ({ page }) => {
    await openPage(page, '/controls/select', 'Select');
    const live = example(page, 'Objects as options');
    await expect(live).toMatchAriaSnapshot(`
      - combobox "Country" [expanded=false]: Select a country
    `);
    await live.getByRole('combobox').click();
    await expect(live).toMatchAriaSnapshot(`
      - combobox "Country" [expanded]
      - listbox "Country":
        - option "Germany"
        - option "France"
        - option "India"
    `);
    await page.keyboard.press('Escape');
    await expect(live.getByRole('combobox')).toHaveAttribute('aria-expanded', 'false');
  });

  test('menu: the trigger reports the open menu and its items', async ({ page }) => {
    await openPage(page, '/controls/menu', 'Menu');
    const live = example(page, 'Popup menu');
    await live.getByRole('button', { name: 'File' }).click();
    await expect(live).toMatchAriaSnapshot(`
      - button "File" [expanded]
    `);
    await expect(page.getByRole('menu').filter({ hasText: 'New file' })).toMatchAriaSnapshot(`
      - menu:
        - menuitem "New file"
        - menuitem "Open folder"
        - menuitem "Save"
        - menuitem "Exit"
    `);
  });

  test('dialog: named by its title, with labelled fields and actions', async ({ page }) => {
    await openPage(page, '/controls/dialog', 'Dialog');
    await example(page, 'Header and footer').getByRole('button', { name: 'Edit order' }).click();
    await expect(page.getByRole('dialog')).toMatchAriaSnapshot(`
      - dialog "Edit order ORD-1042":
        - heading "Edit order ORD-1042" [level=2]
        - button "Close"
        - textbox "Customer": Orchard Supply
        - textbox "Delivery note": Leave at the loading dock.
        - button "Cancel"
        - button "Save"
    `);
  });

  test('date picker: a dialog with a month grid named by the month', async ({ page }) => {
    await openPage(page, '/controls/date-picker', 'Date picker');
    await example(page, 'Single date').getByRole('button', { name: 'Choose date' }).click();
    await expect(page.getByRole('dialog')).toMatchAriaSnapshot(`
      - dialog "Choose date":
        - button "Previous month"
        - heading [level=2]:
          - button "Choose month, November 2026"
          - button "Choose year, 2026"
        - button "Next month"
        - grid "November 2026":
          - rowgroup:
            - row:
              - columnheader "Mon"
    `);
    await expect(page.getByRole('gridcell', { name: 'Tuesday, 17 November 2026' })).toBeVisible();
  });
});

test.describe('screen-reader proxy: live time utilities', () => {
  test('timer and stopwatch: named groups with a timer and real buttons', async ({ page }) => {
    await openPage(page, '/controls/timer', 'Timer');
    await expect(example(page, 'Countdown')).toMatchAriaSnapshot(`
      - group "Tea":
        - timer: 03:00
        - button "Start"
        - button "Reset" [disabled]
    `);
    await openPage(page, '/controls/stopwatch', 'Stopwatch');
    await expect(example(page, 'Laps')).toMatchAriaSnapshot(`
      - group "Run":
        - timer: 00:00.00
        - button "Start"
        - button "Lap" [disabled]
        - button "Reset" [disabled]
    `);
  });
});
