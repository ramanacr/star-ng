import { expect, test } from '@playwright/test';
import { collectErrors, DOCS_PAGES, example, openPage, presetStorage } from './support';

/** The groups of the docs navigation. */
const NAV_GROUPS = 15;

test.describe('docs application', () => {
  test('opens the home page with the grouped navigation', async ({ page }) => {
    await openPage(page, '/', 'StarNG');
    const nav = page.getByRole('navigation', { name: 'Pages' });
    // Every group is one expandable button; on the home page all of them are closed.
    await expect(nav.getByRole('button', { name: 'Guides' })).toHaveAttribute(
      'aria-expanded',
      'false',
    );
    await expect(nav.locator('button[aria-expanded]')).toHaveCount(15);
    await expect(nav.getByRole('link', { name: 'Button', exact: true })).toBeHidden();
    await nav.getByRole('button', { name: 'Buttons' }).click();
    await expect(nav.getByRole('link', { name: 'Button', exact: true })).toBeVisible();
  });

  test('links to GitHub Sponsors from the home page', async ({ page }) => {
    await openPage(page, '/', 'StarNG');
    const link = page.getByRole('link', { name: 'Sponsor' });
    await expect(link).toHaveAttribute('href', 'https://github.com/sponsors/ramanacr');
    await expect(link).toHaveAttribute('target', '_blank');
  });

  test('filters the navigation with the search field', async ({ page }) => {
    await openPage(page, '/', 'StarNG');
    const nav = page.getByRole('navigation', { name: 'Pages' });
    await nav.getByRole('searchbox', { name: 'Search pages' }).fill('switch');
    await expect(nav.getByRole('link')).toHaveText(['Toggle switch', 'Theme switch']);

    // Keywords match too: "wcag" is a keyword of the accessibility guide.
    await nav.getByRole('searchbox').fill('wcag');
    await expect(nav.getByRole('link')).toHaveText(['Accessibility']);

    // The visible "no match" text follows the list at once; the live region (read out by a
    // screen reader) follows once typing pauses.
    await nav.getByRole('searchbox').fill('no-such-page');
    await expect(nav.locator('.docs-nav__status')).toHaveText('No page matches “no-such-page”.');
    await expect(nav.getByRole('status')).toHaveText('No page matches “no-such-page”.');
  });

  test('the navigation has 15 groups', async ({ page }) => {
    await openPage(page, '/', 'StarNG');
    const nav = page.getByRole('navigation', { name: 'Pages' });
    await expect(nav.locator('button[aria-expanded]')).toHaveCount(NAV_GROUPS);
  });

  // One test per navigation group, so each group has its own time budget and the groups run in
  // parallel. One test for all 150 pages ran out of time in WebKit on CI (#35).
  for (let group = 0; group < NAV_GROUPS; group++) {
    test(`opens every page of navigation group ${group + 1} without an error`, async ({ page }) => {
      const errors = collectErrors(page);
      await openPage(page, '/', 'StarNG');
      const nav = page.getByRole('navigation', { name: 'Pages' });
      const button = nav.locator('button[aria-expanded]').nth(group);
      if ((await button.getAttribute('aria-expanded')) !== 'true') await button.click();
      const links = nav.locator('.docs-nav__group').nth(group).locator('a.star-app-sidebar__link');
      const count = await links.count();
      expect(count).toBeGreaterThan(0);
      // A time budget per page (WebKit on CI needs about two seconds for a large page).
      test.setTimeout(30_000 + count * 4_000);
      for (let index = 0; index < count; index++) {
        const link = links.nth(index);
        const label = ((await link.textContent()) ?? '').trim();
        await link.click();
        // The largest pages (Kanban, Gantt ...) take a few seconds to render in WebKit on CI.
        await expect(link).toHaveAttribute('aria-current', 'page', { timeout: 15_000 });
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
        await expect(page).toHaveTitle(`${label} · StarNG`);
      }
      expect(errors).toEqual([]);
    });
  }

  test('every control page has live examples, their source and an API table', async ({ page }) => {
    // Every control page: a time budget per page (WebKit on CI needs about a second for one).
    test.setTimeout(DOCS_PAGES.length * 2_000);
    await openPage(page, '/', 'StarNG');
    const paths = await page
      .getByRole('navigation', { name: 'Pages' })
      .locator('a[href^="/controls/"]')
      .evaluateAll((links) => links.map((link) => link.getAttribute('href') ?? ''));
    expect(paths.length).toBeGreaterThan(5);

    for (const path of paths) {
      await page.goto(path);
      await expect(page.locator('docs-example').first(), path).toBeVisible();
      // Every example has source text.
      const sources = await page
        .locator('docs-example .docs-example__source code')
        .evaluateAll((blocks) => blocks.map((block) => block.textContent?.trim() ?? ''));
      expect(sources.length, path).toBeGreaterThan(0);
      expect(
        sources.every((source) => source.length > 0),
        path,
      ).toBe(true);
      // The API section has at least one table with rows.
      await expect(page.getByRole('heading', { level: 2, name: 'API' }), path).toBeVisible();
      expect(await page.locator('docs-api table tbody tr').count(), path).toBeGreaterThan(0);
    }
  });

  test('shows the source of an example and it matches the live markup', async ({ page }) => {
    await openPage(page, '/controls/button', 'Button');
    const block = page.locator('docs-example').filter({
      has: page.getByRole('heading', { level: 2, name: 'Sizes', exact: true }),
    });
    await block.getByText('Source', { exact: true }).click();
    await expect(block.locator('pre').first()).toContainText('<star-button size="sm">Small');
    await expect(example(page, 'Sizes').getByRole('button', { name: 'Small' })).toBeVisible();
  });

  test('navigation opens from the menu button on a small screen and closes on navigation', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 480, height: 800 });
    await openPage(page, '/', 'StarNG');
    const nav = page.getByRole('navigation', { name: 'Pages' });
    await expect(nav).toBeHidden();
    await page.locator('.docs-header__menu').click();
    await expect(nav).toBeVisible();
    await nav.getByRole('button', { name: 'Forms' }).click();
    await nav.getByRole('link', { name: 'Checkbox' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Checkbox' })).toBeVisible();
    await expect(nav).toBeHidden();
    await expect(page.locator('.docs-header__menu')).toHaveAttribute('aria-expanded', 'false');
  });

  test('the navigation drawer scrolls its list on a phone, and the search stays in place', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 700 });
    await openPage(page, '/controls/bottom-sheet', 'Bottom sheet');
    await page.locator('.docs-header__menu').click();
    const drawer = page.getByRole('dialog', { name: 'Pages' });
    await expect(drawer).toBeVisible();
    const list = drawer.locator('.star-app-sidebar__body');
    const search = drawer.getByRole('searchbox', { name: 'Search pages' });
    // The list is the scroller: it is shorter than its content, and the drawer body does not scroll.
    const sizes = await list.evaluate((el) => ({
      client: el.clientHeight,
      scroll: el.scrollHeight,
      body:
        el.closest('.star-dialog__body')!.scrollHeight -
        el.closest('.star-dialog__body')!.clientHeight,
    }));
    expect(sizes.scroll).toBeGreaterThan(sizes.client);
    expect(sizes.body).toBeLessThanOrEqual(1);
    // The drawer slides in: scroll once it has settled.
    await expect.poll(async () => (await drawer.boundingBox())!.x).toBe(0);
    const searchTop = (await search.boundingBox())!.y;
    const box = (await list.boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await expect(async () => {
      await page.mouse.wheel(0, 400);
      expect(await list.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
    }).toPass();
    expect((await search.boundingBox())!.y).toBeCloseTo(searchTop, 0);
  });

  test('the navigation drawer keeps the focus and closes with Escape', async ({ page }) => {
    await page.setViewportSize({ width: 480, height: 800 });
    await openPage(page, '/controls/table', 'Table');
    const nav = page.getByRole('navigation', { name: 'Pages' });
    const drawer = page.getByRole('dialog', { name: 'Pages' });
    const menu = page.locator('.docs-header__menu');
    await expect(drawer).toBeHidden();
    await menu.click();
    await expect(menu).toHaveAttribute('aria-expanded', 'true');
    await expect(drawer).toBeVisible();
    // The search field takes the focus; the group of the current page is open.
    await expect(nav.getByRole('searchbox', { name: 'Search pages' })).toBeFocused();
    await expect(nav.getByRole('button', { name: 'Table', exact: true })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
    await expect(nav.locator('a[aria-current="page"]')).toHaveText('Table');
    // The drawer is a modal dialog (top layer): the browser makes the page behind it inert, so
    // the shell sets no `inert` of its own.
    expect(await drawer.evaluate((element) => element.matches(':modal'))).toBe(true);
    await expect(page.locator('#main')).not.toHaveAttribute('inert');
    // The drawer fills the height of the window.
    const box = await drawer.boundingBox();
    expect(box?.y).toBe(0);
    expect(box?.height).toBe(800);
    // Tab stays in the drawer: the page behind it (header, main) never takes the focus.
    for (let press = 0; press < 8; press++) {
      await page.keyboard.press('Tab');
      expect(
        await page.evaluate(
          () => !!document.activeElement?.closest('.docs-header, #main, .docs-footer'),
        ),
      ).toBe(false);
    }
    await page.keyboard.press('Escape');
    await expect(drawer).toBeHidden();
    await expect(menu).toBeFocused();
    await expect(menu).toHaveAttribute('aria-expanded', 'false');
    // A click on the dimmed page closes the drawer too.
    await menu.click();
    await expect(drawer).toBeVisible();
    await page.mouse.click(460, 400);
    await expect(drawer).toBeHidden();
  });

  test('slash opens the drawer on a small screen and focuses the search', async ({ page }) => {
    await page.setViewportSize({ width: 480, height: 800 });
    await openPage(page, '/controls/button', 'Button');
    await page.locator('#main').focus();
    await page.keyboard.press('/');
    await expect(page.getByRole('dialog', { name: 'Pages' })).toBeVisible();
    await expect(page.getByRole('searchbox', { name: 'Search pages' })).toBeFocused();
  });

  test('widening the window closes the drawer and shows the navigation in the layout', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 480, height: 800 });
    await openPage(page, '/controls/button', 'Button');
    await page.locator('.docs-header__menu').click();
    await expect(page.getByRole('dialog', { name: 'Pages' })).toBeVisible();
    await page.setViewportSize({ width: 1200, height: 800 });
    await expect(page.getByRole('dialog', { name: 'Pages' })).toBeHidden();
    const nav = page.getByRole('navigation', { name: 'Pages' });
    await expect(nav).toBeVisible();
    await expect(page.locator('#main')).not.toHaveAttribute('inert');
    await expect(nav.locator('a[aria-current="page"]')).toHaveText('Button');
  });

  test('slash moves the focus to the search, and Enter opens the first match', async ({ page }) => {
    await openPage(page, '/controls/button', 'Button');
    const search = page
      .getByRole('navigation', { name: 'Pages' })
      .getByRole('searchbox', { name: 'Search pages' });
    await page.locator('#main').focus();
    await page.keyboard.press('/');
    await expect(search).toBeFocused();
    await search.fill('tree table');
    await expect(page.getByRole('navigation', { name: 'Pages' }).getByRole('status')).toHaveText(
      '1 page matches.',
    );
    await search.press('Enter');
    await expect(page.getByRole('heading', { level: 1, name: 'Tree table' })).toBeVisible();
  });

  for (const [path, heading, group] of [
    ['/controls/button', 'Button', 'Buttons'],
    ['/controls/tabs', 'Tabs', 'Panels'],
    ['/guides/getting-started', 'Getting started', 'Guides'],
    ['/controls/date-picker', 'Date picker', 'Date and time'],
  ] as const) {
    test(`the group of ${path} stays open while the application starts`, async ({ page }) => {
      // Records every write of `aria-expanded` in the navigation from the start of the document:
      // the prerendered page has the group of the page open, and hydration and the first
      // navigation must not close it and open it again. Hydration writes the same values again,
      // so the test rebuilds the values of each group (the old value of each write, then the
      // current value) and counts only real changes.
      await page.addInitScript(() => {
        const writes: { target: Element; old: string | null }[] = [];
        (window as unknown as { __groupWrites: typeof writes }).__groupWrites = writes;
        new MutationObserver((records) => {
          for (const record of records)
            if ((record.target as Element).closest('#docs-nav'))
              writes.push({ target: record.target as Element, old: record.oldValue });
        }).observe(document, {
          attributes: true,
          attributeFilter: ['aria-expanded'],
          attributeOldValue: true,
          subtree: true,
        });
      });
      await openPage(page, path, heading);
      const nav = page.getByRole('navigation', { name: 'Pages' });
      const groupButton = nav.getByRole('button', { name: group, exact: true });
      await expect(groupButton).toHaveAttribute('aria-expanded', 'true');
      // The first navigation ends shortly after hydration; give it time to change the groups.
      await page.waitForTimeout(500);
      await expect(groupButton).toHaveAttribute('aria-expanded', 'true');
      const changes = await page.evaluate(() => {
        const writes = (
          window as unknown as { __groupWrites: { target: Element; old: string | null }[] }
        ).__groupWrites;
        const changed: string[] = [];
        for (const target of new Set(writes.map((write) => write.target))) {
          const values = [
            ...writes.filter((write) => write.target === target).map((write) => write.old),
            target.getAttribute('aria-expanded'),
          ];
          const steps = values.filter((value, i) => i === 0 || value !== values[i - 1]);
          if (steps.length > 1)
            changed.push(`${target.textContent?.trim()}: ${steps.join(' -> ')}`);
        }
        return changed;
      });
      expect(changes).toEqual([]);
    });
  }

  test('the page of an unknown address follows a history change to another one', async ({
    page,
  }) => {
    await page.goto('/no/such/page');
    const main = page.getByRole('main');
    await expect(page.getByRole('heading', { level: 1, name: 'Page not found' })).toBeVisible();
    await expect(page.locator('docs-root[ngh], #main [ngh]')).toHaveCount(0, { timeout: 15_000 });
    await expect(main.locator('code')).toHaveText('/no/such/page');
    // A second unknown address on a history change (popstate): the router keeps the page.
    await page.evaluate(() => {
      history.pushState(null, '', '/another/missing/page');
      dispatchEvent(new PopStateEvent('popstate', { state: null }));
    });
    await expect(page).toHaveURL(/\/another\/missing\/page$/);
    await expect(main.locator('code')).toHaveText('/another/missing/page');
    await page.goBack();
    await expect(page).toHaveURL(/\/no\/such\/page$/);
    await expect(main.locator('code')).toHaveText('/no/such/page');
  });

  test('a deep link shows the group of the page open and the page marked', async ({ page }) => {
    await openPage(page, '/controls/table', 'Table');
    const nav = page.getByRole('navigation', { name: 'Pages' });
    await expect(nav.getByRole('button', { name: 'Table', exact: true })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
    await expect(nav.locator('button[aria-expanded="true"]')).toHaveCount(1);
    const current = nav.getByRole('link', { name: 'Table', exact: true });
    await expect(current).toHaveAttribute('aria-current', 'page');
    await expect(current).toBeInViewport();
    await expect(nav.getByRole('link', { name: 'Table export' })).toBeVisible();
    await expect(nav.getByRole('link', { name: 'Button', exact: true })).toBeHidden();
  });

  test('a group opens and closes, and a group that the visitor opened stays open', async ({
    page,
  }) => {
    await openPage(page, '/controls/button', 'Button');
    const nav = page.getByRole('navigation', { name: 'Pages' });
    const forms = nav.getByRole('button', { name: 'Forms' });
    const checkbox = nav.getByRole('link', { name: 'Checkbox', exact: true });
    await expect(forms).toHaveAttribute('aria-expanded', 'false');
    await expect(checkbox).toBeHidden();
    await forms.click();
    await expect(forms).toHaveAttribute('aria-expanded', 'true');
    await expect(checkbox).toBeVisible();

    // A page of another group: the group of the page opens, the group of the visitor stays,
    // and the group that only the page had opened (Buttons) closes.
    await checkbox.click();
    await expect(page.getByRole('heading', { level: 1, name: 'Checkbox' })).toBeVisible();
    await expect(nav.locator('button[aria-expanded="true"]')).toHaveCount(1);
    await expect(forms).toHaveAttribute('aria-expanded', 'true');
    await nav.getByRole('button', { name: 'Menus' }).click();
    await page.locator('.docs-header__brand').click();
    await expect(page.getByRole('heading', { level: 1, name: 'StarNG' })).toBeVisible();
    await expect(forms).toHaveAttribute('aria-expanded', 'true');
    await expect(nav.getByRole('button', { name: 'Menus' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );

    await forms.click();
    await expect(forms).toHaveAttribute('aria-expanded', 'false');
    await expect(checkbox).toBeHidden();
  });

  test('a search shows the matches with their groups open, and clearing restores the groups', async ({
    page,
  }) => {
    await openPage(page, '/controls/table', 'Table');
    const nav = page.getByRole('navigation', { name: 'Pages' });
    const open = nav.locator('button[aria-expanded="true"]');
    await nav.getByRole('button', { name: 'Forms' }).click();
    await expect(open).toHaveCount(2);

    const search = nav.getByRole('searchbox', { name: 'Search pages' });
    await search.fill('switch');
    await expect(nav.getByRole('link')).toHaveText(['Toggle switch', 'Theme switch']);
    await expect(nav.locator('button[aria-expanded]')).toHaveText(['Forms', 'Utilities']);
    await expect(open).toHaveCount(2);

    await search.fill('');
    await expect(nav.locator('button[aria-expanded]')).toHaveCount(15);
    await expect(open).toHaveText(['Forms', 'Table']);
    await expect(nav.getByRole('link', { name: 'Table export' })).toBeVisible();
  });

  test('the keyboard walks the navigation with one tab stop and the arrow keys', async ({
    page,
  }) => {
    await openPage(page, '/controls/table', 'Table');
    const nav = page.getByRole('navigation', { name: 'Pages' });
    const current = nav.locator('a[aria-current="page"]');
    // One tab stop: the current page. Every other row is out of the tab order.
    await expect(current).toHaveAttribute('tabindex', '0');
    await expect(nav.locator('.star-app-sidebar__link[tabindex="0"]')).toHaveCount(1);
    await nav.getByRole('searchbox', { name: 'Search pages' }).focus();
    await page.keyboard.press('Tab');
    await expect(current).toBeFocused();

    await page.keyboard.press('ArrowDown');
    await expect(nav.getByRole('link', { name: 'Table sorting and filtering' })).toBeFocused();
    await page.keyboard.press('ArrowUp');
    await expect(current).toBeFocused();
    // Arrow left goes to the group row, then closes the group.
    const group = nav.getByRole('button', { name: 'Table', exact: true });
    await page.keyboard.press('ArrowLeft');
    await expect(group).toBeFocused();
    await page.keyboard.press('ArrowLeft');
    await expect(group).toHaveAttribute('aria-expanded', 'false');
    await expect(current).toBeHidden();
    // Arrow right opens it, and once more it moves to the first page.
    await page.keyboard.press('ArrowRight');
    await expect(group).toHaveAttribute('aria-expanded', 'true');
    await expect(current).toBeVisible();
    await page.keyboard.press('ArrowRight');
    await expect(current).toBeFocused();
    await page.keyboard.press('End');
    await expect(nav.getByRole('button', { name: 'Utilities' })).toBeFocused();
    await page.keyboard.press('Home');
    await expect(nav.getByRole('button', { name: 'Guides' })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(nav.getByRole('button', { name: 'Guides' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
  });

  test('right-to-left: the guide line and the arrow keys follow the writing direction', async ({
    page,
  }) => {
    await presetStorage(page, 'star-direction', 'rtl');
    await openPage(page, '/controls/table', 'Table');
    const nav = page.getByRole('navigation', { name: 'Pages' });
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
    // The guide line of an open group is on the start side, which is the right side.
    const lines = await nav
      .locator('.docs-nav__group--active > .star-app-sidebar__group')
      .evaluate((element) => {
        const style = getComputedStyle(element);
        return { left: style.borderLeftWidth, right: style.borderRightWidth };
      });
    expect(lines).toEqual({ left: '0px', right: '1px' });
    // The group icon is at the right edge of its row, the chevron at the left.
    const group = nav.getByRole('button', { name: 'Table', exact: true });
    const row = (await group.boundingBox())!;
    const icon = (await group.locator('.star-app-sidebar__icon').boundingBox())!;
    const chevron = (await group.locator('.star-app-sidebar__chevron').boundingBox())!;
    expect(icon.x).toBeGreaterThan(chevron.x);
    expect(icon.x + icon.width).toBeLessThanOrEqual(row.x + row.width);

    // Arrow right is the inline-end key: from a page it goes to the group, then closes it.
    await nav.locator('a[aria-current="page"]').focus();
    await page.keyboard.press('ArrowRight');
    await expect(group).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect(group).toHaveAttribute('aria-expanded', 'false');
    await page.keyboard.press('ArrowLeft');
    await expect(group).toHaveAttribute('aria-expanded', 'true');
  });

  test('the navigation keeps its landmark name, id and aria-current', async ({ page }) => {
    await openPage(page, '/controls/button', 'Button');
    await expect(page.locator('#docs-nav')).toHaveCount(1);
    await expect(page.locator('.docs-header__menu')).toHaveAttribute('aria-controls', 'docs-nav');
    // The menu button has a name of its own: "Navigation" is the group of the list (one button).
    await expect(page.getByRole('button', { name: 'Navigation', exact: true })).toHaveCount(1);
    await expect(page.locator('.docs-header__menu')).toHaveAttribute('aria-label', 'Pages menu');
    await expect(page.getByRole('navigation', { name: 'Pages' })).toHaveCount(1);
    await expect(page.locator('#docs-nav a[aria-current="page"]')).toHaveText(['Button']);
  });

  test('the hero star beats and its lights drift; both stop with reduced motion and in a hidden tab', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await openPage(page, '/', 'StarNG');
    const glow = page.locator('.docs-hero__glow');
    const star = page.locator('.docs-hero__mark-star');
    // The star of the mark beats like a heart.
    await expect(star).toHaveCSS('animation-name', 'docs-star-beat');
    // The lights are drawn (registered properties make the gradients valid) and they move.
    await expect(glow).not.toHaveCSS('background-image', 'none');
    await expect(glow).toHaveCSS('animation-play-state', /^running(, running)*$/);
    expect(await glow.evaluate((element) => element.getAnimations().length)).toBe(3);
    // A hidden tab pauses them.
    await page.evaluate(() => {
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await expect(glow).toHaveCSS('animation-play-state', /^paused(, paused)*$/);
    await expect(star).toHaveCSS('animation-play-state', 'paused');
    // Reduced motion: no animation, the same lights stand still.
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect(glow).toHaveCSS('animation-name', 'none');
    await expect(star).toHaveCSS('animation-name', 'none');
    await expect(glow).not.toHaveCSS('background-image', 'none');
  });

  test('an example heading has a link to the example', async ({ page }) => {
    await openPage(page, '/controls/button', 'Button');
    await page.getByRole('link', { name: 'Link to Sizes' }).click();
    await expect(page).toHaveURL(/\/controls\/button#button-sizes$/);
  });
});
