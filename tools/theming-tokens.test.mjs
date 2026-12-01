// Guard of the theming tokens of the button, the field minimum width and the select button.
//
// Like the compact tokens (`compact-tokens.test.mjs`), these tokens are not declared on `:root`.
// Every rule that reads one carries the value that the control had before the token as the
// `var()` fallback, so a page that sets none of them looks as before, and a theme or a wrapper
// sets one to change a control. This test compiles the CSS and checks, for every token below,
// that
//
// 1. a rule reads it (a token that nothing reads is a dead token), and every read has a fallback
//    that is one of the values listed here (the look before the token);
// 2. no stylesheet declares it (a declared default would win over the per-control fallbacks);
// 3. the docs page of the control lists it;
// 4. no token of the same families is read in the CSS without being listed here, so a new token
//    cannot be added without a fallback check and a docs row.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import * as sass from 'sass';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const styles = join(root, 'projects/star-ng/styles');
const { css } = sass.compile(join(styles, 'star-ng.scss'));
const controls = join(root, 'projects/docs/src/app/controls');

/** token -> { fallbacks: the allowed `var()` fallbacks, page: the docs page that lists it } */
const TOKENS = {};

/** Adds the tokens of one family. */
function add(page, entries) {
  for (const [name, fallbacks] of Object.entries(entries)) {
    assert.ok(!(name in TOKENS), `${name} is listed twice`);
    TOKENS[name] = { fallbacks, page };
  }
}

// Button: a scale per size.
const SIZES = {
  sm: { block: '0.4rem', inline: '0.875rem', font: '0.75rem', box: '2rem' },
  md: { block: '0.55rem', inline: '1.15rem', font: '0.8125rem', box: '2.25rem' },
  lg: { block: '0.7rem', inline: '1.5rem', font: '0.9375rem', box: '2.5rem' },
};
for (const [size, v] of Object.entries(SIZES)) {
  add('button.page.ts', {
    // `auto`: the height of a button with text comes from its text; the icon box falls back to it.
    [`--star-button-height-${size}`]: ['auto', v.box],
    [`--star-button-padding-block-${size}`]: [v.block],
    [`--star-button-padding-inline-${size}`]: [v.inline],
    [`--star-button-gap-${size}`]: ['0.4rem'],
    [`--star-button-font-size-${size}`]: [v.font],
    [`--star-button-icon-box-${size}`]: [`var(--star-button-height-${size}, ${v.box})`],
    [`--star-button-icon-glyph-${size}`]: ['inherit'],
  });
}

// Field minimum width: the select family (the class `.star-select` is on each host), the shared
// field token, the date and time pickers and the input of the autocomplete.
add('select.page.ts', {
  '--star-select-min-width': ['var(--star-field-min-width, 12rem)'],
  '--star-field-min-width': ['12rem', '11rem', '16rem', '9rem'],
});
add('date-picker.page.ts', {
  '--star-date-min-width': ['var(--star-field-min-width, 11rem)'],
  '--star-date-range-min-width': ['var(--star-field-min-width, 16rem)'],
});
add('time-picker.page.ts', { '--star-time-min-width': ['var(--star-field-min-width, 9rem)'] });
add('autocomplete.page.ts', { '--star-ac-input-min-width': ['6rem'] });

/** Families: a token of these in the CSS must be listed above. */
const FAMILIES = [
  /^--star-button-(height|padding-block|padding-inline|gap|font-size|icon-)/,
  /^--star-(select|field|date|date-range|time|ac-input)-min-width$/,
];

/** The text between the parentheses that start at `open` (the index of the `(`). */
function group(text, open) {
  let depth = 0;
  for (let i = open; i < text.length; i++) {
    if (text[i] === '(') depth++;
    if (text[i] === ')' && --depth === 0) return text.slice(open + 1, i);
  }
  throw new Error('unbalanced parentheses');
}

/** Every `var(--star-...)` read of the CSS: `{ name, fallback }`, `fallback` is `null` when none. */
function reads(text) {
  const found = [];
  for (const match of text.matchAll(/var\((?=--star-)/g)) {
    const inner = group(text, match.index + 3);
    const comma = inner.indexOf(',');
    const name = (comma < 0 ? inner : inner.slice(0, comma)).trim();
    const fallback =
      comma < 0
        ? null
        : inner
            .slice(comma + 1)
            .trim()
            .replace(/\s+/g, ' ');
    found.push({ name, fallback });
  }
  return found;
}

const all = reads(css);

test('every read of a theming token has the fallback of the old look', () => {
  for (const [name, { fallbacks }] of Object.entries(TOKENS)) {
    const own = all.filter((item) => item.name === name);
    assert.ok(own.length > 0, `no rule reads ${name}`);
    for (const { fallback } of own) {
      assert.notEqual(fallback, null, `${name} is read without a fallback`);
      assert.ok(
        fallbacks.includes(fallback),
        `${name} has the fallback ${fallback}, expected one of ${fallbacks.join(' | ')}`,
      );
    }
  }
});

test('no stylesheet declares a theming token', () => {
  for (const name of Object.keys(TOKENS)) {
    assert.doesNotMatch(css, new RegExp(`${name}\\s*:`), `${name} is declared in a stylesheet`);
  }
});

test('no token of a theming family is read without being listed', () => {
  const unknown = [...new Set(all.map((item) => item.name))].filter(
    (name) => FAMILIES.some((family) => family.test(name)) && !(name in TOKENS),
  );
  assert.deepEqual(unknown, [], `unlisted tokens: ${unknown.join(', ')}`);
});

test('the docs page of each control lists every token', () => {
  for (const [name, { page }] of Object.entries(TOKENS)) {
    const source = readFileSync(join(controls, page), 'utf8');
    assert.match(source, new RegExp(`name: '${name}'`), `${name} is not on ${page}`);
  }
});
