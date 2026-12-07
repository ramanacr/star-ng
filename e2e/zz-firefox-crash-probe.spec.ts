import { expect, test } from '@playwright/test';

/**
 * TEMPORARY (#245): bisects which web platform API of the docs app crashes the Firefox content
 * process. Each test stubs one API before the app runs, opens a page that crashes, waits, and
 * reports whether the page survived. Run with `--grep @firefox-probe` on Firefox only.
 */

const STUBS: Record<string, string> = {
  none: '',
  'mutation-observer': `window.MutationObserver = class { observe() {} disconnect() {} takeRecords() { return []; } };`,
  'resize-observer': `window.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };`,
  'intersection-observer': `window.IntersectionObserver = class { observe() {} unobserve() {} disconnect() {} takeRecords() { return []; } };`,
  animate: `Element.prototype.animate = function () { const a = { finished: Promise.resolve(), cancel() {}, finish() {}, play() {}, pause() {}, reverse() {}, addEventListener() {}, removeEventListener() {}, onfinish: null, oncancel: null, playState: 'finished', currentTime: 0, effect: null }; a.finished.then(() => a.onfinish && a.onfinish()); return a; }; Element.prototype.getAnimations = function () { return []; }; document.getAnimations = () => [];`,
  inert: `Object.defineProperty(HTMLElement.prototype, 'inert', { configurable: true, get() { return false; }, set() {} }); const sa = Element.prototype.setAttribute; Element.prototype.setAttribute = function (n, v) { if (n === 'inert') return; return sa.call(this, n, v); };`,
  popover: `HTMLElement.prototype.showPopover = function () {}; HTMLElement.prototype.hidePopover = function () {}; HTMLElement.prototype.togglePopover = function () { return false; };`,
  dialog: `HTMLDialogElement.prototype.showModal = function () { this.setAttribute('open', ''); }; HTMLDialogElement.prototype.show = function () { this.setAttribute('open', ''); };`,
  navigation: `Object.defineProperty(window, 'navigation', { configurable: true, value: undefined });`,
  scheduler: `Object.defineProperty(window, 'scheduler', { configurable: true, value: undefined });`,
  'view-transition': `Document.prototype.startViewTransition = undefined;`,
  'check-visibility': `Element.prototype.checkVisibility = function () { return true; };`,
  'elements-from-point': `Document.prototype.elementsFromPoint = function () { return []; };`,
  'eye-dropper': `Object.defineProperty(window, 'EyeDropper', { configurable: true, value: undefined });`,
  fonts: `Object.defineProperty(document, 'fonts', { configurable: true, value: { ready: Promise.resolve(), load: () => Promise.resolve([]), check: () => true, addEventListener() {}, removeEventListener() {}, status: 'loaded' } });`,
};
STUBS['all'] = Object.entries(STUBS)
  .filter(([name]) => name !== 'none')
  .map(([, code]) => code)
  .join('\n');

for (const [name, code] of Object.entries(STUBS)) {
  test(`firefox probe: ${name} @firefox-probe`, async ({ page }, info) => {
    test.setTimeout(60_000);
    await page.setViewportSize({ width: 1280, height: 800 });
    if (code) await page.addInitScript(`try { ${code} } catch (e) { console.warn('stub failed', e); }`);
    let crashed = false;
    page.on('crash', () => (crashed = true));
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    let alive = true;
    try {
      await page.goto('/controls/button');
      await page.waitForTimeout(4_000);
      await page.evaluate(() => document.title);
      await expect(page.locator('h1')).toBeVisible({ timeout: 2_000 });
    } catch (error) {
      alive = false;
      errors.push(String(error).slice(0, 300));
    }
    info.annotations.push({ type: 'probe', description: `${name}: alive=${alive && !crashed}` });
    console.log(`PROBE ${name}: alive=${alive && !crashed} crashed=${crashed} errors=${JSON.stringify(errors.slice(0, 3))}`);
  });
}
