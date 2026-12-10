import { expect, Locator, Page, test } from '@playwright/test';
import {
  collectErrors,
  example,
  expectClose,
  openFromNav,
  openPage,
  pageTransitionDone,
  skipWithoutActiveViewTransition,
} from './support';

/**
 * Presses Tab `times` times. A modal dialog traps the focus: it may pass through the browser
 * interface (then the active element is the body), but it never lands on the page behind. At
 * least one press per element of the area must end on an element inside the area.
 */
async function tabStaysInside(page: Page, area: Locator, times: number): Promise<void> {
  let inside = 0;
  for (let index = 0; index < times; index++) {
    await page.keyboard.press('Tab');
    const state = await area.evaluate((el) => {
      const active = document.activeElement;
      return { inside: el.contains(active), body: active === document.body || active === null };
    });
    expect(state.inside || state.body, `Tab press ${index + 1}`).toBe(true);
    if (state.inside) inside++;
  }
  expect(inside).toBeGreaterThanOrEqual(Math.floor(times / 2));
}

/** A click on the backdrop of a modal dialog: the top left corner is outside every dialog here. */
const clickBackdrop = (page: Page) => page.mouse.click(4, 4);

test.describe('dialog', () => {
  test('opens, puts the focus inside, traps Tab, closes with Escape and returns the focus', async ({
    page,
  }) => {
    await openPage(page, '/controls/dialog', 'Dialog');
    const trigger = example(page, 'Header and footer').getByRole('button', { name: 'Edit order' });
    const dialog = page.getByRole('dialog', { name: 'Edit order ORD-1042' });
    await expect(dialog).toBeHidden();

    await trigger.focus();
    await page.keyboard.press('Enter');
    await expect(dialog).toBeVisible();
    // The browser starts on the first focusable element: the close button of the header.
    await expect(dialog.getByRole('button', { name: 'Close', exact: true })).toBeFocused();
    expect(await dialog.evaluate((el) => el.matches(':modal'))).toBe(true);

    // The dialog has five focusable elements. Eight presses go once around and further.
    await tabStaysInside(page, dialog, 8);

    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
  });

  test('closes with the close button and with the footer buttons', async ({ page }) => {
    await openPage(page, '/controls/dialog', 'Dialog');
    const live = example(page, 'Header and footer');
    const dialog = page.getByRole('dialog', { name: 'Edit order ORD-1042' });

    await live.getByRole('button', { name: 'Edit order' }).click();
    await dialog.getByRole('button', { name: 'Close', exact: true }).click();
    await expect(dialog).toBeHidden();

    await live.getByRole('button', { name: 'Edit order' }).click();
    await dialog.getByRole('button', { name: 'Cancel' }).click();
    await expect(dialog).toBeHidden();

    await live.getByRole('button', { name: 'Edit order' }).click();
    await expect(dialog.getByText('Last saved at 10:42')).toBeVisible();
    await dialog.getByRole('button', { name: 'Save' }).click();
    await expect(dialog).toBeHidden();
    await expect(live.getByRole('button', { name: 'Edit order' })).toBeFocused();
  });

  test('a click on the backdrop does not close a dialog without dismissableMask', async ({
    page,
  }) => {
    await openPage(page, '/controls/dialog', 'Dialog');
    await example(page, 'Header and footer').getByRole('button', { name: 'Edit order' }).click();
    const dialog = page.getByRole('dialog', { name: 'Edit order ORD-1042' });
    await expect(dialog).toBeVisible();

    await clickBackdrop(page);
    // Give a wrong close time to show itself.
    await page.waitForTimeout(400);
    await expect(dialog).toBeVisible();
  });

  test('has the sizes sm, md, lg, xl and full', async ({ page }) => {
    await openPage(page, '/controls/dialog', 'Dialog');
    const live = example(page, 'Sizes');
    const viewport = page.viewportSize()!;
    const expected: Record<string, number> = {
      sm: 416,
      md: 512,
      lg: 768,
      xl: 1024,
      // The width is 100vw minus 2rem, and the browser style limits it to 100% minus 6px and 2em.
      full: viewport.width - 34,
    };
    for (const [size, width] of Object.entries(expected)) {
      await live.getByRole('button', { name: `Open ${size}`, exact: true }).click();
      const dialog = page.getByRole('dialog', { name: `Size ${size}` });
      await expect(dialog).toBeVisible();
      await expect
        .poll(async () => Math.round((await dialog.boundingBox())!.width), { message: size })
        .toBeCloseTo(width, -1);
      await page.keyboard.press('Escape');
      await expect(dialog).toBeHidden();
    }
  });

  test('a click on the backdrop closes a dialog with dismissableMask', async ({ page }) => {
    await openPage(page, '/controls/dialog', 'Dialog');
    const live = example(page, 'Close rules');
    const trigger = live.getByRole('button', { name: 'Backdrop click' });
    await trigger.click();
    const dialog = page.getByRole('dialog', { name: 'Closes on a backdrop click' });
    await expect(dialog).toBeVisible();

    // A click inside the dialog does not close it.
    await dialog.getByText('Click outside this window to close it.').click();
    await expect(dialog).toBeVisible();

    await clickBackdrop(page);
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
  });

  test('a locked dialog has no close button and ignores Escape and the backdrop', async ({
    page,
  }) => {
    await openPage(page, '/controls/dialog', 'Dialog');
    const live = example(page, 'Close rules');
    await live.getByRole('button', { name: 'Locked' }).click();
    const dialog = page.getByRole('dialog', { name: 'Locked dialog' });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Close', exact: true })).toHaveCount(0);

    await page.keyboard.press('Escape');
    await clickBackdrop(page);
    await page.waitForTimeout(400);
    await expect(dialog).toBeVisible();

    await dialog.getByRole('button', { name: 'Done' }).click();
    await expect(dialog).toBeHidden();
  });

  test('a header with an icon, a subheader and a header action', async ({ page }) => {
    await openPage(page, '/controls/dialog', 'Dialog');
    const live = example(page, 'Header icon, subheader and actions');

    // Template dialog: the subheader is part of the name; the icon tile is decorative.
    await live.getByRole('button', { name: 'Restore record' }).click();
    let dialog = page.getByRole('dialog', { name: 'Restore record REC-2041' });
    await expect(dialog).toBeVisible();
    await expect(dialog.locator('.star-dialog__icon--warn')).toHaveAttribute('aria-hidden', 'true');
    await expect(dialog.locator('header')).toHaveClass(/star-dialog__header--divided/);
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();

    // A Close button in the header takes the place of the close icon.
    await live.getByRole('button', { name: 'Preview record' }).click();
    dialog = page.getByRole('dialog', { name: 'Preview REC-2041' });
    await expect(dialog).toBeVisible();
    await expect(dialog.locator('.star-dialog__close')).toHaveCount(0);
    await dialog.getByRole('button', { name: 'Close', exact: true }).click();
    await expect(dialog).toBeHidden();

    // From code: the header action closes the dialog with its result.
    await live.getByRole('button', { name: 'Preview from code' }).click();
    dialog = page.getByRole('dialog', { name: 'Preview REC-2041' });
    await expect(dialog).toBeVisible();
    await expect(dialog.locator('.star-dialog__close')).toHaveCount(0);
    await dialog.getByRole('button', { name: 'Close', exact: true }).click();
    await expect(dialog).toBeHidden();
    await expect(live.getByText('Header action result: closed')).toBeVisible();
  });

  test('a non-modal dialog does not block the page', async ({ page }) => {
    await openPage(page, '/controls/dialog', 'Dialog');
    const live = example(page, 'Close rules');
    await live.getByRole('button', { name: 'Non-modal' }).click();
    const dialog = page.getByRole('dialog', { name: 'Non-modal dialog' });
    await expect(dialog).toBeVisible();
    expect(await dialog.evaluate((el) => el.matches(':modal'))).toBe(false);

    // The page behind is still usable: the navigation search takes text.
    const search = page.getByRole('searchbox', { name: 'Search pages' });
    await search.fill('toast');
    await expect(search).toHaveValue('toast');
    await dialog.getByRole('button', { name: 'Close', exact: true }).first().click();
    await expect(dialog).toBeHidden();
  });

  test('puts the focus on the marked element and returns it to the trigger @cross-browser', async ({
    page,
  }) => {
    await openPage(page, '/controls/dialog', 'Dialog');
    const live = example(page, 'Initial focus');

    const first = live.getByRole('button', { name: 'First focusable' });
    await first.click();
    let dialog = page.getByRole('dialog', { name: 'Default focus' });
    await expect(dialog.getByRole('button', { name: 'Close', exact: true })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(first).toBeFocused();

    const marked = live.getByRole('button', { name: 'Marked field' });
    await marked.click();
    dialog = page.getByRole('dialog', { name: 'Marked focus' });
    await expect(dialog.getByRole('textbox', { name: 'Reference' })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(marked).toBeFocused();
  });

  test('the dialog service passes data in and the result out @cross-browser', async ({ page }) => {
    await openPage(page, '/controls/dialog', 'Dialog');
    const live = example(page, 'Dialog from code');
    const trigger = live.getByRole('button', { name: 'Edit note' });
    const dialog = page.getByRole('dialog', { name: 'Edit note' });
    await expect(live.getByRole('status')).toHaveText('Note: Call the customer before delivery.');

    // The data goes in: the field has the note and the hint has the order id. The marked
    // field has the focus.
    await trigger.click();
    const note = dialog.getByRole('textbox', { name: 'Internal note' });
    await expect(note).toHaveValue('Call the customer before delivery.');
    await expect(dialog.getByText('Order ORD-1042')).toBeVisible();
    await expect(note).toBeFocused();

    // Escape gives no result: the note stays.
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
    await expect(live.getByRole('status')).toHaveText('Note: Call the customer before delivery.');

    // Save is off for an empty note.
    await trigger.click();
    await note.fill('  ');
    await expect(dialog.getByRole('button', { name: 'Save' })).toBeDisabled();

    // Save gives the new text out.
    await note.fill('Ring the bell twice.');
    await dialog.getByRole('button', { name: 'Save' }).click();
    await expect(dialog).toBeHidden();
    await expect(live.getByRole('status')).toHaveText('Note: Ring the bell twice.');

    // Cancel gives no result.
    await trigger.click();
    await note.fill('Another text');
    await dialog.getByRole('button', { name: 'Cancel' }).click();
    await expect(dialog).toBeHidden();
    await expect(live.getByRole('status')).toHaveText('Note: Ring the bell twice.');
  });

  test('the dialog service dialog traps Tab @cross-browser', async ({ page }) => {
    await openPage(page, '/controls/dialog', 'Dialog');
    await example(page, 'Dialog from code').getByRole('button', { name: 'Edit note' }).click();
    const dialog = page.getByRole('dialog', { name: 'Edit note' });
    await expect(dialog).toBeVisible();
    await tabStaysInside(page, dialog, 6);
  });

  test('the opened component puts its own buttons in the dialog header', async ({ page }) => {
    await openPage(page, '/controls/dialog', 'Dialog');
    const live = example(page, 'Header actions from the opened component');
    const trigger = live.getByRole('button', { name: 'Send report' });
    const dialog = page.getByRole('dialog', { name: 'Send report' });
    const header = dialog.locator('header');
    const send = header.getByRole('button', { name: 'Send', exact: true });
    const cancel = header.getByRole('button', { name: 'Cancel' });
    const email = dialog.getByRole('textbox', { name: 'Recipient email' });

    // Cancel closes with no result.
    await trigger.click();
    await expect(dialog).toBeVisible();
    await expect(email).toBeFocused();
    await cancel.click();
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
    await expect(live.getByRole('status')).toHaveText('Report sent to: nobody');

    // The header has Send, Cancel and the close button, in this Tab order.
    await trigger.click();
    await expect(send).toBeDisabled();
    const names = await header
      .getByRole('button')
      .evaluateAll((buttons) =>
        buttons.map((button) => button.getAttribute('aria-label') ?? button.textContent!.trim()),
      );
    expect(names).toEqual(['Send', 'Cancel', 'Close']);

    // Send follows the state of the component: on for a valid address only.
    await email.fill('team@example.com');
    await expect(send).toBeEnabled();
    await email.fill('team@');
    await expect(send).toBeDisabled();
    await email.fill('team@example.com');
    // Back from the field: the close button, then Cancel, then Send.
    await page.keyboard.press('Shift+Tab');
    await expect(header.getByRole('button', { name: 'Close', exact: true })).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(cancel).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(send).toBeFocused();

    // The component logic runs, then the dialog closes with its result.
    await page.keyboard.press('Enter');
    await expect(dialog).toBeHidden();
    await expect(live.getByRole('status')).toHaveText('Report sent to: team@example.com');
    // The service dialog and the header buttons are gone.
    await expect(page.locator('star-dialog-container')).toHaveCount(0);
  });
});

/**
 * The box of an element, rounded to whole pixels. Tests poll the full box in one read, so
 * they never compare one coordinate from one frame with another coordinate from a later frame.
 */
async function rounded(
  element: Locator,
): Promise<{ x: number; y: number; width: number; height: number }> {
  const box = (await element.boundingBox())!;
  return {
    x: Math.round(box.x),
    y: Math.round(box.y),
    width: Math.round(box.width),
    height: Math.round(box.height),
  };
}

/** Waits until the entry transition of a dialog has ended, so its box has the final size. */
async function settled(dialog: Locator): Promise<void> {
  await expect
    .poll(() => dialog.evaluate((el) => el.getAnimations({ subtree: false }).length))
    .toBe(0);
}

test.describe('dialog drag, resize, maximize and position', () => {
  test('moves by the header with the pointer and with Alt and the arrow keys', async ({ page }) => {
    await openPage(page, '/controls/dialog', 'Dialog');
    await example(page, 'Drag').getByRole('button', { name: 'Open movable dialog' }).click();
    const dialog = page.getByRole('dialog', { name: 'Movable dialog' });
    await expect(dialog).toBeVisible();
    await settled(dialog);
    const before = (await dialog.boundingBox())!;
    const title = dialog.getByRole('heading', { name: 'Movable dialog' });
    const start = (await title.boundingBox())!;
    await page.mouse.move(start.x + 5, start.y + 5);
    await page.mouse.down();
    await page.mouse.move(start.x - 95, start.y - 35, { steps: 5 });
    await page.mouse.up();
    await expect
      .poll(async () => {
        const { x, y } = await rounded(dialog);
        return { x, y };
      })
      .toEqual({ x: Math.round(before.x - 100), y: Math.round(before.y - 40) });
    const moved = await rounded(dialog);

    const move = dialog.getByRole('button', { name: 'Move dialog' });
    await move.focus();
    await page.keyboard.press('Alt+ArrowRight');
    await page.keyboard.press('Alt+ArrowDown');
    await expect
      .poll(async () => {
        const { x, y } = await rounded(dialog);
        return { x, y };
      })
      .toEqual({ x: moved.x + 10, y: moved.y + 10 });
    await expect(example(page, 'Drag').getByRole('status')).toContainText(
      `${moved.x + 10}, ${moved.y + 10}`,
    );

    // A drag far outside stays inside the window (keepInViewport).
    const now = (await title.boundingBox())!;
    await page.mouse.move(now.x + 5, now.y + 5);
    await page.mouse.down();
    await page.mouse.move(-500, -500, { steps: 5 });
    await page.mouse.up();
    await expect
      .poll(async () => {
        const { x, y } = await rounded(dialog);
        return { x, y };
      })
      .toEqual({ x: 0, y: 0 });

    // The position resets on reopen.
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await example(page, 'Drag').getByRole('button', { name: 'Open movable dialog' }).click();
    await expect
      .poll(async () => Math.round((await dialog.boundingBox())!.x))
      .toBe(Math.round(before.x));
  });

  test('resizes from the corner handle with the pointer and with Shift and the arrow keys', async ({
    page,
  }) => {
    await openPage(page, '/controls/dialog', 'Dialog');
    await example(page, 'Resize').getByRole('button', { name: 'Open resizable dialog' }).click();
    const dialog = page.getByRole('dialog', { name: 'Resizable dialog' });
    await expect(dialog).toBeVisible();
    await settled(dialog);
    const before = (await dialog.boundingBox())!;
    const handle = dialog.getByRole('button', { name: 'Resize dialog' });
    const corner = (await handle.boundingBox())!;
    await page.mouse.move(corner.x + 8, corner.y + 8);
    await page.mouse.down();
    await page.mouse.move(corner.x + 68, corner.y + 48, { steps: 5 });
    await page.mouse.up();
    await expect
      .poll(async () => {
        const { x, width, height } = await rounded(dialog);
        return { x, width, height };
      })
      .toEqual({
        x: Math.round(before.x),
        width: Math.round(before.width + 60),
        height: Math.round(before.height + 40),
      });
    const resized = await rounded(dialog);

    await handle.focus();
    await page.keyboard.press('Shift+ArrowLeft');
    await expect.poll(async () => (await rounded(dialog)).width).toBe(resized.width - 10);
    await expect(example(page, 'Resize').getByRole('status')).toContainText(
      `${resized.width - 10} x`,
    );
  });

  test('maximizes to the window, restores, and Escape still closes', async ({ page }) => {
    await openPage(page, '/controls/dialog', 'Dialog');
    await example(page, 'Maximize').getByRole('button', { name: 'Open order lines' }).click();
    const dialog = page.getByRole('dialog', { name: 'Order lines' });
    await dialog.getByRole('button', { name: 'Maximize' }).click();
    const viewport = page.viewportSize()!;
    await expect
      .poll(async () => {
        const { width, height } = await rounded(dialog);
        return { width, height };
      })
      .toEqual({ width: viewport.width, height: viewport.height });
    await expect(example(page, 'Maximize').getByRole('status')).toHaveText('Maximized: yes');

    await dialog.getByRole('button', { name: 'Restore' }).click();
    await expect
      .poll(async () => Math.round((await dialog.boundingBox())!.width))
      .toBeLessThan(viewport.width);
    await dialog.getByRole('button', { name: 'Maximize' }).click();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
  });

  test('places the dialog at a logical corner that mirrors in right-to-left', async ({ page }) => {
    await openPage(page, '/controls/dialog', 'Dialog');
    const viewport = page.viewportSize()!;
    const live = example(page, 'Position');
    const dialog = page.getByRole('dialog', { name: 'Position bottom-end' });

    await live.getByRole('button', { name: 'bottom-end', exact: true }).click();
    await expect(dialog).toBeVisible();
    await settled(dialog);
    await expect
      .poll(async () => {
        const box = (await dialog.boundingBox())!;
        return [
          Math.round(viewport.width - box.x - box.width),
          Math.round(viewport.height - box.y - box.height),
        ];
      })
      .toEqual([16, 16]);
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();

    await page.evaluate(() => document.documentElement.setAttribute('dir', 'rtl'));
    await live.getByRole('button', { name: 'bottom-end', exact: true }).click();
    await expect.poll(async () => Math.round((await dialog.boundingBox())!.x)).toBe(16);
  });

  test('blocks the page scroll while a modal is open and gives it back after', async ({ page }) => {
    await openPage(page, '/controls/dialog', 'Dialog');
    const overflow = () =>
      page.evaluate(() => getComputedStyle(document.documentElement).overflowY);
    const before = await overflow();
    await example(page, 'Header and footer').getByRole('button', { name: 'Edit order' }).click();
    await expect(page.getByRole('dialog', { name: 'Edit order ORD-1042' })).toBeVisible();
    expect(await overflow()).toBe('hidden');
    await page.keyboard.press('Escape');
    await expect.poll(overflow).toBe(before);

    // A non-modal dialog does not block it.
    await example(page, 'Breakpoints, scroll and focus')
      .getByRole('button', { name: 'Non-modal, page scrolls' })
      .click();
    await expect(page.getByRole('dialog', { name: 'Scroll stays on' })).toBeVisible();
    expect(await overflow()).toBe(before);
  });
});

test.describe('dialog side sheet', () => {
  test('is full height at the end edge with the gap, and its body scrolls', async ({ page }) => {
    await openPage(page, '/controls/dialog', 'Dialog');
    await example(page, 'Side sheet').getByRole('button', { name: 'Open activity' }).click();
    const sheet = page.getByRole('dialog', { name: 'Activity ORD-1042' });
    await expect(sheet).toBeVisible();
    await settled(sheet);
    const viewport = page.viewportSize()!;
    // Gap 12px (--star-dialog-sheet-gap) from the top, the end (right in LTR) and the bottom.
    const box = (await sheet.boundingBox())!;
    expectClose(box.y, 12, 'gap at the top');
    expectClose(box.x + box.width, viewport.width - 12, 'gap at the end');
    expectClose(box.height, viewport.height - 24, 'height');
    const body = sheet.locator('.star-dialog__body');
    expect(
      await body.evaluate((el) => ({
        scrolls: el.scrollHeight > el.clientHeight,
        overflow: getComputedStyle(el).overflowY,
      })),
    ).toEqual({ scrolls: true, overflow: 'auto' });
    expect(await sheet.evaluate((el) => el.matches(':modal'))).toBe(true);
    await page.keyboard.press('Escape');
    await expect(sheet).toBeHidden();
  });

  test('stacks above the dialog that opened it, and Escape closes only the top one @cross-browser', async ({
    page,
  }) => {
    await openPage(page, '/controls/dialog', 'Dialog');
    const live = example(page, 'Side sheet');
    const trigger = live.getByRole('button', { name: 'Open order ORD-2207' });
    await trigger.click();
    const order = page.getByRole('dialog', { name: 'Order ORD-2207' });
    await expect(order).toBeVisible();
    const write = order.getByRole('button', { name: 'Write message' });
    await write.click();
    const sheet = page.getByRole('dialog', { name: 'Message to the customer' });
    await expect(sheet).toBeVisible();
    await settled(sheet);
    // The sheet is the top element where it is: the browser put it above the order dialog.
    const box = await rounded(sheet);
    expect(
      await page.evaluate(
        ([x, y]) => !!document.elementFromPoint(x, y)?.closest('star-dialog-container'),
        [box.x + box.width / 2, box.y + box.height / 2],
      ),
    ).toBe(true);
    // The message field takes the free height of the body (flex: 1).
    const message = sheet.getByRole('textbox', { name: 'Message' });
    expect((await message.boundingBox())!.height).toBeGreaterThan(box.height / 3);
    await expect(message).toBeFocused();

    await page.keyboard.press('Escape');
    await expect(sheet).toBeHidden();
    await expect(order).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(order).toBeHidden();
    await expect(live.getByRole('status')).toHaveText('Message: none');
  });

  test('gives the sent message back to the page', async ({ page }) => {
    await openPage(page, '/controls/dialog', 'Dialog');
    const live = example(page, 'Side sheet');
    await live.getByRole('button', { name: 'Open order ORD-2207' }).click();
    await page.getByRole('button', { name: 'Write message' }).click();
    const sheet = page.getByRole('dialog', { name: 'Message to the customer' });
    await sheet.getByRole('textbox', { name: 'Message' }).fill('Ready at noon.');
    await sheet.getByRole('button', { name: 'Send' }).click();
    await expect(sheet).toBeHidden();
    await expect(page.getByRole('dialog', { name: 'Order ORD-2207' })).toBeVisible();
    await expect(live.getByRole('status')).toHaveText('Message: Ready at noon.');
  });
});

test.describe('popups inside a modal dialog', () => {
  const openOrderDialog = async (page: Page) => {
    await openPage(page, '/controls/dialog', 'Dialog');
    await example(page, 'Menus and selects inside a modal')
      .getByRole('button', { name: 'Open order dialog' })
      .click();
    const dialog = page.getByRole('dialog', { name: 'Order ORD-1042' });
    await expect(dialog).toBeVisible();
    return dialog;
  };

  test('a menu with a submenu and a cascade select open above the modal', async ({ page }) => {
    const dialog = await openOrderDialog(page);

    // A click needs the item to be the top element at its position: it fails when the
    // popup is behind the modal.
    await dialog.getByRole('button', { name: 'More actions' }).click();
    // Hover opens a submenu (a click on an open parent closes it again).
    await page.getByRole('menuitem', { name: 'Move to' }).hover();
    await page.getByRole('menuitem', { name: 'South queue' }).click();
    await expect(dialog.getByText('Last action: South queue')).toBeVisible();

    await dialog.getByRole('button', { name: 'Dialog city' }).click();
    await page.getByRole('menuitem', { name: 'India' }).hover();
    await page.getByRole('menuitem', { name: 'Telangana' }).hover();
    await page.getByRole('menuitem', { name: 'Hyderabad' }).click();
    await expect(dialog.getByRole('button', { name: 'Dialog city' })).toHaveText(
      'India / Telangana / Hyderabad',
    );
    await expect(dialog).toBeVisible();
  });

  test('a right-click menu opens above the modal and takes a click', async ({ page }) => {
    const dialog = await openOrderDialog(page);

    await dialog.getByText('Last action: none').click({ button: 'right' });
    await page.getByRole('menuitem', { name: 'Assign to me' }).click();
    await expect(dialog.getByText('Last action: Assign to me')).toBeVisible();

    // The menu is inside the dialog, so the keyboard reaches it too.
    await dialog.getByText('Last action: Assign to me').click({ button: 'right' });
    await page.getByRole('menuitem', { name: 'Move to' }).hover();
    await page.getByRole('menuitem', { name: 'North queue' }).click();
    await expect(dialog.getByText('Last action: North queue')).toBeVisible();
  });

  test('the menu takes keys inside the modal and Escape closes only the menu', async ({ page }) => {
    const dialog = await openOrderDialog(page);
    const trigger = dialog.getByRole('button', { name: 'More actions' });

    await trigger.focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('menuitem', { name: 'Assign to me' })).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(page.getByRole('menuitem', { name: 'Move to' })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('menu')).toHaveCount(0);
    await expect(trigger).toBeFocused();
    // The dialog is still open after the first Escape.
    await expect(dialog).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
  });
});

test.describe('confirm', () => {
  test('asks before a delete, starts on the safe choice and resolves false on Escape', async ({
    page,
  }) => {
    await openPage(page, '/controls/confirm', 'Confirm');
    const live = example(page, 'Confirm dialog');
    const trigger = live.getByRole('button', { name: 'Delete order' });
    await trigger.click();

    // One element only has the role: the host element must not repeat it.
    const confirm = page.getByRole('alertdialog');
    await expect(confirm).toHaveCount(1);
    await expect(confirm).toBeVisible();
    await expect(confirm).toHaveAccessibleName('Delete order ORD-1042?');
    await expect(confirm).toContainText('You cannot undo this.');
    await expect(confirm.getByRole('button', { name: 'Cancel' })).toBeFocused();
    await tabStaysInside(page, confirm, 4);

    await page.keyboard.press('Escape');
    await expect(confirm).toBeHidden();
    await expect(live.getByRole('status')).toHaveText('Result: kept');
    await expect(trigger).toBeFocused();
  });

  test('resolves true on accept and false on reject', async ({ page }) => {
    await openPage(page, '/controls/confirm', 'Confirm');
    const live = example(page, 'Confirm dialog');
    const confirm = page.getByRole('alertdialog');

    await live.getByRole('button', { name: 'Delete order' }).click();
    await confirm.getByRole('button', { name: 'Delete', exact: true }).click();
    await expect(confirm).toBeHidden();
    await expect(live.getByRole('status')).toHaveText('Result: deleted');

    await live.getByRole('button', { name: 'Delete order' }).click();
    await confirm.getByRole('button', { name: 'Cancel' }).click();
    await expect(confirm).toBeHidden();
    await expect(live.getByRole('status')).toHaveText('Result: kept');

    // The close button of the header rejects too.
    await live.getByRole('button', { name: 'Delete order' }).click();
    await confirm.getByRole('button', { name: 'Close', exact: true }).click();
    await expect(confirm).toBeHidden();
    await expect(live.getByRole('status')).toHaveText('Result: kept');
  });

  test('prompt focuses the field with the value selected, checks it and resolves the value', async ({
    page,
  }) => {
    await openPage(page, '/controls/confirm', 'Confirm');
    const live = example(page, 'Prompt for a value');
    const trigger = live.getByRole('button', { name: 'Rename file' });
    const status = live.getByRole('status');
    await trigger.click();

    const prompt = page.getByRole('alertdialog', { name: 'Rename file' });
    const field = prompt.getByRole('textbox', { name: 'File name' });
    await expect(field).toBeFocused();
    await expect(field).toHaveValue('Q4 report.pdf');
    // The start value is selected: typing replaces it.
    expect(
      await field.evaluate((el: HTMLInputElement) => [el.selectionStart, el.selectionEnd]),
    ).toEqual([0, 'Q4 report.pdf'.length]);
    await tabStaysInside(page, prompt, 4);

    // required: an empty value keeps the question open, with an announced error on the field.
    await field.fill('');
    await prompt.getByRole('button', { name: 'Rename' }).click();
    await expect(prompt.getByRole('alert')).toHaveText('Enter a value.');
    await expect(field).toHaveAttribute('aria-invalid', 'true');
    await expect(field).toHaveAccessibleDescription('Enter a value.');
    await expect(field).toBeFocused();

    // validate: the error text of the page.
    await field.fill('Q4/report.pdf');
    await expect(prompt.getByRole('alert')).toHaveCount(0);
    await page.keyboard.press('Enter');
    await expect(prompt.getByRole('alert')).toContainText('A file name cannot contain');
    await expect(prompt).toBeVisible();

    await field.fill('Q4 summary.pdf');
    await page.keyboard.press('Enter');
    await expect(prompt).toBeHidden();
    await expect(status).toHaveText('Prompt result: renamed to Q4 summary.pdf');
    await expect(trigger).toBeFocused();

    // The next prompt starts with the new name; Escape resolves null.
    await trigger.click();
    await expect(field).toHaveValue('Q4 summary.pdf');
    await page.keyboard.press('Escape');
    await expect(prompt).toBeHidden();
    await expect(status).toHaveText('Prompt result: cancelled');
  });

  test('prompt with a target asks in a popup, named by its message', async ({ page }) => {
    await openPage(page, '/controls/confirm', 'Confirm');
    const live = example(page, 'Prompt for a value');
    const trigger = live.getByRole('button', { name: 'Add a note' });
    await trigger.click();

    const popup = page.getByRole('alertdialog', { name: 'Note for order ORD-1042' });
    const field = popup.getByRole('textbox', { name: 'Note for order ORD-1042' });
    await expect(field).toBeFocused();
    await expect(field).toHaveAttribute('placeholder', 'For example: call before delivery');
    await field.fill('Call before delivery');
    await popup.getByRole('button', { name: 'Add' }).click();
    await expect(popup).toBeHidden();
    await expect(live.getByRole('status')).toHaveText('Prompt result: note: Call before delivery');
    await expect(trigger).toBeFocused();
  });

  test('defaultFocus, labels and acknowledge-only change the buttons', async ({ page }) => {
    await openPage(page, '/controls/confirm', 'Confirm');
    const live = example(page, 'Focus, labels and acknowledge-only');
    const confirm = page.getByRole('alertdialog');

    await live.getByRole('button', { name: 'Publish price list' }).click();
    await expect(confirm.getByRole('button', { name: 'Publish' })).toBeFocused();
    await expect(confirm.getByRole('button', { name: 'Not yet' })).toBeVisible();
    await confirm.getByRole('button', { name: 'Not yet' }).click();
    await expect(confirm).toBeHidden();
    await expect(example(page, 'Confirm dialog').getByRole('status')).toHaveText(
      'Result: not published',
    );

    await live.getByRole('button', { name: 'Show notice' }).click();
    await expect(confirm).toContainText('The portal is read-only');
    await expect(confirm.getByRole('button', { name: 'Cancel' })).toHaveCount(0);
    await confirm.getByRole('button', { name: 'Got it' }).focus();
    await page.keyboard.press('Enter');
    await expect(confirm).toBeHidden();
  });

  test('buttonOrder accept-first changes the DOM and Tab order, not the first focus', async ({
    page,
  }) => {
    await openPage(page, '/controls/confirm', 'Confirm');
    const live = example(page, 'Accept button first');
    const confirm = page.getByRole('alertdialog');

    await live.getByRole('button', { name: 'Save draft' }).click();
    const footer = confirm.locator('.star-dialog__footer');
    await expect(footer.getByRole('button')).toHaveText(['Save', 'Cancel']);
    await expect(confirm.getByRole('button', { name: 'Cancel' })).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(confirm.getByRole('button', { name: 'Save' })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(confirm).toBeHidden();
    await expect(example(page, 'Confirm dialog').getByRole('status')).toHaveText('Result: saved');
  });

  test('a confirm popup opens next to the button, takes the focus and resolves', async ({
    page,
  }) => {
    await openPage(page, '/controls/confirm', 'Confirm');
    const live = example(page, 'Confirm popup');
    const trigger = live.getByRole('button', { name: 'Archive' });
    const popup = page.locator('.star-popover');

    await trigger.click();
    await expect(popup).toBeVisible();
    // A popup, not a dialog: the confirm dialog stays closed.
    await expect(page.locator('star-confirm-host dialog')).toBeHidden();
    await expect(popup).toContainText('You can restore it from the archive.');
    await expect(popup.getByRole('button', { name: 'Cancel' })).toBeFocused();
    const box = (await popup.boundingBox())!;
    const anchor = (await trigger.boundingBox())!;
    expect(Math.abs(box.y - (anchor.y + anchor.height))).toBeLessThan(24);

    await popup.getByRole('button', { name: 'Archive' }).click();
    await expect(popup).toBeHidden();
    await expect(live.getByRole('status')).toHaveText('Archive result: archived');
  });

  test('a confirm popup rejects on Escape and on a click outside', async ({ page }) => {
    await openPage(page, '/controls/confirm', 'Confirm');
    const live = example(page, 'Confirm popup');
    const trigger = live.getByRole('button', { name: 'Archive' });
    const popup = page.locator('.star-popover');

    await trigger.click();
    await expect(popup).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(popup).toBeHidden();
    await expect(live.getByRole('status')).toHaveText('Archive result: kept');
    await expect(trigger).toBeFocused();

    await trigger.click();
    await expect(popup).toBeVisible();
    await page.getByRole('heading', { level: 1, name: 'Confirm' }).click();
    await expect(popup).toBeHidden();
    await expect(live.getByRole('status')).toHaveText('Archive result: kept');
  });

  test('a danger popup on a row is named by its message, traps Tab and returns the focus', async ({
    page,
  }) => {
    await openPage(page, '/controls/confirm', 'Confirm');
    const live = example(page, 'Delete from a row');
    const trigger = live.getByRole('button', { name: 'Delete INV-2042' });
    const popup = page.getByRole('alertdialog', { name: 'Delete invoice INV-2042?' });

    await trigger.click();
    await expect(popup).toBeVisible();
    await expect(popup).toHaveAttribute('aria-modal', 'false');
    await expect(popup.getByRole('button', { name: 'Cancel' })).toBeFocused();
    await expect(popup.getByRole('button', { name: 'Delete' })).toHaveClass(/star-btn--danger/);
    await page.keyboard.press('Tab');
    await expect(popup.getByRole('button', { name: 'Delete' })).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(popup.getByRole('button', { name: 'Cancel' })).toBeFocused();

    await popup.getByRole('button', { name: 'Cancel' }).click();
    await expect(popup).toBeHidden();
    await expect(trigger).toBeFocused();
    await expect(live.getByRole('status')).toHaveText('Invoice result: INV-2042 kept');

    await trigger.click();
    await popup.getByRole('button', { name: 'Delete' }).click();
    await expect(popup).toBeHidden();
    await expect(live.getByRole('status')).toHaveText('Invoice result: INV-2042 deleted');
    await expect(trigger).toHaveCount(0);
  });
});

test.describe('bottom sheet', () => {
  test('opens a component at the bottom edge, traps Tab, resolves and returns the focus', async ({
    page,
  }) => {
    await openPage(page, '/controls/bottom-sheet', 'Bottom sheet');
    const live = example(page, 'Sheet from a component');
    const trigger = live.getByRole('button', { name: 'Export invoice' });
    const sheet = page.getByRole('dialog', { name: 'Export invoice INV-2041' });

    await trigger.focus();
    await page.keyboard.press('Enter');
    await expect(sheet).toBeVisible();
    await expect(sheet.getByRole('button', { name: 'PDF' })).toBeFocused();
    const box = (await sheet.boundingBox())!;
    const viewport = page.viewportSize()!;
    // Wait for the slide-up transition, then the sheet touches the bottom edge.
    await expect
      .poll(async () => {
        const current = (await sheet.boundingBox())!;
        return Math.round(current.y + current.height);
      })
      .toBe(viewport.height);
    expect(box.width).toBeLessThanOrEqual(640 + 1);
    await tabStaysInside(page, sheet, 5);

    await sheet.getByRole('button', { name: 'CSV' }).click();
    await expect(sheet).toBeHidden();
    await expect(live.getByRole('status')).toHaveText('Export format: CSV');
    await expect(trigger).toBeFocused();

    await trigger.click();
    await expect(sheet).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(sheet).toBeHidden();
    await expect(live.getByRole('status')).toHaveText('Export format: cancelled');
    await expect(trigger).toBeFocused();

    await trigger.click();
    await expect(sheet).toBeVisible();
    await page.mouse.click(4, 4);
    await expect(sheet).toBeHidden();
    await expect(live.getByRole('status')).toHaveText('Export format: cancelled');
  });

  test('an action sheet resolves with the chosen action and skips disabled ones', async ({
    page,
  }) => {
    await openPage(page, '/controls/bottom-sheet', 'Bottom sheet');
    const live = example(page, 'Action sheet');
    const sheet = page.getByRole('dialog', { name: 'Order ORD-1042 actions' });

    await live.getByRole('button', { name: 'Order actions' }).click();
    await expect(sheet).toBeVisible();
    await expect(sheet.getByRole('listitem')).toHaveCount(4);
    await expect(sheet.getByRole('button', { name: 'Print label' })).toBeDisabled();
    await expect(sheet.getByRole('button', { name: 'Share order' })).toBeFocused();
    await sheet.getByRole('button', { name: 'Cancel order' }).click();
    await expect(sheet).toBeHidden();
    await expect(live.getByRole('status')).toHaveText('Action: cancel');

    await live.getByRole('button', { name: 'Order actions' }).click();
    await sheet.getByRole('button', { name: 'Cancel', exact: true }).click();
    await expect(sheet).toBeHidden();
    await expect(live.getByRole('status')).toHaveText('Action: none');
  });

  test('a template sheet stays open on a backdrop click and closes on Escape', async ({ page }) => {
    await openPage(page, '/controls/bottom-sheet', 'Bottom sheet');
    const live = example(page, 'Template and options');
    const sheet = page.getByRole('dialog', { name: 'Projects' });

    await live.getByRole('button', { name: 'Pick a project' }).click();
    await expect(sheet).toBeVisible();
    await page.mouse.click(4, 4);
    await expect(sheet).toBeVisible();
    await sheet.getByRole('button', { name: 'North depot' }).click();
    await expect(sheet).toBeHidden();
    await expect(live.getByRole('status')).toHaveText('Project: North depot');

    await live.getByRole('button', { name: 'Pick a project' }).click();
    await expect(sheet).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(sheet).toBeHidden();
    await expect(live.getByRole('status')).toHaveText('Project: none');
  });
});

test.describe('drawer', () => {
  test('opens, puts the focus inside, traps Tab, closes with Escape and returns the focus', async ({
    page,
  }) => {
    await openPage(page, '/controls/drawer', 'Drawer');
    const trigger = example(page, 'Details drawer').getByRole('button', { name: 'Open details' });
    const drawer = page.getByRole('dialog', { name: 'Order ORD-1042' });
    await expect(drawer).toBeHidden();

    await trigger.focus();
    await page.keyboard.press('Enter');
    await expect(drawer).toBeVisible();
    await expect(drawer).toHaveClass(/star-drawer--right/);
    await expect(drawer.getByLabel('Close', { exact: true })).toBeFocused();
    await tabStaysInside(page, drawer, 6);

    await page.keyboard.press('Escape');
    await expect(drawer).toBeHidden();
    await expect(trigger).toBeFocused();
  });

  test('closes with the footer button, and a backdrop click closes it with dismissableMask', async ({
    page,
  }) => {
    await openPage(page, '/controls/drawer', 'Drawer');
    const trigger = example(page, 'Details drawer').getByRole('button', { name: 'Open details' });
    const drawer = page.getByRole('dialog', { name: 'Order ORD-1042' });

    await trigger.click();
    await expect(drawer).toBeVisible();
    // A click inside the drawer does not close it.
    await drawer.getByText('Orchard Supply, 12 items, ships on Friday.').click();
    await expect(drawer).toBeVisible();
    await drawer.getByRole('button', { name: 'Close', exact: true }).last().click();
    await expect(drawer).toBeHidden();

    await trigger.click();
    await expect(drawer).toBeVisible();
    await clickBackdrop(page);
    await expect(drawer).toBeHidden();
    await expect(trigger).toBeFocused();
  });

  test('is pinned to the edge of its position and has the given size', async ({ page }) => {
    await openPage(page, '/controls/drawer', 'Drawer');
    const live = example(page, 'Position and size');
    const view = page.viewportSize()!;

    for (const position of ['left', 'right', 'top', 'bottom'] as const) {
      await live.getByRole('button', { name: position, exact: true }).click();
      const drawer = page.getByRole('dialog', { name: `Drawer at the ${position}` });
      await expect(drawer).toBeVisible();
      await expect(drawer).toHaveClass(new RegExp(`star-drawer--${position}`));
      // The slide-in transition ends at the final position.
      await expect
        .poll(
          async () => {
            const box = (await drawer.boundingBox())!;
            return {
              left: Math.round(box.x),
              right: Math.round(box.x + box.width),
              top: Math.round(box.y),
              bottom: Math.round(box.y + box.height),
              width: Math.round(box.width),
              height: Math.round(box.height),
            };
          },
          { message: position },
        )
        .toMatchObject(
          {
            left: { left: 0, width: 352, height: view.height },
            right: { right: view.width, width: 352, height: view.height },
            top: { top: 0, width: view.width, height: 224 },
            bottom: { bottom: view.height, width: view.width, height: 224 },
          }[position],
        );
      await page.keyboard.press('Escape');
      await expect(drawer).toBeHidden();
    }
  });
});

test.describe('drawer modes', () => {
  test('a non-modal drawer leaves the page usable and reports shown and hidden', async ({
    page,
  }) => {
    await openPage(page, '/controls/drawer', 'Drawer');
    const live = example(page, 'Modes');
    await live.getByRole('button', { name: 'Non-modal' }).click();
    const drawer = page.getByRole('dialog', { name: 'Filters' });
    await expect(drawer).toBeVisible();
    expect(await drawer.evaluate((el) => el.matches(':modal'))).toBe(false);
    await expect(live.getByRole('status')).toHaveText('Last event: non-modal shown');
    // The page behind is still usable: the navigation search takes text.
    const search = page.getByRole('searchbox', { name: 'Search pages' });
    await search.fill('toast');
    await expect(search).toHaveValue('toast');
    await search.fill('');
    await drawer.getByRole('button', { name: 'Close', exact: true }).click();
    await expect(drawer).toBeHidden();
    await expect(live.getByRole('status')).toHaveText('Last event: non-modal hidden');

    await live.getByRole('button', { name: 'Full screen' }).click();
    const full = page.getByRole('dialog', { name: 'Invoice INV-2041' });
    await expect(full).toBeVisible();
    const viewport = page.viewportSize()!;
    await expect
      .poll(async () => {
        const { width, height } = await rounded(full);
        return { width, height };
      })
      .toEqual({ width: viewport.width, height: viewport.height });
    await page.keyboard.press('Escape');
    await expect(full).toBeHidden();
    await expect(live.getByRole('status')).toHaveText('Last event: full screen hidden');
  });
});

test.describe('popover', () => {
  test('opens on the button, moves the focus in and returns it on Escape @cross-browser', async ({
    page,
  }) => {
    await openPage(page, '/controls/popover', 'Popover');
    const live = example(page, 'Details popover');
    const anchor = live.getByRole('button', { name: 'Details' });
    const popover = page.getByRole('dialog', { name: 'Order details' });
    await expect(anchor).not.toHaveAttribute('aria-expanded', 'true');

    await anchor.focus();
    await page.keyboard.press('Enter');
    await expect(popover).toBeVisible();
    await expect(anchor).toHaveAttribute('aria-expanded', 'true');
    await expect(anchor).toHaveAttribute('aria-controls', (await popover.getAttribute('id'))!);
    await expect(popover.getByRole('button', { name: 'Close' })).toBeFocused();
    // The panel is below the anchor.
    const panel = (await popover.boundingBox())!;
    const box = (await anchor.boundingBox())!;
    expect(panel.y).toBeGreaterThanOrEqual(box.y + box.height);

    await page.keyboard.press('Escape');
    await expect(popover).toBeHidden();
    await expect(anchor).toHaveAttribute('aria-expanded', 'false');
    await expect(anchor).toBeFocused();
  });

  test('closes with its own button, with a click on the anchor and with a click outside @cross-browser', async ({
    page,
  }) => {
    await openPage(page, '/controls/popover', 'Popover');
    const anchor = example(page, 'Details popover').getByRole('button', { name: 'Details' });
    const popover = page.getByRole('dialog', { name: 'Order details' });

    await anchor.click();
    await expect(popover).toBeVisible();
    await popover.getByRole('button', { name: 'Close' }).click();
    await expect(popover).toBeHidden();
    await expect(anchor).toBeFocused();

    // A second click on the anchor closes it again.
    await anchor.click();
    await expect(popover).toBeVisible();
    await anchor.click();
    await expect(popover).toBeHidden();

    await anchor.click();
    await expect(popover).toBeVisible();
    await page.getByRole('heading', { level: 1, name: 'Popover' }).click();
    await expect(popover).toBeHidden();
    await expect(anchor).toHaveAttribute('aria-expanded', 'false');
  });

  test('puts the focus on the first field and reports shown and hidden', async ({ page }) => {
    await openPage(page, '/controls/popover', 'Popover');
    const live = example(page, 'Field in a popover');
    const popover = page.getByRole('dialog', { name: 'Rename order' });
    await expect(live.getByRole('status')).toHaveText('Popover: closed');

    await live.getByRole('button', { name: 'Rename order' }).click();
    await expect(popover).toBeVisible();
    await expect(popover.getByRole('textbox', { name: 'Order name' })).toBeFocused();
    await expect(live.getByRole('status')).toHaveText('Popover: open');

    await page.keyboard.press('Escape');
    await expect(popover).toBeHidden();
    await expect(live.getByRole('status')).toHaveText('Popover: closed');
    await expect(live.getByRole('button', { name: 'Rename order' })).toBeFocused();
  });

  test('stays open on a click outside with dismissable off and keeps the focus @cross-browser', async ({
    page,
  }) => {
    await openPage(page, '/controls/popover', 'Popover');
    const anchor = example(page, 'Keep it open').getByRole('button', { name: 'Toggle tip' });
    const popover = page.getByRole('dialog', { name: 'Tip' });

    await anchor.click();
    await expect(popover).toBeVisible();
    // focusOnShow is off: the focus stays on the button.
    await expect(anchor).toBeFocused();

    await page.getByRole('heading', { level: 1, name: 'Popover' }).click();
    await page.waitForTimeout(300);
    await expect(popover).toBeVisible();

    await anchor.click();
    await expect(popover).toBeHidden();
  });

  test('position below-end lines up the end edges, follows right-to-left and flips above', async ({
    page,
  }) => {
    await openPage(page, '/controls/popover', 'Popover');
    const anchor = example(page, 'Open at the end edge').getByRole('button', { name: 'Saved' });
    const popover = page.getByRole('dialog', { name: 'Saved views' });

    /** Opens the popover and polls until it is placed: the overlay positions it after render. */
    async function placement() {
      await anchor.click();
      await expect(popover).toBeVisible();
      await expect(popover.getByRole('button', { name: 'Save current view' })).toBeVisible();
      let result = { below: false, above: false, start: Infinity, end: Infinity };
      await expect
        .poll(async () => {
          const a = (await anchor.boundingBox())!;
          const p = (await popover.boundingBox())!;
          result = {
            below: p.y >= a.y + a.height,
            above: p.y + p.height <= a.y,
            start: Math.abs(p.x - a.x),
            end: Math.abs(p.x + p.width - (a.x + a.width)),
          };
          return result.below || result.above;
        })
        .toBe(true);
      await page.keyboard.press('Escape');
      await expect(popover).toBeHidden();
      return result;
    }

    // Left to right, room below: below the button, the right edges line up.
    await anchor.evaluate((el) => el.scrollIntoView({ block: 'center' }));
    const ltr = await placement();
    expect(ltr.below).toBe(true);
    expect(ltr.end).toBeLessThan(2);

    // Right to left: `end` is the left edge.
    await page.evaluate(() => document.documentElement.setAttribute('dir', 'rtl'));
    await anchor.evaluate((el) => el.scrollIntoView({ block: 'center' }));
    const rtl = await placement();
    expect(rtl.below).toBe(true);
    expect(rtl.start).toBeLessThan(2);
    await page.evaluate(() => document.documentElement.setAttribute('dir', 'ltr'));

    // No room below the button: the panel opens above it, end edges still lined up.
    await anchor.evaluate((el) => el.scrollIntoView({ block: 'end' }));
    const flipped = await placement();
    expect(flipped.above).toBe(true);
    expect(flipped.end).toBeLessThan(2);
  });

  test('the saved views example keeps the focus in the panel after a delete', async ({ page }) => {
    await openPage(page, '/controls/popover', 'Popover');
    const anchor = example(page, 'Open at the end edge').getByRole('button', { name: 'Saved' });
    const popover = page.getByRole('dialog', { name: 'Saved views' });
    await anchor.click();
    await expect(popover).toBeVisible();

    // The next delete button gets the focus; after the last row, the previous one.
    await popover.getByRole('button', { name: 'Delete Open orders' }).click();
    await expect(popover.getByRole('button', { name: 'Delete Late shipments' })).toBeFocused();
    await popover.getByRole('button', { name: 'Delete This week' }).click();
    await expect(popover.getByRole('button', { name: 'Delete Late shipments' })).toBeFocused();
    // With no row left, "Save current view" gets the focus, and the panel stays open.
    await page.keyboard.press('Enter');
    await expect(popover.getByRole('button', { name: 'Save current view' })).toBeFocused();
    await expect(popover).toBeVisible();
  });
});

test.describe('tooltip', () => {
  const tooltip = (page: Page) => page.getByRole('tooltip');

  test('shows on hover, links the element with aria-describedby and hides on leave', async ({
    page,
  }) => {
    await openPage(page, '/controls/tooltip', 'Tooltip');
    const host = example(page, 'Positions').locator('star-button', { hasText: 'Top' });
    // The description goes to the native button that takes the focus, not to the host (#200).
    const button = host.getByRole('button');
    await expect(tooltip(page)).toHaveCount(0);
    await expect(button).not.toHaveAttribute('aria-describedby', /.+/);

    await host.hover();
    await expect(tooltip(page)).toHaveText('Shown on hover and focus');
    const id = await tooltip(page).getAttribute('id');
    expect(id).toBeTruthy();
    await expect(button).toHaveAttribute('aria-describedby', id!);
    await expect(button).toHaveAccessibleDescription('Shown on hover and focus');
    await expect(host).not.toHaveAttribute('aria-describedby', /.+/);

    await page.mouse.move(0, 0);
    await expect(tooltip(page)).toHaveCount(0);
    await expect(button).not.toHaveAttribute('aria-describedby', /.+/);
  });

  test('shows on keyboard focus and hides on Escape while the focus stays @cross-browser', async ({
    page,
  }) => {
    await openPage(page, '/controls/tooltip', 'Tooltip');
    const button = example(page, 'Icon button').getByRole('button', { name: 'Export orders' });

    await button.focus();
    await expect(tooltip(page)).toHaveText('Export orders to CSV');
    await page.keyboard.press('Escape');
    await expect(tooltip(page)).toHaveCount(0);
    await expect(button).toBeFocused();

    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Tab');
    await expect(tooltip(page)).toHaveText('Export orders to CSV');
    await page.keyboard.press('Tab');
    await expect(tooltip(page)).toHaveCount(0);
  });

  test('is placed on the side of starTooltipPosition', async ({ page }) => {
    await openPage(page, '/controls/tooltip', 'Tooltip');
    const live = example(page, 'Positions');
    const place = async (name: string) => {
      const button = live.getByRole('button', { name, exact: true });
      await button.hover();
      await expect(tooltip(page)).toBeVisible();
      const panel = (await tooltip(page).boundingBox())!;
      const anchor = (await button.boundingBox())!;
      await page.mouse.move(0, 0);
      await expect(tooltip(page)).toHaveCount(0);
      return { panel, anchor };
    };

    const top = await place('Top');
    expect(top.panel.y + top.panel.height).toBeLessThanOrEqual(top.anchor.y);
    const bottom = await place('Bottom');
    expect(bottom.panel.y).toBeGreaterThanOrEqual(bottom.anchor.y + bottom.anchor.height);
    const left = await place('Left');
    expect(left.panel.x + left.panel.width).toBeLessThanOrEqual(left.anchor.x);
    const right = await place('Right');
    expect(right.panel.x).toBeGreaterThanOrEqual(right.anchor.x + right.anchor.width);
  });

  test('a disabled tooltip never shows, and a show delay of 0 shows at once', async ({ page }) => {
    await openPage(page, '/controls/tooltip', 'Tooltip');
    const live = example(page, 'Delay and disabled');

    await live.getByRole('button', { name: 'Disabled tooltip' }).hover();
    await page.waitForTimeout(700);
    await expect(tooltip(page)).toHaveCount(0);
    await page.mouse.move(0, 0);

    await live.getByRole('button', { name: 'No delay' }).hover();
    await expect(tooltip(page)).toHaveText('Appears at once');
  });
});

test.describe('toast', () => {
  const stack = (page: Page) => page.getByRole('region', { name: 'Notifications' });

  test('shows a success message as a status with a summary and a detail', async ({ page }) => {
    await openPage(page, '/controls/toast', 'Toast');
    const live = example(page, 'Severities');
    await expect(stack(page)).toBeHidden();

    await live.getByRole('button', { name: 'Success' }).click();
    const message = stack(page).getByRole('status');
    await expect(message).toBeVisible();
    await expect(message).toContainText('Order sent');
    await expect(message).toContainText('The customer gets it by email.');
    await message.getByRole('button', { name: 'Close' }).click();
    await expect(message).toHaveCount(0);
    await expect(stack(page)).toBeHidden();
  });

  test('shows an error message as an alert and the other severities as status', async ({
    page,
  }) => {
    await openPage(page, '/controls/toast', 'Toast');
    const live = example(page, 'Severities');

    await live.getByRole('button', { name: 'Error' }).click();
    const alert = stack(page).getByRole('alert');
    await expect(alert).toBeVisible();
    await expect(alert).toContainText('Sync failed');

    await live.getByRole('button', { name: 'Info' }).click();
    await live.getByRole('button', { name: 'Warn' }).click();
    await expect(stack(page).getByRole('status')).toHaveCount(2);
    await expect(stack(page).getByRole('alert')).toHaveCount(1);

    await alert.getByRole('button', { name: 'Close' }).click();
    await expect(alert).toHaveCount(0);
    await expect(stack(page).getByRole('status')).toHaveCount(2);
  });

  test('closes a timed message by itself, and a sticky message stays', async ({ page }) => {
    await openPage(page, '/controls/toast', 'Toast');
    const live = example(page, 'Sticky and timed messages');

    await live.getByRole('button', { name: 'Sticky message' }).click();
    await live.getByRole('button', { name: 'Two second message' }).click();
    const quick = stack(page).getByRole('status').filter({ hasText: 'Quick note' });
    const sticky = stack(page).getByRole('status').filter({ hasText: 'Stock is low' });
    await expect(quick).toBeVisible();
    await expect(sticky).toBeVisible();

    await expect(quick).toHaveCount(0, { timeout: 6000 });
    await expect(sticky).toBeVisible();

    await live.getByRole('button', { name: 'Clear all' }).click();
    await expect(sticky).toHaveCount(0);
  });

  test('pauses the close timer while the pointer is on the message', async ({ page }) => {
    await openPage(page, '/controls/toast', 'Toast');
    const live = example(page, 'Sticky and timed messages');

    await live.getByRole('button', { name: 'Two second message' }).click();
    const quick = stack(page).getByRole('status').filter({ hasText: 'Quick note' });
    await expect(quick).toBeVisible();
    await quick.hover();
    // The life is 2 seconds: after 3.5 seconds a running timer has removed the message.
    await page.waitForTimeout(3500);
    await expect(quick).toBeVisible();

    await page.mouse.move(0, 0);
    await expect(quick).toHaveCount(0, { timeout: 6000 });
  });

  test('ignores an identical message while the first one is visible', async ({ page }) => {
    await openPage(page, '/controls/toast', 'Toast');
    await example(page, 'Duplicate messages').getByRole('button', { name: 'Save twice' }).click();
    await expect(stack(page).getByRole('status').filter({ hasText: 'Saved' })).toHaveCount(1);
  });

  test('an outlet with preventDuplicates shows a message once, and closed reports the reason', async ({
    page,
  }) => {
    await openPage(page, '/controls/toast', 'Toast');
    const remind = example(page, 'Duplicates per outlet').getByRole('button', {
      name: 'Show reminder',
    });
    await remind.click();
    const reminder = page.locator('.star-toast', { hasText: 'Check the open invoices' });
    await expect(reminder).toHaveCount(1);
    await reminder.getByRole('button', { name: 'Close' }).click();
    await expect(reminder).toHaveCount(0);
    await remind.click();
    await expect(reminder).toHaveCount(0);

    const live = example(page, 'Close events and narrow windows');
    await live.getByRole('button', { name: 'Show a 3 second note' }).click();
    const note = page.locator('.star-toast', { hasText: 'Note 1' });
    await note.getByRole('button', { name: 'Close' }).click();
    await expect(live.locator('.docs-output')).toHaveText('Last close: Note 1: close');
    await live.getByRole('button', { name: 'Show a 3 second note' }).click();
    await live.getByRole('button', { name: 'Clear notes' }).click();
    await expect(live.locator('.docs-output')).toHaveText('Last close: Note 2: clear');
  });

  test('removes a message with Enter on its close button', async ({ page }) => {
    await openPage(page, '/controls/toast', 'Toast');
    const live = example(page, 'Sticky and timed messages');
    await live.getByRole('button', { name: 'Sticky message' }).click();
    const sticky = stack(page).getByRole('status').filter({ hasText: 'Stock is low' });
    await expect(sticky).toBeVisible();

    // The stack is last in the page: focus the close button directly, then use the keyboard.
    await sticky.getByRole('button', { name: 'Close' }).focus();
    await page.keyboard.press('Enter');
    await expect(sticky).toHaveCount(0);
  });
});

test.describe('overlay pages', () => {
  for (const [path, heading] of [
    ['dialog', 'Dialog'],
    ['confirm', 'Confirm'],
    ['drawer', 'Drawer'],
    ['bottom-sheet', 'Bottom sheet'],
    ['popover', 'Popover'],
    ['tooltip', 'Tooltip'],
    ['toast', 'Toast'],
  ] as const) {
    test(`${path} page opens without console errors and lists its API`, async ({ page }) => {
      const errors = collectErrors(page);
      await openPage(page, `/controls/${path}`, heading);
      await expect(page.getByRole('heading', { level: 2, name: 'API' })).toBeVisible();
      expect(errors).toEqual([]);
    });
  }
});

/**
 * A dialog or a sheet from a service lives in the body, outside the page. The page loads its own
 * styles per route, so it closes these overlays when it goes: no overlay stays open (and
 * unstyled) on the next page.
 */
test.describe('service overlays close when the page goes', () => {
  for (const [path, label, heading, trigger, name] of [
    ['dialog', 'Dialog', 'Dialog from code', 'Edit note', 'Edit note'],
    ['bottom-sheet', 'Bottom sheet', 'Sheet from a component', 'Export invoice', /Export invoice/],
  ] as const) {
    test(`${path}: Back closes the open overlay`, async ({ page }) => {
      await openPage(page, '/controls/button', 'Button');
      // The page is prerendered: wait for hydration, then move to the page in the client.
      await expect(page.locator('[ngh]')).toHaveCount(0, { timeout: 15_000 });
      await openFromNav(page, label);
      await expect(page.getByRole('heading', { level: 1, name: label })).toBeVisible();
      await example(page, heading).getByRole('button', { name: trigger }).click();
      const overlay = page.getByRole('dialog', { name });
      await expect(overlay).toBeVisible();

      await page.goBack();
      await expect(page.getByRole('heading', { level: 1, name: 'Button' })).toBeVisible();
      await expect(page.locator('dialog[open]')).toHaveCount(0);
      await expect(overlay).toHaveCount(0);
    });
  }

  test('confirm: Back closes the open question of the page', async ({ page }) => {
    await openPage(page, '/controls/button', 'Button');
    await expect(page.locator('[ngh]')).toHaveCount(0, { timeout: 15_000 });
    await openFromNav(page, 'Confirm');
    await expect(page.getByRole('heading', { level: 1, name: 'Confirm' })).toBeVisible();
    await example(page, 'Confirm dialog').getByRole('button', { name: 'Delete order' }).click();
    const question = page.getByRole('alertdialog');
    await expect(question).toBeVisible();

    await page.goBack();
    await expect(page.getByRole('heading', { level: 1, name: 'Button' })).toBeVisible();
    await expect(page.locator('dialog[open]')).toHaveCount(0);
    await expect(question).toHaveCount(0);
  });

  test('scheduler: Back closes the event editor that the scheduler opened @cross-browser', async ({
    page,
  }) => {
    await openPage(page, '/controls/button', 'Button');
    await expect(page.locator('[ngh]')).toHaveCount(0, { timeout: 15_000 });
    await openFromNav(page, 'Scheduler');
    await expect(page.getByRole('heading', { level: 1, name: 'Scheduler' })).toBeVisible();
    // A held press with `page.mouse` reaches the page only after the cross-fade of the page
    // change (the scroll and the layout are final before the new page shows).
    await skipWithoutActiveViewTransition(page);
    await pageTransitionDone(page);
    // A held click on a booking of the timeline opens the edit editor (StarDialogService).
    const rooms = example(page, 'Rooms on a timeline, with the editor');
    const booking = rooms.getByRole('button', { name: /^Team meeting, / });
    await booking.scrollIntoViewIfNeeded();
    const box = (await booking.boundingBox())!;
    await page.mouse.move(box.x + Math.min(box.width / 2, 20), box.y + box.height / 2);
    await page.mouse.down();
    await page.waitForTimeout(150);
    await page.mouse.up();
    const editor = page.getByRole('dialog', { name: 'Edit event' });
    await expect(editor).toBeVisible();

    await page.goBack();
    await expect(page.getByRole('heading', { level: 1, name: 'Button' })).toBeVisible();
    await expect(page.locator('dialog[open]')).toHaveCount(0);
    await expect(editor).toHaveCount(0);
  });
});

test.describe('dialog transition', () => {
  test('each preset opens and closes, with its closed state in the custom properties', async ({
    page,
  }) => {
    await openPage(page, '/controls/dialog', 'Dialog');
    const live = example(page, 'Transition');
    const expected = {
      scale: { scale: 0.96, translate: 'none', transition: true },
      fade: { scale: 1, translate: 'none', transition: true },
      zoom: { scale: 0.8, translate: 'none', transition: true },
      slide: { scale: 1, translate: '0 1.5rem', transition: true },
      none: { scale: 0.96, translate: 'none', transition: false },
    } as const;
    for (const [preset, values] of Object.entries(expected)) {
      const trigger = live.getByRole('button', { name: preset, exact: true });
      await trigger.click();
      const dialog = page.getByRole('dialog', { name: `Transition ${preset}` });
      await expect(dialog).toBeVisible();
      await expect(dialog).toHaveCSS('opacity', '1');
      const style = await dialog.evaluate((el) => {
        const css = getComputedStyle(el);
        return {
          // A number: the minified CSS writes .96.
          scale: Number(css.getPropertyValue('--star-dialog-enter-scale').trim()),
          translate: css.getPropertyValue('--star-dialog-enter-translate').trim(),
          transition: css.transitionProperty !== 'none' && css.transitionProperty !== 'all',
        };
      });
      expect(style, preset).toEqual(values);
      await page.keyboard.press('Escape');
      await expect(dialog).toBeHidden();
      await expect(trigger).toBeFocused();
    }
  });
});
