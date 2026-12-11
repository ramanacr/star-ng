import { SCREEN_READER, expect, test } from './support';

/**
 * Orca speaks the position in a set ("2 of 3") only with its setting "Speak object position",
 * which is off by default, and it does not say "collapsed" for a closed combo box. On Orca the
 * tests check those in the accessibility tree instead.
 */
const SPEAKS_POSITION = SCREEN_READER !== 'orca';
const position = (text: RegExp): RegExp[] => (SPEAKS_POSITION ? [text] : []);

/**
 * The scenarios of `docs/screen-reader-test-script.md` (#36), with a real screen reader. The
 * patterns accept the wording of NVDA, VoiceOver and Orca; where one of them says something
 * else, the pattern lists each form. They check what a user needs to hear (name, role, state,
 * position), not the exact sentence.
 */

test.describe('screen reader', () => {
  test('form field: label, role and hint', async ({ page, speech }) => {
    await speech.open('/controls/field');
    await speech.tabTo(page.getByRole('textbox', { name: 'Full name' }));
    await speech.expectSpoken(
      /full name/i,
      /edit|entry|text ?field|text/i,
      /as shown on your account/i,
    );
  });

  test('checkbox: name, role, state and the mixed state', async ({ page, speech }) => {
    await speech.open('/controls/checkbox');
    // The example starts checked.
    await speech.tabTo(page.getByRole('checkbox', { name: 'Send me product news' }));
    await speech.expectSpoken(/send me product news/i, /check ?box/i, /\bchecked\b/i);
    await speech.expectNotSpoken(/not checked|unchecked/i);

    await speech.press('Space');
    // VoiceOver reads the polite status of the example ("Subscribed: false") in place of the
    // new state; NVDA and Orca say "not checked".
    await speech.expectSpoken(
      SCREEN_READER === 'voiceover'
        ? /not checked|unchecked|subscribed: false/i
        : /not checked|unchecked/i,
    );
    await expect(page.getByRole('checkbox', { name: 'Send me product news' })).not.toBeChecked();

    await speech.tabTo(page.getByRole('checkbox', { name: 'All regions' }));
    await speech.expectSpoken(/all regions/i, /half checked|mixed|partially checked/i);
  });

  test('radio group: name, checked radio and its position', async ({ page, speech }) => {
    await speech.open('/controls/radio');
    await speech.tabTo(page.getByRole('radio', { name: 'Team' }));
    await speech.expectSpoken(/team/i, /radio/i, /checked|selected/i, ...position(/2 of 3/i));
    await expect(page.getByRole('radiogroup', { name: 'Plan' }).getByRole('radio')).toHaveCount(3);

    await speech.press('ArrowDown');
    await speech.expectSpoken(/business/i, ...position(/3 of 3/i));
    // Orca stays in browse mode on a radio group: the arrow moves its caret to the next radio
    // ("Business. not selected radio button"), and Space selects it.
    if (SCREEN_READER === 'orca') {
      await speech.press('Space');
      await speech.expectSpoken(/(?<!not )(selected|checked)/i);
    }
    await expect(page.getByRole('radio', { name: 'Business' })).toBeChecked();
  });

  test('switch: name, role and state', async ({ page, speech }) => {
    await speech.open('/controls/toggle-switch');
    await speech.tabTo(page.getByRole('switch', { name: 'Email alerts' }));
    await speech.expectSpoken(/email alerts/i, /switch|toggle/i, /\bon\b|checked|pressed/i);

    await speech.press('Space');
    await speech.expectSpoken(/\boff\b|not checked|unchecked|not pressed/i);
  });

  test('select: combo box, options with position, Escape', async ({ page, speech }) => {
    await speech.open('/controls/select');
    const country = page.getByRole('combobox', { name: 'Country', exact: true });
    await speech.tabTo(country);
    await speech.expectSpoken(/country/i, /combo ?box|pop-?up|list ?box/i);
    if (SCREEN_READER === 'orca') await expect(country).toHaveAttribute('aria-expanded', 'false');
    else await speech.expectSpoken(/collapsed/i);

    // The open list is read as a list with the highlighted option and its position. NVDA and
    // VoiceOver do not say "expanded" when the list opens; the state is in aria-expanded.
    // VoiceOver with WebKit says "Germany (1 of 6)" for the first option, but its hint ("You are
    // currently on a selectable…") often replaces that announcement, so there it checks the name.
    await speech.press('Alt+ArrowDown');
    const listPosition = SCREEN_READER === 'voiceover' ? [] : position(/1 of \d/i);
    await speech.expectSpoken(/germany/i, ...listPosition);
    await expect(country).toHaveAttribute('aria-expanded', 'true');
    const listId = await country.getAttribute('aria-controls');
    await expect(page.locator(`[id="${listId}"]`).getByRole('option')).toHaveCount(6);

    await speech.press('ArrowDown');
    await expect(country).toHaveAttribute('aria-activedescendant', /.+/);
    const active = await country.getAttribute('aria-activedescendant');
    // The first word of the highlighted option, for example "Austria".
    const option = ((await page.locator(`[id="${active}"]`).textContent()) ?? '')
      .trim()
      .split(/\s+/)[0];
    expect(option).not.toBe('');
    await speech.expectSpoken(
      new RegExp(option.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'),
      ...(listPosition.length ? [/2 of \d/i] : []),
    );

    // In focus mode NVDA keeps the first Escape to switch to browse mode (it passes Escape on to
    // the page only for menus), so an NVDA user presses it twice. The second one closes the list.
    await speech.press('Escape');
    if (SCREEN_READER === 'nvda') {
      await expect(country).toHaveAttribute('aria-expanded', 'true');
      await speech.press('Escape');
    }
    await expect(country).toBeFocused();
    await expect(country).toHaveAttribute('aria-expanded', 'false');
  });

  test('tabs: selected tab, position and a disabled tab', async ({ page, speech }) => {
    await speech.open('/controls/tabs');
    const tablist = page.getByRole('tablist', { name: 'Order sections' });
    await speech.tabTo(tablist.getByRole('tab', { name: /Details/ }));
    await speech.expectSpoken(/details/i, /\btab\b/i, ...position(/1 of 4/i));
    await expect(tablist.getByRole('tab')).toHaveCount(4);

    await speech.press('ArrowRight');
    await speech.expectSpoken(/items/i, ...position(/2 of 4/i));
  });

  test('menu: trigger, items with position, Escape returns focus', async ({ page, speech }) => {
    await speech.open('/controls/menu');
    const file = page.getByRole('button', { name: 'File', exact: true });
    await speech.tabTo(file);
    await speech.expectSpoken(/file/i, /menu|pop-?up|button/i);

    const fileMenu = page
      .getByRole('menu')
      .filter({ has: page.getByRole('menuitem', { name: 'New file' }) });
    await speech.press('Enter');
    await expect(page.getByRole('menuitem', { name: 'New file' })).toBeFocused();
    await expect(fileMenu.getByRole('menuitem')).toHaveCount(4);
    // NVDA leaves out the role of a menu item ("New file, 1 of 4"); Orca says "menu. New file".
    await speech.expectSpoken(/new file/i, SPEAKS_POSITION ? /menu ?item|1 of 4/i : /menu/i);

    await speech.press('ArrowDown');
    await speech.expectSpoken(/open folder/i);

    await speech.press('Escape');
    await expect(file).toBeFocused();
  });

  test('dialog: name and role on open, focus returns on Escape', async ({ page, speech }) => {
    await speech.open('/controls/dialog');
    const trigger = page.getByRole('button', { name: 'Edit order', exact: true });
    await speech.tabTo(trigger);

    // Orca reads the name and the content of the dialog, not the word "dialog".
    await speech.press('Enter');
    await speech.expectSpoken(/edit order ORD-1042/i);
    if (SCREEN_READER !== 'orca') await speech.expectSpoken(/dialog/i);
    await expect(page.getByRole('dialog', { name: 'Edit order ORD-1042' })).toBeVisible();

    await speech.press('Escape');
    await expect(trigger).toBeFocused();
    await speech.expectSpoken(/edit order/i);
  });

  test('confirm: alert dialog with the question as its description', async ({ page, speech }) => {
    await speech.open('/controls/confirm');
    await speech.tabTo(page.getByRole('button', { name: 'Publish price list' }));

    // The alertdialog is named by its header and described by its question. NVDA and Orca read
    // both when the focus moves to the button. VoiceOver reads the name and the role only; its
    // users read the question with the VoiceOver cursor, as the test does.
    await speech.press('Enter');
    await speech.expectSpoken(/publish the price list/i);
    if (SCREEN_READER === 'voiceover') {
      await speech.readBackUntil(/customers see the new prices at once/i);
    }
    await speech.expectSpoken(/customers see the new prices at once/i);

    await speech.press('Escape');
  });

  test('toast: an error is announced without moving focus', async ({ page, speech }) => {
    await speech.open('/controls/toast');
    const error = page.getByRole('button', { name: 'Error', exact: true });
    await speech.tabTo(error);

    await speech.press('Enter');
    await speech.expectSpoken(/sync failed/i);
    await expect(error).toBeFocused();
  });
});
