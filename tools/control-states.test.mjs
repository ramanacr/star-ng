// Guard of the shared states of the controls.
//
// Disabled (#215): every rule of a disabled state (`:disabled`, `[aria-disabled=true]`, a
// `--disabled` class) that sets an opacity reads it through `star-disabled-opacity`: the token of
// the control, then `--star-state-disabled-opacity`, then the one default. A new rule with a
// fixed opacity would bring back a control that looks more or less disabled than the others.
// The tokens and their docs rows are checked by `theming-tokens.test.mjs`.
import assert from 'node:assert/strict';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import * as sass from 'sass';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const { css } = sass.compile(join(root, 'projects/star-ng/styles/star-ng.scss'), {
  style: 'expanded',
});

/** Every style rule as `{ selector, media, declarations }` (a `Map`), media rules included. */
function rules(text) {
  const clean = text.replace(/\/\*[\s\S]*?\*\//g, '');
  const found = [];
  const stack = [];
  let start = 0;
  for (let i = 0; i < clean.length; i++) {
    if (clean[i] === '{') {
      const head = clean.slice(start, i).trim();
      const close = clean.indexOf('}', i);
      const next = clean.indexOf('{', i + 1);
      if (!head.startsWith('@') && close >= 0 && (next < 0 || close < next)) {
        const declarations = new Map();
        for (const item of clean.slice(i + 1, close).split(';')) {
          const colon = item.indexOf(':');
          if (colon > 0) {
            declarations.set(
              item.slice(0, colon).trim(),
              item
                .slice(colon + 1)
                .trim()
                .replace(/\s+/g, ' '),
            );
          }
        }
        for (const selector of head.split(/,(?![^(]*\))/)) {
          found.push({
            selector: selector.trim().replace(/\s+/g, ' '),
            media: stack.join(' '),
            declarations,
          });
        }
        i = close;
      } else {
        stack.push(head);
      }
      start = i + 1;
    } else if (clean[i] === '}') {
      stack.pop();
      start = i + 1;
    } else if (clean[i] === ';' && !stack.length) {
      start = i + 1;
    }
  }
  return found;
}

const all = rules(css);

const DISABLED = /:disabled|\[aria-disabled=["']?true["']?\]|--disabled\b/;
/** Rules of a disabled state whose opacity is not the disabled look, with the reason. */
const NOT_THE_LOOK = new Map([
  // A loading row of the list box is `aria-disabled` but shows the spinner in full.
  ['.star-listbox__option--loading[aria-disabled=true]', 'the loading row'],
]);

test('every disabled state reads the shared disabled opacity', () => {
  const fixed = [];
  let read = 0;
  for (const rule of all) {
    const opacity = rule.declarations.get('opacity');
    if (!opacity || !DISABLED.test(rule.selector) || NOT_THE_LOOK.has(rule.selector)) continue;
    const match =
      /^var\(--star-[a-z-]+-disabled-opacity, var\(--star-state-disabled-opacity, 0\.5\)\)$/.test(
        opacity,
      );
    if (match) read++;
    else fixed.push(`${rule.selector}: opacity ${opacity}`);
  }
  assert.deepEqual(fixed, []);
  assert.ok(read >= 45, `only ${read} disabled rules read the token`);
});

test('forced colors give the disabled controls GrayText', () => {
  const forced = all.filter(
    (rule) =>
      /forced-colors: active/.test(rule.media) && rule.declarations.get('color') === 'GrayText',
  );
  const covered = forced.map((rule) => rule.selector).join(' ');
  for (const part of [
    '.star-menu__item',
    '.star-tree__item',
    '.star-listbox__option',
    '.star-check--disabled',
  ]) {
    assert.ok(covered.includes(part), `${part} has no GrayText rule`);
  }
});
