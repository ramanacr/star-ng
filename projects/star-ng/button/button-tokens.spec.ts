import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { resolve } from 'node:path';
import { compileString } from 'sass';
import { StarButton } from './button';

@Component({
  imports: [StarButton],
  template: `
    <star-button iconOnly leadingIcon="ph-bold ph-gear" ariaLabel="Settings" />
    <star-button size="sm" iconOnly leadingIcon="ph-bold ph-gear" ariaLabel="Small" />
    <star-button size="lg" iconOnly [loading]="true" ariaLabel="Busy" />
    <star-button appearance="link">Link</star-button>
  `,
})
class Host {}

// The rules of `_button.scss`, compiled from the source. jsdom has no layout, so the size of a
// button is measured by `e2e/theming-tokens.spec.ts`; here the rules are read as text, with the
// number of classes of each selector (the weight that beats a size class of a theme).
describe('button size and icon tokens', () => {
  let style: HTMLStyleElement;
  let rules: CSSStyleRule[];
  beforeAll(() => {
    const css = compileString(
      "@use 'layer' as config with ($layer: false);\n@use 'controls/button';",
      {
        loadPaths: [resolve(process.cwd(), 'projects/star-ng/styles')],
      },
    ).css;
    // The unlayered build (`_layer.scss`): the same rules without `@layer starng`, which the DOM
    // of the test lists at the top level of the sheet (tools/cascade-layer.test.mjs compares them).
    style = document.createElement('style');
    style.textContent = css;
    document.head.append(style);
    rules = [...style.sheet!.cssRules].filter((r): r is CSSStyleRule => r instanceof CSSStyleRule);
  });
  afterAll(() => style.remove());

  const rule = (selector: string) => rules.find((r) => r.selectorText === selector)!;
  const classes = (selector: string) => (selector.match(/\.[\w-]+/g) ?? []).length;

  it('gives the icon rule two classes, so it beats the padding of a size class', () => {
    const icon = rule('.star-btn.star-btn--icon');
    expect(classes(icon.selectorText)).toBe(2);
    expect(icon.style.getPropertyValue('padding')).toBe('0px');
    for (const size of ['sm', 'md', 'lg']) {
      expect(classes(rule(`.star-btn--${size}`).selectorText)).toBe(1);
    }
  });

  it('keeps the padding of a link over a size class', () => {
    expect(classes(rule('.star-btn.star-btn--link').selectorText)).toBe(2);
    expect(rule('.star-btn.star-btn--link').style.getPropertyValue('padding-inline')).toBe(
      '0.125rem',
    );
  });

  it('gives the appearances and raised two classes, so they beat a variant', () => {
    const appearance = rules.find((r) => r.selectorText.includes('.star-btn.star-btn--outlined'))!;
    expect(appearance.selectorText).toContain('.star-btn.star-btn--text');
    // jsdom 31 serializes the `background: transparent` shorthand as `none`: read its longhands.
    expect(appearance.style.getPropertyValue('background-color')).toBe('transparent');
    expect(appearance.style.getPropertyValue('background-image')).toBe('none');
    expect(rule('.star-btn.star-btn--raised')).toBeDefined();
    for (const variant of ['primary', 'danger', 'contrast']) {
      expect(classes(rule(`.star-btn--${variant}`).selectorText)).toBe(1);
    }
  });

  it('reads the box of an icon-only button from a token, then from the height, then the old value', () => {
    const boxes = { md: '2.25rem', sm: '2rem', lg: '2.5rem' };
    for (const [size, old] of Object.entries(boxes)) {
      // The box keeps its old specificity (one class, two with a size), so a control that sizes its
      // own icon button with one class (the dismiss button of a banner) still wins.
      const selector = size === 'md' ? '.star-btn--icon' : `.star-btn--icon.star-btn--${size}`;
      expect(classes(selector)).toBe(size === 'md' ? 1 : 2);
      const text = rule(selector).cssText;
      const box = `var(--star-button-icon-box-${size}, var(--star-button-height-${size}, ${old}))`;
      // Width and height are the same value, so the button is a square.
      expect(text).toContain(`width: ${box}`);
      expect(text).toContain(`height: ${box}`);
    }
  });

  it('reads the glyph size from a token and falls back to the size the icon had before', () => {
    // Sass may drop the quotes of the attribute selectors, so match the selector loosely.
    const phosphor = (prefix: string) =>
      rules.find(
        (r) => r.selectorText.startsWith(`${prefix} > i:is(`) && r.selectorText.includes('ph-'),
      )!;
    // Phosphor icons: the base rule sizes them 1.25em, so that is the fallback.
    expect(phosphor('.star-btn.star-btn--icon.star-btn--sm').cssText).toContain(
      'font-size: var(--star-button-icon-glyph-sm, 1.25em)',
    );
    expect(phosphor('.star-btn.star-btn--icon').cssText).toContain(
      'font-size: var(--star-button-icon-glyph-md, 1.25em)',
    );
    // Other icons: a zero-specificity rule, so an icon font's own size rule wins when unset.
    expect(
      rule(':where(.star-btn.star-btn--icon.star-btn--lg > :is(i, .star-btn__icon))').cssText,
    ).toContain('font-size: var(--star-button-icon-glyph-lg, inherit)');
  });

  it('reads padding, gap and font size of each size from tokens with the old value', () => {
    const old = {
      sm: ['0.4rem', '0.875rem', '0.75rem'],
      md: ['0.55rem', '1.15rem', '0.8125rem'],
      lg: ['0.7rem', '1.5rem', '0.9375rem'],
    };
    for (const [size, [block, inline, font]] of Object.entries(old)) {
      const text = rule(`.star-btn--${size}`).cssText;
      expect(text).toContain(`var(--star-button-padding-block-${size}, ${block})`);
      expect(text).toContain(`var(--star-button-padding-inline-${size}, ${inline})`);
      expect(text).toContain(`var(--star-button-font-size-${size}, ${font})`);
      expect(text).toContain(`var(--star-button-gap-${size}, 0.4rem)`);
      // The height has no value of its own, and a rule of another control wins over it.
      expect(rule(`:where(.star-btn.star-btn--${size})`).cssText).toContain(
        `height: var(--star-button-height-${size}, auto)`,
      );
    }
  });

  it('renders the classes the rules match, with the icon as a direct child', () => {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const buttons = [...fixture.nativeElement.querySelectorAll('button')] as HTMLButtonElement[];
    expect(buttons[0].classList).toContain('star-btn--icon');
    expect(buttons[0].classList).toContain('star-btn--md');
    expect(buttons[0].querySelector(':scope > i')).not.toBeNull();
    expect(buttons[1].classList).toContain('star-btn--sm');
    // The spinner of a loading icon-only button is a direct child too, so it takes the glyph size.
    expect(buttons[2].classList).toContain('star-btn--lg');
    expect(buttons[2].querySelector(':scope > i')).not.toBeNull();
    expect(buttons[3].classList).toContain('star-btn--link');
    // An icon-only button has no text part, so only the box and the glyph decide its size.
    expect(buttons[0].querySelector('[data-star-part="text"]')).toBeNull();
  });
});
