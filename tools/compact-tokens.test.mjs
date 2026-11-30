// Guard of the compact `sm` size tokens (`--star-control-sm-*`, see `styles/_shared.scss`).
//
// The tokens are not declared on `:root`: every rule that reads one carries the value that `sm`
// had before the tokens existed as the `var()` fallback. So a page that sets none of them looks
// exactly as before, and a theme or a wrapper sets one to change every `sm` control. This test
// compiles the CSS and checks that
//
// 1. no rule reads a token without a fallback (it would drop the declaration on a page that does
//    not set it), and no fallback is a value that changes the old look;
// 2. no stylesheet declares a token (a declared default would win over the fallbacks, which differ
//    per control: the date toggle is 2.25rem, the number step button 2rem, the clear button 1.5rem);
// 3. the docs page of the field lists every token.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import * as sass from 'sass';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const styles = join(root, 'projects/star-ng/styles');
const { css } = sass.compile(join(styles, 'star-ng.scss'));

/** The fallbacks that each token may have: the value of `sm` before the tokens. */
const FALLBACKS = {
  'padding-block': ['0.5rem'],
  'padding-inline': ['0.75rem'],
  'font-size': ['0.8125rem'],
  // `inherit`: an element that takes the line height of the page. `normal`: a native button or
  // input. `1.5`: the textarea. `1.375rem`: the 22px line of the body that the autocomplete row
  // (`--star-ac-row`) always assumed.
  'line-height': ['inherit', 'normal', '1.5', '1.375rem'],
  // The date toggle, the number step button and the clear button.
  'toggle-size': ['2.25rem', '2rem', '1.5rem'],
  'icon-size': ['1rem'],
  // The textarea keeps its 5.5rem; the select control has no minimum.
  'min-height': ['5.5rem', '0'],
};

/** Every `var(--star-control-sm-<name>, <fallback>)` of the CSS, `fallback` is `null` when none. */
function reads(text) {
  return [...text.matchAll(/var\(--star-control-sm-([a-z-]+)\s*(?:,\s*([^()]+?))?\s*\)/g)].map(
    (match) => ({ name: match[1], fallback: match[2] ?? null }),
  );
}

test('every read of a compact size token has the fallback of the old look', () => {
  const found = reads(css);
  assert.ok(found.length > 30, `only ${found.length} reads of the tokens`);
  for (const { name, fallback } of found) {
    assert.ok(name in FALLBACKS, `unknown token --star-control-sm-${name}`);
    assert.notEqual(fallback, null, `--star-control-sm-${name} is read without a fallback`);
    assert.ok(
      FALLBACKS[name].includes(fallback),
      `--star-control-sm-${name} has the fallback ${fallback}, expected one of ${FALLBACKS[name]}`,
    );
  }
  for (const name of Object.keys(FALLBACKS)) {
    assert.ok(
      found.some((item) => item.name === name),
      `no rule reads --star-control-sm-${name}`,
    );
  }
});

test('no stylesheet declares a compact size token', () => {
  assert.doesNotMatch(css, /--star-control-sm-[a-z-]+\s*:/);
});

test('the field page of the docs lists every token', () => {
  const page = readFileSync(join(root, 'projects/docs/src/app/controls/field.page.ts'), 'utf8');
  for (const name of Object.keys(FALLBACKS)) {
    assert.match(
      page,
      new RegExp(`name: '--star-control-sm-${name}'`),
      `--star-control-sm-${name} is not in the CSS variables of the field page`,
    );
  }
});
