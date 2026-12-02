// Guard of the shared states of the controls.
//
// Disabled (#215): every rule of a disabled state (`:disabled`, `[aria-disabled=true]`, a
// `--disabled` class) that sets an opacity reads it through `star-disabled-opacity`: the token of
// the control, then `--star-state-disabled-opacity`, then the one default. A new rule with a
// fixed opacity would bring back a control that looks more or less disabled than the others.
// The tokens and their docs rows are checked by `theming-tokens.test.mjs`.
//
// Hover and selected (#216): the hover and selected rules of the items of the selection controls
// read their state tokens (`--star-<control>-<part>-<state>-<property>`), so a theme changes them
// without targeting internal classes. A rule that sets the fill or the text of one of these states
// with a fixed value would undo a theme for that control.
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

/** Rule -> the declarations that read a state token, as `property: token`. */
const STATES = {
  '.star-listbox__option--active': { background: '--star-listbox-option-hover-bg' },
  '.star-listbox__option.star-listbox__option--selected': {
    background: '--star-listbox-option-selected-bg',
    color: '--star-listbox-option-selected-color',
  },
  '.star-tree__item:hover': { background: '--star-tree-item-hover-bg' },
  ".star-tree__item--selected[aria-selected='true']": {
    background: '--star-tree-item-selected-bg',
    color: '--star-tree-item-selected-color',
  },
  '.star-menu__item:hover': { background: '--star-menu-item-hover-bg' },
  '.star-menubar__item:hover': { background: '--star-menubar-item-hover-bg' },
  '.star-menubar__item--active': { color: '--star-menubar-item-selected-color' },
  '.star-panel-menu__item:hover': { background: '--star-panel-menu-item-hover-bg' },
  '.star-panel-menu__item--active': {
    background: '--star-panel-menu-item-selected-bg',
    color: '--star-panel-menu-item-selected-color',
  },
  '.star-table__row:hover': { background: '--star-table-row-hover-bg' },
  '.star-table__row--selected': { background: '--star-table-row-selected-bg' },
  ".star-calendar__day:hover:not([aria-disabled='true'])": {
    background: '--star-calendar-day-hover-bg',
  },
  '.star-calendar__day.star-calendar__day--selected': {
    background: '--star-calendar-day-selected-bg',
    'border-color': '--star-calendar-day-selected-bg',
    color: '--star-calendar-day-selected-color',
  },
  '.star-paginator__btn:hover:not(:disabled)': { background: '--star-paginator-button-hover-bg' },
  '.star-paginator__page--active': {
    background: '--star-paginator-button-selected-bg',
    color: '--star-paginator-button-selected-color',
  },
  '.star-tabs__tab:hover:not(:disabled)': { color: '--star-tabs-tab-hover-color' },
  '.star-tabs__tab.star-tabs__tab--active': { color: '--star-tabs-tab-selected-color' },
};

test('the hover and selected states of the selection controls read their tokens', () => {
  const quote = (selector) => selector.replace(/'/g, '');
  const missing = [];
  for (const [selector, reads] of Object.entries(STATES)) {
    const own = all.filter(
      (rule) => !rule.media && quote(rule.selector) === quote(selector).replace(/\s+/g, ' '),
    );
    if (!own.length) {
      missing.push(`${selector}: no rule`);
      continue;
    }
    for (const [property, token] of Object.entries(reads)) {
      const values = own.map((rule) => rule.declarations.get(property)).filter(Boolean);
      if (!values.length || !values.every((value) => value.startsWith(`var(${token},`))) {
        missing.push(`${selector}: ${property} does not read ${token}`);
      }
    }
  }
  assert.deepEqual(missing, []);
});

/** Pressed (#214): the `:active` rule of each control and the token it reads. */
const PRESSED = {
  '.star-btn': ['scale', '--star-button-active-scale'],
  '.star-segmented .star-segmented__item': ['background', '--star-sb-active-bg'],
  '.star-toggle-btn': ['background', '--star-toggle-button-active-bg'],
  '.star-menu__item': ['background', '--star-menu-item-active-bg'],
  '.star-menubar__item': ['background', '--star-menubar-item-active-bg'],
  '.star-panel-menu__item': ['background', '--star-panel-menu-item-active-bg'],
  '.star-listbox__option': ['background', '--star-listbox-option-active-bg'],
  '.star-tree__item': ['background', '--star-tree-item-active-bg'],
  '.star-paginator__btn': ['background', '--star-paginator-button-active-bg'],
  '.star-calendar__day': ['background', '--star-calendar-day-active-bg'],
  '.star-tabs__tab': ['background', '--star-tabs-tab-active-bg'],
  '.star-chip__body': ['background', '--star-chip-active-bg'],
};

test('each button and selection control has a pressed state that reads its token', () => {
  const missing = [];
  for (const [element, [property, token]] of Object.entries(PRESSED)) {
    const own = all.filter(
      (rule) => !rule.media && rule.selector.startsWith(`${element}:active:not(`),
    );
    if (!own.length) {
      missing.push(`${element}: no :active rule`);
      continue;
    }
    for (const rule of own) {
      // The pressed look is not for a disabled control.
      if (!/disabled/.test(rule.selector)) missing.push(`${rule.selector}: not for disabled`);
      if (
        !/^var\(--[a-z-]+[,)]/.test(rule.declarations.get(property) ?? '') ||
        !(rule.declarations.get(property) ?? '').startsWith(`var(${token}`)
      ) {
        missing.push(`${rule.selector}: ${property} does not read ${token}`);
      }
    }
  }
  assert.deepEqual(missing, []);
});

test('reduced motion keeps the size of a pressed button', () => {
  const reduced = all.filter(
    (rule) =>
      /(prefers-reduced-motion|^)/.test(rule.media) &&
      /:root(\[data-star-motion=reduced\])? \.star-btn:active$/.test(rule.selector),
  );
  assert.equal(reduced.length, 2);
  assert.ok(reduced.every((rule) => rule.declarations.get('scale') === 'none'));
});
