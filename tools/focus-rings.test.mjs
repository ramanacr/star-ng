// Guard of the focus rings in forced colors (#217, WCAG 2.4.7 and 1.4.11).
//
// Forced colors drop every box shadow. A focus rule that draws its ring with a box shadow
// (`--star-focus-ring`, `--star-focus-ring-primary`, an inset ring of `--star-accent`) then shows
// nothing. Each such rule includes the mixin `star-focus-shadow` (`styles/_shared.scss`): next to
// the shadow it sets a transparent outline, which draws nothing in the normal look and which
// forced colors paint in the system color.
//
// The test compiles the CSS and checks that every focus rule (`:focus`, `:focus-visible`,
// `:focus-within`, also inside `:has()`) that sets a box shadow other than `none` also sets an
// outline with a style and a width. A rule of a pseudo-element (the thumb of a range input) is
// covered by an outline on its element, and a rule is covered by a rule of the same selector in
// `@media (forced-colors: active)` that sets an outline. The outlines that these rules add are
// transparent (or a system color), so the normal look does not change. NOT_A_RING lists the shadows
// of focus rules that are not the focus indicator, with the reason.
import assert from 'node:assert/strict';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import * as sass from 'sass';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const { css } = sass.compile(join(root, 'projects/star-ng/styles/star-ng.scss'), {
  style: 'expanded',
});

/** Focus rules whose box shadow is not the focus indicator. */
const NOT_A_RING = new Map([
  // A line under the command input; the frame around it has the ring (`.star-terminal:has()`).
  ['.star-terminal__input:focus-visible', 'the frame of the terminal has the ring'],
]);

/** Rules that show the focus with a shadow ring without a focus selector. */
const FOCUS_STATES = ['.star-spreadsheet__cell--active'];

/** Every style rule as `{ selector, media, declarations }` (a `Map`), media rules included. */
export function rules(text) {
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
            declarations.set(item.slice(0, colon).trim(), item.slice(colon + 1).trim());
          }
        }
        for (const selector of head.split(/,(?![^(]*\))/)) {
          found.push({
            selector: selector.trim().replace(/\s+/g, ' '),
            // The cascade layer of the library (`@layer starng`) is not a condition: left out.
            media: stack.filter((at) => !at.startsWith('@layer')).join(' '),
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

/** `true` when the declarations draw an outline (a style other than `none`, a width over 0). */
function outlined(declarations) {
  const outline = declarations.get('outline');
  if (outline) return !/^(none|0)\b/.test(outline) && !/\bnone\b/.test(outline);
  const style = declarations.get('outline-style');
  return !!style && style !== 'none' && declarations.get('outline-width') !== '0';
}

/** The focus rules with a box shadow and no outline that forced colors would show. */
export function missingOutlines(text) {
  const all = rules(text);
  const forced = all.filter((rule) => /forced-colors:\s*active/.test(rule.media));
  const found = [];
  for (const rule of all) {
    if (/forced-colors|keyframes/.test(rule.media)) continue;
    const focus =
      /:focus(-visible|-within)?(?![\w-])/.test(rule.selector) ||
      FOCUS_STATES.some((state) => rule.selector.endsWith(state));
    if (!focus) continue;
    const shadow = rule.declarations.get('box-shadow');
    if (!shadow || shadow === 'none' || NOT_A_RING.has(rule.selector)) continue;
    if (outlined(rule.declarations)) continue;
    // A pseudo-element: the outline is on its element (`:focus-visible::-webkit-slider-thumb`).
    const host = rule.selector.replace(/::[\w-]+$/, '');
    if (
      host !== rule.selector &&
      all.some((other) => other.selector === host && outlined(other.declarations))
    ) {
      continue;
    }
    if (forced.some((other) => other.selector === rule.selector && outlined(other.declarations))) {
      continue;
    }
    found.push(rule.selector);
  }
  return found;
}

test('every focus rule with a box shadow sets an outline for forced colors', () => {
  assert.deepEqual(missingOutlines(css), []);
});

test('the outline next to a shadow ring is transparent, so the normal look keeps one ring', () => {
  const colored = [];
  for (const rule of rules(css)) {
    if (/forced-colors/.test(rule.media)) continue;
    const shadow = rule.declarations.get('box-shadow') ?? '';
    const outline = rule.declarations.get('outline') ?? '';
    if (!/focus-ring|--star-accent|--star-sb-focus/.test(shadow) || !outline) continue;
    if (!/:focus/.test(rule.selector) && !FOCUS_STATES.some((s) => rule.selector.endsWith(s))) {
      continue;
    }
    if (outline === 'none' || / transparent$/.test(outline)) continue;
    colored.push(`${rule.selector}: outline ${outline}`);
  }
  // The chart target has an outline and a shadow gap between the outline and the mark, by design.
  assert.deepEqual(
    colored.filter((item) => !item.startsWith('.star-chart__target')),
    [],
  );
});

test('the check finds a shadow ring without an outline', () => {
  const sample = `
.a:focus-visible { box-shadow: var(--star-focus-ring); }
.b:focus-visible { outline: 2px solid transparent; box-shadow: var(--star-focus-ring); }
.c:focus-visible { outline: none; box-shadow: var(--star-focus-ring); }
.d:has(input:focus-visible) { box-shadow: var(--star-focus-ring); }
.e:focus-visible { outline: 2px solid transparent; }
.e:focus-visible::-webkit-slider-thumb { box-shadow: var(--star-focus-ring); }
.f:focus-visible { box-shadow: var(--star-focus-ring); }
@media (forced-colors: active) { .f:focus-visible { outline: 2px solid CanvasText; } }
`;
  assert.deepEqual(missingOutlines(sample), [
    '.a:focus-visible',
    '.c:focus-visible',
    '.d:has(input:focus-visible)',
  ]);
});
