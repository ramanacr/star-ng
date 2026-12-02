// Guard of the text boxes of the fields: the native types (#203) and the filled look (#208).
//
// 1. `.star-input` resets the native parts of every text box type (date and time parts, the
//    file button, the spin buttons of a number, the cancel button of a search) through the mixin
//    `star-native-field-reset`, and the time picker resets the date and time parts. A native
//    select with the class `star-input` has the minimum height of a text input at each size.
// 2. Every native text box of a field control (an `input`, `button` or `select` whose class is
//    `star-input` or ends in `__input` or `__trigger`) has a base rule (not one for a size or a
//    state) that sets its line height (`line-height`, or the `font` shorthand): a native element
//    otherwise has `line-height: normal` and is lower than a text input.
// 3. Every text-like control has the input `variant` with the default `inputVariant` of
//    `provideStarNg`, and binds the filled class of its family; every host of the select and date
//    families binds it, so a new member of a family cannot miss it.
// 4. Each filled class has a rule that draws the filled look on the box of the control, and the
//    rule comes before the open and invalid rules of the same weight, which must win over it.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import * as sass from 'sass';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const lib = join(root, 'projects/star-ng');
const { css } = sass.compile(join(lib, 'styles/star-ng.scss'));

/** Splits at the commas that are not inside brackets. */
function splitTop(text) {
  const parts = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '(' || c === '[') depth++;
    else if (c === ')' || c === ']') depth--;
    else if (c === ',' && depth === 0) {
      parts.push(text.slice(start, i));
      start = i + 1;
    }
  }
  parts.push(text.slice(start));
  return parts.map((part) => part.replace(/\s+/g, ' ').trim()).filter(Boolean);
}

/** The rules of the CSS in order (top level and inside at-rules). */
const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, selector, body], index) => ({
  index,
  selectors: splitTop(selector.replace(/\/\*[\s\S]*?\*\//g, '')),
  declarations: Object.fromEntries(
    body
      .split(';')
      .map((part) => part.trim())
      .filter((part) => part.includes(':'))
      .map((part) => [
        part.slice(0, part.indexOf(':')).trim(),
        part.slice(part.indexOf(':') + 1).trim(),
      ]),
  ),
}));

/** The rules with exactly this selector. */
const ruleOf = (selector) => rules.filter((rule) => rule.selectors.includes(selector));

test('starInput resets the native parts of every text box type', () => {
  const expect = {
    '.star-input::-webkit-datetime-edit': { 'padding-block': '0' },
    '.star-input::-webkit-datetime-edit-fields-wrapper': { 'padding-block': '0' },
    '.star-input::-webkit-datetime-edit-day-field': { 'padding-block': '0' },
    '.star-input::-webkit-datetime-edit-week-field': { 'padding-block': '0' },
    '.star-input::-webkit-datetime-edit-meridiem-field': { 'padding-block': '0' },
    '.star-input::-webkit-calendar-picker-indicator': { 'padding-block': '0', 'margin-block': '0' },
    '.star-input::file-selector-button': { 'margin-block': '-2px' },
    '.star-input[type=number]': { appearance: 'textfield' },
    '.star-input::-webkit-inner-spin-button': { appearance: 'none' },
    '.star-input::-webkit-outer-spin-button': { appearance: 'none' },
    '.star-input[type=search]': { appearance: 'textfield' },
    '.star-input::-webkit-search-cancel-button': { appearance: 'none' },
    '.star-input::-webkit-search-decoration': { appearance: 'none' },
    '.star-time__input::-webkit-datetime-edit-fields-wrapper': { 'padding-block': '0' },
    '.star-time__input::-webkit-datetime-edit-hour-field': { 'padding-block': '0' },
  };
  for (const [selector, declarations] of Object.entries(expect)) {
    const found = rules.filter((rule) =>
      rule.selectors.some((own) => own.replace(/["']/g, '') === selector),
    );
    assert.ok(found.length, `no rule for ${selector}`);
    for (const [name, value] of Object.entries(declarations)) {
      assert.ok(
        found.some((rule) => rule.declarations[name] === value),
        `${selector} sets no ${name}: ${value}`,
      );
    }
    // One rule per pseudo-element: an unknown pseudo-element drops the whole list.
    if (selector.includes('::')) {
      for (const rule of found) assert.equal(rule.selectors.length, 1, `${selector} is in a list`);
    }
  }
});

test('a native select with star-input has the height of a text input', () => {
  // A height, not a minimum: Safari draws a small native select taller, and a minimum does not
  // lower it. One line, two block paddings of the size (Sass folds the products of numbers) and the border.
  for (const [size, padding] of [
    ['', '+ 1.25rem +'],
    ['--sm', '+ 2 * var(--star-control-sm-padding-block, 0.5rem) +'],
    ['--lg', '+ 2rem +'],
  ]) {
    const selector = `select.star-input${size}:not([multiple], [size])`;
    const [rule] = ruleOf(selector);
    assert.ok(rule, `no rule for ${selector}`);
    const value = rule.declarations['block-size'];
    assert.ok(value?.startsWith('calc(1lh + '), `${selector}: ${value}`);
    assert.ok(value.includes(padding) && value.endsWith('+ 2px)'), `${selector}: ${value}`);
    // A file input has the same height (Safari draws its file button taller than the line).
    const fileSelector = `input.star-input${size}[type=file]`;
    const [file] = [...ruleOf(fileSelector), ...ruleOf(`input.star-input${size}[type='file']`)];
    assert.ok(file, `no rule for ${fileSelector}`);
    assert.equal(file.declarations['block-size'], value, fileSelector);
  }
  // The height includes the padding and the border, whatever the box sizing of the page.
  const [base] = [
    ...ruleOf('input.star-input[type=file]'),
    ...ruleOf("input.star-input[type='file']"),
  ];
  assert.equal(base?.declarations['box-sizing'], 'border-box');
});

function sources(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) out.push(...sources(path));
    else if (name.endsWith('.ts') && !name.endsWith('.spec.ts')) out.push(path);
  }
  return out;
}
const files = sources(lib)
  .filter((path) => !relative(lib, path).startsWith('specs/'))
  .map((path) => ({
    name: relative(lib, path).split('\\').join('/'),
    text: readFileSync(path, 'utf8'),
  }));

test('every native text box of a field control sets its line height', () => {
  /** A text box: a native element with a class `star-input`, `…__input` or `…__trigger`. */
  const element = /<(input|button|select|textarea)\b([^>]*?)\/?>/gs;
  const boxes = new Map();
  // The controls that a `star-field` labels, and every element with `star-input`.
  for (const { name, text } of files) {
    const field =
      /@star-ng\/ui\/field'|StarOptionListBase|StarDateInputBase|class StarField\b/.test(text);
    for (const [, tag, attributes] of text.matchAll(element)) {
      const type = /\btype="([^"]+)"/.exec(attributes)?.[1] ?? '';
      if (['checkbox', 'radio', 'range', 'color', 'hidden'].includes(type)) continue;
      const classes = (/\bclass="([^"]*)"/.exec(attributes)?.[1] ?? '').split(/\s+/);
      if (classes.includes('star-sr-only')) continue;
      const own = classes.filter(
        (cls) => cls === 'star-input' || (field && /^star-[a-z-]+__(input|trigger)$/.test(cls)),
      );
      if (own.length) boxes.set(own.join(' '), `${name} <${tag}>`);
    }
  }
  for (const expected of ['star-select__trigger star-cascade__trigger', 'star-time__input']) {
    assert.ok(
      [...boxes.keys()].some((classes) => classes.includes(expected)),
      `the scan found ${expected}`,
    );
  }
  // A base rule of the class (no ancestor, so not only a size or a state) that sets a line
  // height other than `normal`, or the `font` shorthand.
  const sets = (cls) =>
    rules.some(
      (rule) =>
        (('line-height' in rule.declarations && rule.declarations['line-height'] !== 'normal') ||
          'font' in rule.declarations) &&
        rule.selectors.some((selector) =>
          new RegExp(`^[a-z]*\\.${cls}(?![\\w-])[^\\s>+~:]*$`).test(selector),
        ),
    );
  const missing = [...boxes]
    .filter(([classes]) => !classes.split(' ').some(sets))
    .map(([classes, where]) => `${where}: .${classes.split(' ').join(', .')}`);
  assert.deepEqual(missing, []);
});

/** Text-like controls: file, class, and the filled class that its host or input binds. */
const TEXT_LIKE = [
  ['field/field.ts', 'StarInput', 'star-input--filled'],
  ['input-mask/input-mask.ts', 'StarInputMask', 'star-input--filled'],
  ['input-number/input-number.ts', 'StarInputNumber', 'star-number--filled'],
  ['password/password.ts', 'StarPassword', 'star-password--filled'],
  ['input-otp/input-otp.ts', 'StarInputOtp', 'star-otp--filled'],
  ['select/option-list-base.ts', 'StarOptionListBase', null],
  ['select/select.ts', 'StarSelect', 'star-select--filled'],
  ['select/multi-select.ts', 'StarMultiSelect', 'star-select--filled'],
  ['autocomplete/autocomplete.ts', 'StarAutoComplete', 'star-select--filled'],
  [
    'multi-column-combobox/multi-column-combobox.ts',
    'StarMultiColumnCombobox',
    'star-select--filled',
  ],
  ['select/cascade-select.ts', 'StarCascadeSelect', 'star-select--filled'],
  ['tree/tree.ts', 'StarTreeSelect', 'star-select--filled'],
  ['input-tags/input-tags.ts', 'StarInputTags', 'star-select--filled'],
  ['date-picker/date-picker.ts', 'StarDateInputBase', null],
  ['date-picker/date-picker.template.ts', null, 'star-date--filled'],
  ['date-picker/time-picker.ts', 'StarTimePicker', 'star-date--filled'],
];

test('every text-like control has variant and binds its filled class', () => {
  for (const [name, cls, filled] of TEXT_LIKE) {
    const file = files.find((entry) => entry.name === name);
    assert.ok(file, name);
    if (
      cls &&
      !['StarSelect', 'StarMultiSelect', 'StarAutoComplete', 'StarMultiColumnCombobox'].includes(
        cls,
      )
    ) {
      const body = file.text
        .split(/^export (?:abstract )?class /m)
        .find((part) => new RegExp(`^${cls}[\\s<]`).test(part));
      assert.ok(body, `${name} ${cls}`);
      assert.match(
        body,
        /readonly variant = input<StarInputVariant>\(this\.defaults\.inputVariant \?\? 'outlined'\)/,
        `${cls} has no variant with the inputVariant default`,
      );
    }
    if (filled) {
      assert.ok(
        file.text.includes(`'[class.${filled}]': "variant() === 'filled'"`) ||
          file.text.includes(`[class.${filled}]="variant() === 'filled'"`),
        `${name} does not bind ${filled}`,
      );
    }
  }
  // Every host of the select and date families binds the filled class of its family.
  for (const { name, text } of files) {
    for (const [, classes] of text.matchAll(/\bclass: '([^']*)'/g)) {
      for (const family of ['star-select', 'star-date']) {
        if (!classes.split(' ').includes(family)) continue;
        const own =
          text.includes(`'[class.${family}--filled]'`) ||
          text.includes('...STAR_DATE_HOST') ||
          text.includes('...HOST');
        assert.ok(own, `${name}: a host with ${family} does not bind ${family}--filled`);
      }
    }
  }
});

test('the filled look of each family comes before its open and invalid rules', () => {
  const FILLED = {
    '.star-input--filled': ['.star-input[aria-invalid=true]', '.star-input:focus'],
    '.star-number--filled .star-number__control': ['.star-number--invalid .star-number__control'],
    '.star-password--filled .star-password__control': [
      '.star-password--invalid .star-password__control',
    ],
    '.star-select--filled .star-select__control': [
      '.star-select--open .star-select__control',
      '.star-select--invalid .star-select__control',
    ],
    '.star-date--filled .star-date__control': [
      '.star-date--open .star-date__control',
      '.star-date--invalid .star-date__control',
    ],
    '.star-otp--filled .star-otp__box': [
      '.star-otp--invalid .star-otp__box',
      '.star-otp__box:focus',
    ],
  };
  const norm = (selector) => selector.replace(/"/g, "'");
  /** Weight of a selector: [ids, classes + attributes + pseudo-classes, elements]. */
  const weight = (selector) => {
    const plain = selector.replace(/::[\w-]+/g, '');
    return [
      (plain.match(/#[\w-]+/g) ?? []).length,
      (plain.match(/\.[\w-]+|\[[^\]]*\]|:(?!:)[\w-]+/g) ?? []).length,
      (plain.match(/(^|[\s>+~])[a-z][\w-]*/g) ?? []).length,
    ];
  };
  const compare = (a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2];
  for (const [selector, states] of Object.entries(FILLED)) {
    const [rule] = rules.filter((entry) => entry.selectors.map(norm).includes(selector));
    assert.ok(rule, `no rule for ${selector}`);
    assert.equal(rule.declarations['border-color'], 'transparent', selector);
    assert.equal(
      rule.declarations['border-block-end-color'],
      'var(--star-border-strong)',
      selector,
    );
    for (const state of states) {
      const later = rules.filter((entry) => entry.selectors.map(norm).includes(state));
      assert.ok(later.length, `no rule for ${state}`);
      // A state rule of the same weight wins only when it comes later; a heavier one always wins.
      const order = compare(weight(state), weight(selector));
      assert.ok(order >= 0, `${state} is lighter than ${selector}`);
      if (order === 0) {
        for (const entry of later)
          assert.ok(entry.index > rule.index, `${state} before ${selector}`);
      }
    }
  }
});
