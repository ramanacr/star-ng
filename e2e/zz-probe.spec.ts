import { test } from '@playwright/test';
import { example, openPage } from './support';

// TEMPORARY diagnostic (WebKit field tooltip). Not to be merged.
test('probe: date input focus in the field', async ({ page }) => {
  await openPage(page, '/controls/field', 'Field and input');
  const live = example(page, 'Marker right after the label');
  await page.evaluate(() => {
    (window as any).log = [];
    for (const type of ['focusin', 'focusout', 'focus', 'blur'])
      document.addEventListener(
        type,
        (e) =>
          (window as any).log.push(
            `${type} ${(e.target as Element)?.tagName}${(e.target as HTMLInputElement)?.type ? ':' + (e.target as HTMLInputElement).type : ''} rel=${(e as FocusEvent).relatedTarget ? (e as any).relatedTarget.tagName : 'null'}`,
          ),
        true,
      );
  });
  const suffix = live.locator('.star-field__label-suffix').first();
  await suffix.hover();
  await page.waitForTimeout(800);
  await page.mouse.move(0, 0);
  await page.waitForTimeout(800);
  await live.locator('input[type=date]').focus();
  await page.waitForTimeout(800);
  console.log(
    'PROBE',
    JSON.stringify(
      await page.evaluate(() => ({
        log: (window as any).log,
        active:
          document.activeElement?.tagName +
          ':' +
          (document.activeElement as HTMLInputElement)?.type,
        tooltips: document.querySelectorAll('[role=tooltip]').length,
        dateCount: document.querySelectorAll('input[type=date]').length,
      })),
    ),
  );
});
