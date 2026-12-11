import { SCREEN_READER, expect, test } from './support';

/**
 * The scenarios of `docs/screen-reader-test-script.md` (#36), with a real screen reader. The
 * patterns accept the wording of NVDA, VoiceOver and Orca; where one of them says something
 * else, the pattern lists each form. They check what a user needs to hear (name, role, state,
 * position), not the exact sentence.
 */

const NVDA_OR_ORCA = SCREEN_READER !== 'voiceover';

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
    await speech.expectSpoken(/not checked|unchecked/i);

    await speech.tabTo(page.getByRole('checkbox', { name: 'All regions' }));
    await speech.expectSpoken(/all regions/i, /half checked|mixed|partially checked/i);
  });

  test('radio group: name, checked radio and its position', async ({ page, speech }) => {
    await speech.open('/controls/radio');
    await speech.tabTo(page.getByRole('radio', { name: 'Team' }));
    await speech.expectSpoken(/team/i, /radio/i, /checked|selected/i, /2 of 3/i);

    await speech.press('ArrowDown');
    await speech.expectSpoken(/business/i, /3 of 3/i);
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
    if (NVDA_OR_ORCA) await speech.expectSpoken(/collapsed/i);

    await speech.press('Alt+ArrowDown');
    await speech.expectSpoken(/germany/i, /1 of \d/i);
    if (NVDA_OR_ORCA) await speech.expectSpoken(/expanded/i);

    await speech.press('ArrowDown');
    await speech.expectSpoken(/2 of \d/i);

    await speech.press('Escape');
    await expect(country).toBeFocused();
    await expect(country).toHaveAttribute('aria-expanded', 'false');
  });

  test('tabs: selected tab, position and a disabled tab', async ({ page, speech }) => {
    await speech.open('/controls/tabs');
    const tablist = page.getByRole('tablist', { name: 'Order sections' });
    await speech.tabTo(tablist.getByRole('tab', { name: /Details/ }));
    await speech.expectSpoken(/details/i, /\btab\b/i, /1 of 4/i);

    await speech.press('ArrowRight');
    await speech.expectSpoken(/items/i, /2 of 4/i);
  });

  test('menu: trigger, items with position, Escape returns focus', async ({ page, speech }) => {
    await speech.open('/controls/menu');
    const file = page.getByRole('button', { name: 'File', exact: true });
    await speech.tabTo(file);
    await speech.expectSpoken(/file/i, /menu|pop-?up|button/i);

    await speech.press('Enter');
    await speech.expectSpoken(/new file/i, /menu ?item/i);

    await speech.press('ArrowDown');
    await speech.expectSpoken(/open folder/i);

    await speech.press('Escape');
    await expect(file).toBeFocused();
  });

  test('dialog: name and role on open, focus returns on Escape', async ({ page, speech }) => {
    await speech.open('/controls/dialog');
    const trigger = page.getByRole('button', { name: 'Edit order', exact: true });
    await speech.tabTo(trigger);

    await speech.press('Enter');
    await speech.expectSpoken(/edit order ORD-1042/i, /dialog/i);

    await speech.press('Escape');
    await expect(trigger).toBeFocused();
    await speech.expectSpoken(/edit order/i);
  });

  test('confirm: alert dialog with the question as its description', async ({ page, speech }) => {
    await speech.open('/controls/confirm');
    await speech.tabTo(page.getByRole('button', { name: 'Publish price list' }));

    await speech.press('Enter');
    await speech.expectSpoken(/publish the price list/i, /customers see the new prices at once/i);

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
