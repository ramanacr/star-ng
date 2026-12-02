// Guard of the sizes of the controls.
//
// 1. The box of each control below (the choice controls, avatar, badge, slider thumb, rating star,
//    paginator button, stepper number, one-time code box, speed dial, dock, scroll top, progress
//    bar and the table cells) reads its size from a token: a length written in the rule itself is
//    allowed only as the `var()` fallback, so a theme can always size the control. The tokens and
//    their fallbacks are checked by `theming-tokens.test.mjs`.
// 2. Every rule of a size class of these controls (`--sm`, `--md`, `--lg`, `--xl`, and the thin
//    progress bar) sets its sizes through a token too, so a new size cannot bring back a fixed box.
// 3. The checkbox, the radio (and its group) and the toggle switch have the input `size` with the
//    small size, so a choice control fits next to the compact fields of a dense table.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import * as sass from 'sass';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const { css } = sass.compile(join(root, 'projects/star-ng/styles/star-ng.scss'));

const BOX = ['width', 'height'];
const FONT = ['font', 'font-size'];
/** Selector -> the size properties its rules must read from a token (at least one rule each). */
const BOXES = {
  '.star-check__box': [...BOX, 'font-size'],
  '.star-check--sm .star-check__box': [...BOX, 'font-size'],
  '.star-radio__dot': BOX,
  '.star-radio--sm .star-radio__dot': BOX,
  '.star-radio__input:checked + .star-radio__dot': ['border'],
  '.star-radio--sm .star-radio__input:checked + .star-radio__dot': ['border-width'],
  '.star-switch__track': BOX,
  '.star-switch--sm .star-switch__track': BOX,
  '.star-switch__thumb': BOX,
  '.star-switch--sm .star-switch__thumb': BOX,
  '.star-switch__input:checked + .star-switch__track .star-switch__thumb': ['translate'],
  '.star-switch--sm .star-switch__input:checked + .star-switch__track .star-switch__thumb': [
    'translate',
  ],
  '.star-avatar': [...BOX, 'font'],
  '.star-avatar--sm': [...BOX, 'font-size'],
  '.star-avatar--lg': [...BOX, 'font-size'],
  '.star-avatar--xl': [...BOX, 'font-size'],
  '.star-badge': ['min-width', 'height', 'font'],
  '.star-badge--sm': ['min-width', 'height', 'font-size'],
  '.star-badge--lg': ['min-width', 'height', 'font-size'],
  '.star-badge.star-badge--dot': ['min-width', ...BOX],
  '.star-slider__input::-webkit-slider-thumb': [...BOX, 'margin-top'],
  '.star-slider__input::-moz-range-thumb': BOX,
  '.star-slider__input::-webkit-slider-runnable-track': ['height'],
  '.star-slider__input::-moz-range-track': ['height'],
  '.star-rating__star': [...BOX, 'font-size'],
  '.star-paginator__btn': ['min-width', 'height'],
  '.star-stepper__number': [...BOX, 'font'],
  '.star-otp__box': ['flex', ...BOX, 'font'],
  '.star-speed-dial__fab': [...BOX, 'font-size'],
  '.star-speed-dial--sm .star-speed-dial__fab': [...BOX, 'font-size'],
  '.star-speed-dial__action': BOX,
  '.star-dock__item': [...BOX, 'font-size'],
  '.star-scroll-top__btn': BOX,
  '.star-progress__track': ['height'],
  '.star-progress--thin .star-progress__track': ['height'],
  '.star-table th': ['padding'],
  '.star-table--sm th': ['padding'],
};

/** A size class of a control of this guard: every size it sets must read a token. */
const SIZE_CLASS =
  /\.star-(check|radio|switch|avatar|badge|speed-dial|progress|table)--(sm|md|lg|xl|thin|dot)\b/;
/** The size properties of a size class. */
const SIZE = /^(?:min-|max-)?(?:width|height)$|^(?:font|font-size|padding|border-width|translate)$/;

/** The value without its `var()` groups (each becomes `TOKEN`). */
function withoutVars(value) {
  let out = '';
  for (let i = 0; i < value.length;) {
    if (!value.startsWith('var(', i)) {
      out += value[i++];
      continue;
    }
    let depth = 0;
    let j = i + 3;
    for (; j < value.length; j++) {
      if (value[j] === '(') depth++;
      if (value[j] === ')' && --depth === 0) break;
    }
    out += 'TOKEN';
    i = j + 1;
  }
  return out;
}

/** The rules of the CSS (top level and inside at-rules): `{ selectors, declarations }`. */
function rules(text) {
  const found = [];
  for (const [, selector, body] of text.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const selectors = selector
      .split(',')
      .map((part) => part.replace(/\s+/g, ' ').trim())
      .filter(Boolean);
    const declarations = body
      .split(';')
      .map((part) => part.trim())
      .filter((part) => part.includes(':'))
      .map((part) => {
        const colon = part.indexOf(':');
        return [part.slice(0, colon).trim(), part.slice(colon + 1).trim()];
      });
    found.push({ selectors, declarations });
  }
  return found;
}

const all = rules(css);
/** A length written in a value outside its `var()` groups (`0` and unitless numbers are fine). */
const LENGTH = /\d(?:rem|px|em)\b/;

test('the box of each control reads its size from a token', () => {
  for (const [selector, properties] of Object.entries(BOXES)) {
    const own = all.filter((rule) => rule.selectors.includes(selector));
    assert.ok(own.length > 0, `no rule styles ${selector}`);
    for (const property of properties) {
      const values = own.flatMap((rule) =>
        rule.declarations.filter(([name]) => name === property).map(([, value]) => value),
      );
      assert.ok(values.length > 0, `${selector} sets no ${property}`);
      for (const value of values) {
        assert.match(
          value,
          /var\(--star-/,
          `${selector} sets ${property}: ${value} without a token`,
        );
        assert.doesNotMatch(
          withoutVars(value),
          LENGTH,
          `${selector} sets ${property}: ${value} with a fixed length`,
        );
      }
    }
  }
});

test('every size class of these controls sets its sizes through a token', () => {
  let count = 0;
  for (const rule of all) {
    if (!rule.selectors.some((selector) => SIZE_CLASS.test(selector))) continue;
    for (const [name, value] of rule.declarations) {
      if (!SIZE.test(name) || /^(?:0|auto|none|inherit)$/.test(value)) continue;
      count++;
      assert.doesNotMatch(
        withoutVars(value),
        LENGTH,
        `${rule.selectors.join(', ')} sets ${name}: ${value} without a token`,
      );
    }
  }
  assert.ok(count >= 20, `only ${count} sizes in the size classes`);
});

test('the choice controls have a small size', () => {
  const data = readFileSync(join(root, 'projects/docs/src/app/generated/docs-data.ts'), 'utf8');
  const start = data.indexOf('{', data.indexOf('export const DOCS_API'));
  let depth = 0;
  let end = start;
  for (; end < data.length; end++) {
    if (data[end] === '{') depth++;
    if (data[end] === '}' && --depth === 0) break;
  }
  const api = JSON.parse(data.slice(start, end + 1));
  for (const name of ['StarCheckbox', 'StarRadioGroup', 'StarRadio', 'StarToggleSwitch']) {
    assert.ok(api[name], `${name} is not in the docs data`);
    const input = api[name].inputs.find((member) => member.name === 'size');
    assert.ok(input, `${name} has no size input`);
    assert.match(input.type, /'sm'/, `${name}: size has no 'sm'`);
  }
});
