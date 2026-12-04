import { expect, test } from '@playwright/test';
import { openPage } from './support';

// TEMPORARY diagnostic for the Firefox content process crash (signal 11). Not to be merged.
test.describe.configure({ retries: 0 });
test.use({ viewport: { width: 1280, height: 800 } });

async function probe(page: import('@playwright/test').Page, label: string) {
  for (const step of ['wait', 'text', 'outline', 'styles']) {
    console.log(`PROBE ${label} ${step}`);
    if (step === 'wait') await page.waitForTimeout(1500);
    if (step === 'text') await page.evaluate(() => document.body.textContent?.length);
    if (step === 'outline')
      await page
        .getByRole('navigation', { name: 'On this page' })
        .getByRole('link')
        .allTextContents();
    if (step === 'styles')
      await page.evaluate(
        () => [...document.querySelectorAll('*')].map((e) => getComputedStyle(e).color).length,
      );
  }
  console.log(`PROBE ${label} OK`);
}

test('crash probe: whole page', async ({ page }) => {
  await openPage(page, '/controls/button', 'Button');
  await probe(page, 'whole');
});

test('crash probe: no outline', async ({ page }) => {
  await openPage(page, '/controls/button', 'Button');
  await page.evaluate(() => document.querySelector('star-page-outline')?.remove());
  await probe(page, 'no-outline');
});

test('crash probe: no examples', async ({ page }) => {
  await openPage(page, '/controls/button', 'Button');
  await page.evaluate(() => document.querySelectorAll('docs-example').forEach((e) => e.remove()));
  await probe(page, 'no-examples');
});

for (let n = 0; n < 30; n++) {
  test(`crash probe: example ${n}`, async ({ page }) => {
    await openPage(page, '/controls/button', 'Button');
    const count = await page.locator('docs-example').count();
    test.skip(n >= count, 'no such example');
    const name = await page.evaluate((keep) => {
      const all = [...document.querySelectorAll('docs-example')];
      all.forEach((e, i) => i !== keep && e.remove());
      return all[keep].querySelector('h2')?.textContent?.trim();
    }, n);
    await probe(page, `example ${n} (${name})`);
    expect(true).toBe(true);
  });
}
