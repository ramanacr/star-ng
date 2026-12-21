import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { resolve } from 'node:path';
import { compileString } from 'sass';
import { StarSelectButton, StarToggleButton } from './select-button';

@Component({
  imports: [StarSelectButton, StarToggleButton],
  template: `
    <star-select-button
      [options]="['Yes', 'No', 'Unknown']"
      [(value)]="answer"
      ariaLabel="Answer"
    />
    <star-select-button
      look="pills"
      [options]="['Open', 'Shipped']"
      [(value)]="answer"
      ariaLabel="Status"
    />
    <star-toggle-button [(checked)]="on" onLabel="On" offLabel="Off" />
  `,
})
class Host {
  readonly answer = signal<string | readonly string[] | null>('Yes');
  readonly on = signal(true);
}

// The rules of `_select-button.scss`, compiled from the source. jsdom has no layout and no
// custom-property cascade, so the rules are read as text; the sizes and the computed colors are
// measured by `e2e/theming-tokens.spec.ts`.
describe('select button tokens', () => {
  let css: string;
  let style: HTMLStyleElement;
  let rules: CSSRule[];
  const flat = (list: CSSRuleList): CSSRule[] =>
    [...list].flatMap((rule) =>
      'cssRules' in rule && !(rule instanceof CSSStyleRule)
        ? [rule, ...flat((rule as CSSGroupingRule).cssRules)]
        : [rule],
    );
  beforeAll(() => {
    css = compileString(
      "@use 'layer' as config with ($layer: false);\n@use 'controls/select-button';",
      {
        loadPaths: [resolve(process.cwd(), 'projects/star-ng/styles')],
      },
    ).css;
    // The unlayered build (`_layer.scss`): the same rules without `@layer starng`, which the DOM
    // of the test lists at the top level of the sheet (tools/cascade-layer.test.mjs compares them).
    style = document.createElement('style');
    style.textContent = css;
    document.head.append(style);
    rules = flat(style.sheet!.cssRules);
  });
  afterAll(() => style.remove());

  /** jsdom writes the custom properties without a space after the commas. */
  // jsdom 31 keeps the line breaks of a custom property value: drop space after `(` and before `)` too.
  const norm = (text: string) =>
    text.replace(/,\s+/g, ',').replace(/\(\s+/g, '(').replace(/\s+\)/g, ')');
  const rule = (selector: string) =>
    rules.find((r): r is CSSStyleRule => r instanceof CSSStyleRule && r.selectorText === selector)!;
  const SEGMENTED = '.star-segmented:where(:not(.star-select-button--pills))';

  it('reads the track from tokens with the old values', () => {
    const text = rule('.star-segmented').cssText;
    expect(text).toContain('var(--star-select-button-track-padding, 0.25rem)');
    expect(text).toContain('var(--star-select-button-track-border, 1px solid var(--star-border))');
    expect(text).toContain('var(--star-select-button-track-bg, var(--star-surface-muted))');
  });

  it('resolves the tokens of each look on its bar, with the old values', () => {
    const segmented = rule(SEGMENTED).cssText;
    for (const declaration of [
      '--star-sb-on-bg: var(--star-select-button-selected-bg, var(--star-surface))',
      '--star-sb-on-color: var(--star-select-button-selected-color, var(--star-primary-text))',
      '--star-sb-on-shadow: var(--star-select-button-selected-shadow, var(--star-shadow-sm))',
      '--star-sb-height: var(--star-select-button-item-height, auto)',
      '--star-sb-pad-inline: var(--star-select-button-item-padding-inline, 1rem)',
      '--star-sb-font: var(--star-select-button-item-font, 600 14px/22px var(--star-font-sans))',
    ]) {
      expect(norm(segmented)).toContain(norm(declaration));
    }
    // The small size has its own fallbacks.
    expect(norm(rule(`${SEGMENTED}.star-segmented--sm`).cssText)).toContain(
      norm('var(--star-select-button-item-padding-inline, 0.75rem)'),
    );
  });

  it('reads the resolved values in one item rule for both looks, and the hover does not reach the selected item', () => {
    const item = rule('.star-segmented .star-segmented__item').cssText;
    expect(item).toContain('padding: var(--star-sb-pad-block) var(--star-sb-pad-inline)');
    expect(item).toContain('font: var(--star-sb-font)');
    const selected = rule('.star-segmented .star-segmented__item--on').cssText;
    expect(selected).toContain('background: var(--star-sb-on-bg)');
    expect(selected).toContain('color: var(--star-sb-on-color)');
    // The hover rules name the selected item in a `:not()`: the bar and the toggle button.
    const hover = rules.filter(
      (r): r is CSSStyleRule =>
        r instanceof CSSStyleRule &&
        r.selectorText.includes(':hover') &&
        (r.selectorText.startsWith('.star-segmented ') ||
          r.selectorText.startsWith('.star-toggle-btn')),
    );
    expect(hover.length).toBe(2);
    for (const entry of hover) {
      expect(entry.selectorText).toContain(':not(:disabled, .star-segmented__item--on)');
    }
  });

  it('reads the item tokens only on the bar of a look, so the toggle button is not restyled', () => {
    const unscoped = rules.filter(
      (r): r is CSSStyleRule =>
        r instanceof CSSStyleRule &&
        /--star-select-button-(item-(?!gap)|selected-|hover-|focus-ring)/.test(r.cssText) &&
        !/pills|:where\(:not/.test(r.selectorText),
    );
    expect(unscoped.map((r) => r.selectorText)).toEqual([]);
    // The rules of the item read only the resolved properties.
    expect(rule('.star-segmented .star-segmented__item').cssText).not.toContain(
      '--star-select-button-item',
    );
  });

  it('keeps the old pill names and reads the new ones first', () => {
    const pills = norm(rule('.star-segmented.star-select-button--pills').cssText);
    for (const declaration of [
      'gap: var(--star-select-button-pill-track-gap, var(--star-select-button-pill-gap, 0.5rem))',
      '--star-sb-radius: var(--star-select-button-pill-item-radius, var(--star-select-button-pill-radius, var(--star-radius-pill)))',
      '--star-sb-on-bg: var(--star-select-button-pill-selected-bg, var(--star-primary-fill))',
      '--star-sb-off-bg: var(--star-select-button-pill-selected-disabled-bg, var(--star-sb-on-bg))',
    ]) {
      expect(pills).toContain(norm(declaration));
    }
  });

  it('gives the selected item a fill and a frame in forced colors, and the focus an outline', () => {
    // jsdom does not parse the forced-colors rules, so the compiled text is read.
    const text = css.slice(css.indexOf('@media (forced-colors: active)'));
    // The segmented bar and the pill look: a system fill, and an inset frame that is a shape.
    // One rule for both looks: it is not scoped to the bar or to the pills.
    expect(text).toContain('.star-segmented .star-segmented__item.star-segmented__item--on');
    expect(text).toContain('box-shadow: inset 0 0 0 2px ButtonText');
    expect(text).toContain('background: Highlight');
    expect(text).toContain('outline: 2px solid CanvasText');
    expect(text).toContain('forced-color-adjust: none');
  });

  it('renders the classes that the rules match: the bar has the item, the toggle button has none', () => {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    const [bar, pills] = [...root.querySelectorAll('star-select-button')];
    expect(bar.classList).toContain('star-segmented');
    expect(bar.classList).not.toContain('star-select-button--pills');
    expect(bar.querySelector('.star-segmented__item--on')?.textContent).toContain('Yes');
    expect(pills.classList).toContain('star-select-button--pills');
    const toggle = root.querySelector('star-toggle-button')!;
    expect(toggle.querySelector('.star-segmented__item')).not.toBeNull();
    expect(toggle.closest('.star-segmented')).toBeNull();
  });
});
