import { expect, test } from '@playwright/test';
import { DOCS_PAGES } from './support';

/**
 * A focus ring outside an element (an outline with an offset, a box shadow with a spread) is cut
 * by an ancestor that clips (`overflow` other than `visible`, paint containment): a list that
 * scrolls, a panel, a strip of thumbnails (#204). On every docs page this test focuses, from the
 * keyboard, each element of the examples that the keyboard reaches (the tab order and the items of
 * a composite widget: tree items, grid cells, options, menu items, tabs), and checks that the ring
 * stays inside its nearest clipping ancestor. The ring is the outline (when it is painted: a
 * transparent outline is there for forced colors and draws nothing) and the box shadows without
 * an offset; a focus that a wrapper shows (`:has(:focus-visible)`, the box after a checkbox) is
 * measured on the wrapper. An element that is itself partly outside the clipping ancestor (the
 * part scrolled out of view) is not measured: its ring is not the part that is cut.
 *
 * The docs have a global `:focus-visible` outline (2px, offset 2px), as many applications do, so a
 * control without a focus rule of its own is measured with it.
 *
 * A box shadow that the element already has without the focus is not a focus ring: the crop box
 * of the image editor dims the image around it with `0 0 0 100vmax`, which the stage clips on
 * purpose (#309). Only the shadows that the focus adds count.
 */
test('no focus ring is cut by its scrolling or clipping container', async ({ page }) => {
  test.setTimeout(600_000);
  const cut: string[] = [];
  for (const path of DOCS_PAGES) {
    await page.goto(`/${path}`);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    // The crop box of the image editor shows once the image is decoded: measure it every time,
    // not only when the decoding wins the race (#309).
    if (path === 'controls/image-editor') {
      await expect(page.locator('.star-image-editor__crop').first()).toBeVisible();
    }
    // A key press first: a focus that follows counts as keyboard focus (`:focus-visible`).
    await page.keyboard.press('Shift');
    const hits = await page.evaluate(() => {
      const found: string[] = [];
      const name = (element: Element) => {
        const classes =
          typeof element.className === 'string'
            ? element.className.trim().split(/\s+/).filter(Boolean).slice(0, 2).join('.')
            : '';
        return element.tagName.toLowerCase() + (classes ? `.${classes}` : '');
      };
      const ITEM =
        /^(treeitem|gridcell|row|option|menuitem|menuitemcheckbox|menuitemradio|tab|columnheader|rowheader|radio)$/;
      const COMPOSITE =
        '[role=grid], [role=treegrid], [role=tree], [role=listbox], [role=menu], [role=menubar], [role=tablist], [role=toolbar], [role=radiogroup]';
      const reachable = (element: HTMLElement) => {
        if ((element as HTMLButtonElement).disabled) return false;
        if (element.tabIndex < 0) {
          const item = ITEM.test(element.getAttribute('role') ?? '');
          if (!item && !element.closest(COMPOSITE)) return false;
        }
        const box = element.getBoundingClientRect();
        return box.width > 0 && box.height > 0 && getComputedStyle(element).visibility !== 'hidden';
      };
      /** How far the painted ring reaches outside the border box, or -Infinity without a ring. */
      /** The box shadows of an element, one string each (a list splits at commas outside parentheses). */
      const shadows = (element: Element) => {
        const value = getComputedStyle(element).boxShadow;
        return value === 'none' ? [] : value.split(/,(?![^(]*\))/).map((shadow) => shadow.trim());
      };
      /** The shadows of each element before the focus moves: they are not part of the ring. */
      let resting = new Map<Element, Set<string>>();
      const reach = (element: Element) => {
        const style = getComputedStyle(element);
        if (style.opacity === '0') return -Infinity;
        let out = -Infinity;
        const painted = !/^(transparent|rgba\(\d+, \d+, \d+, 0\))$/.test(style.outlineColor);
        if (style.outlineStyle !== 'none' && parseFloat(style.outlineWidth) > 0 && painted) {
          out = parseFloat(style.outlineOffset) + parseFloat(style.outlineWidth);
        }
        const before = resting.get(element);
        for (const shadow of shadows(element)) {
          if (/inset/.test(shadow) || before?.has(shadow)) continue;
          const [x = 0, y = 0, blur = 0, spread = 0] = shadow
            .replace(/rgba?\([^)]*\)/, '')
            .trim()
            .split(/\s+/)
            .map(parseFloat);
          if (x === 0 && y === 0 && spread > 0) out = Math.max(out, spread + blur / 2);
        }
        return out;
      };
      const selector =
        'a[href], button, input, select, textarea, [tabindex], [contenteditable=true], summary';
      const targets = Array.from(
        document.querySelectorAll<HTMLElement>(`.docs-example__live :is(${selector})`),
      ).filter(reachable);
      for (const target of targets) {
        // Before the focus: the target, the wrappers that may show its focus, the box after it.
        (document.activeElement as HTMLElement | null)?.blur();
        resting = new Map();
        for (let element: Element | null = target, i = 0; element && i < 5; i++) {
          resting.set(element, new Set(shadows(element)));
          element = element.parentElement;
        }
        if (target.nextElementSibling) {
          resting.set(target.nextElementSibling, new Set(shadows(target.nextElementSibling)));
        }
        target.focus();
        if (document.activeElement !== target) continue;
        // The element that shows the focus: the target, a wrapper, or the box after an input.
        let owner: Element = target;
        let ring = reach(target);
        for (let up = target.parentElement, i = 0; ring <= 0 && up && i < 4; i++) {
          if (up.matches(':has(:focus-visible), :focus-within') && reach(up) > 0) {
            owner = up;
            ring = reach(up);
          }
          up = up.parentElement;
        }
        const next = target.nextElementSibling;
        if (ring <= 0 && next && reach(next) > 0) {
          owner = next;
          ring = reach(next);
        }
        if (ring <= 0.5) continue;
        const box = owner.getBoundingClientRect();
        for (let up = owner.parentElement; up && up !== document.body; up = up.parentElement) {
          const style = getComputedStyle(up);
          const clipX = style.overflowX !== 'visible';
          const clipY = style.overflowY !== 'visible';
          if (!clipX && !clipY && !/paint|strict|content/.test(style.contain)) continue;
          const outer = up.getBoundingClientRect();
          // Overflow clips at the padding box.
          const clip = {
            top: outer.top + parseFloat(style.borderTopWidth),
            right: outer.right - parseFloat(style.borderRightWidth),
            bottom: outer.bottom - parseFloat(style.borderBottomWidth),
            left: outer.left + parseFloat(style.borderLeftWidth),
          };
          const x = clipX || !clipY;
          const y = clipY || !clipX;
          const own = [
            y ? clip.top - box.top : 0,
            x ? box.right - clip.right : 0,
            y ? box.bottom - clip.bottom : 0,
            x ? clip.left - box.left : 0,
          ];
          if (own.some((value) => value > 0.5)) break;
          const clipped = [y, x, y, x];
          const over = own.map((value, i) =>
            clipped[i] ? Math.round((value + ring) * 10) / 10 + 0 : 0,
          );
          const sides = ['top', 'right', 'bottom', 'left'].filter((_, i) => over[i] > 0.5);
          if (sides.length) found.push(`${name(owner)} in ${name(up)}: ${sides.join(', ')}`);
          break;
        }
      }
      return [...new Set(found)];
    });
    cut.push(...hits.map((hit) => `${path}: ${hit}`));
  }
  expect(cut).toEqual([]);
});
