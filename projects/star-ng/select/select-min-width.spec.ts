import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { StarAutoComplete, StarMultiAutoComplete } from '@star-ng/ui/autocomplete';
import { StarInputTags } from '@star-ng/ui/input-tags';
import { StarMultiColumnCombobox } from '@star-ng/ui/multi-column-combobox';
import { StarTreeSelect } from '@star-ng/ui/tree';
import { resolve } from 'node:path';
import { compileString } from 'sass';
import { StarCascadeSelect } from './cascade-select';
import { StarMultiSelect } from './multi-select';
import { StarSelect } from './select';

@Component({
  imports: [
    StarSelect,
    StarMultiSelect,
    StarCascadeSelect,
    StarTreeSelect,
    StarAutoComplete,
    StarMultiAutoComplete,
    StarInputTags,
    StarMultiColumnCombobox,
  ],
  template: `
    <star-select ariaLabel="One" />
    <star-select size="sm" ariaLabel="Small" />
    <star-multi-select ariaLabel="Many" />
    <star-cascade-select ariaLabel="Cascade" />
    <star-tree-select ariaLabel="Tree" />
    <star-autocomplete ariaLabel="Auto" />
    <star-multi-autocomplete ariaLabel="Multi auto" />
    <star-input-tags ariaLabel="Tags" />
    <star-multi-column-combobox ariaLabel="Columns" />
  `,
})
class Host {}

// The minimum width of a field is one rule on the class `.star-select`, which the host of every
// select-like control carries. jsdom has no layout, so the rule is read as text here, and the
// width itself is measured by `e2e/theming-tokens.spec.ts`.
describe('field minimum width', () => {
  let style: HTMLStyleElement;
  let rules: CSSStyleRule[];
  beforeAll(() => {
    const css = compileString(
      "@use 'layer' as config with ($layer: false);\n@use 'controls/select';",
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

  it('reads the select token, then the shared field token, then 12rem', () => {
    const rule = rules.find((r) => r.selectorText === '.star-select')!;
    expect(rule.cssText).toContain(
      'min-width: var(--star-select-min-width, var(--star-field-min-width, 12rem))',
    );
  });

  it('does not change the minimum of the small size', () => {
    const small = rules.filter((r) => /star-select--sm(\s|$)/.test(r.selectorText));
    expect(small.length).toBeGreaterThan(0);
    for (const rule of small) expect(rule.style.getPropertyValue('min-width')).toBe('');
  });

  it('puts the class of the rule on the host of every select-like control', () => {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const hosts = [...(fixture.nativeElement as HTMLElement).children];
    expect(hosts).toHaveLength(9);
    for (const host of hosts) {
      expect(host.classList, host.localName).toContain('star-select');
    }
  });
});
