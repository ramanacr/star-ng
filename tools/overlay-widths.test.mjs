// Guard of the widths of the overlays.
//
// 1. Every surface of an overlay (popover, tooltip, toast stack, mention panel, command palette,
//    menus, dropdown, calendar, color panel, dialog and drawer) reads its width, minimum width or
//    maximum width (and the sizes listed below) from a token. A length written in the rule itself is allowed only as the
//    `var()` fallback, or as the gap to the window (`100vw - 2rem`), so a theme can always size an
//    overlay. The tokens and their fallbacks are checked by `theming-tokens.test.mjs`.
// 2. Every connected overlay that is as wide as its control (`cdkConnectedOverlayMatchWidth`) also
//    binds a minimum width, so a narrow control can open a panel where long options fit.
// 3. Every control of the select family that opens a panel has the input `panelMinWidth`.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import * as sass from 'sass';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const lib = join(root, 'projects/star-ng');
const { css } = sass.compile(join(lib, 'styles/star-ng.scss'));

/** The selectors of the overlay surfaces, each with the size properties its own rule sets. */
const SURFACES = {
  '.star-popover': ['width', 'max-width', 'max-height'],
  '.star-tooltip': ['max-width'],
  '.star-toast-stack': ['width'],
  '.star-mention__panel': ['min-inline-size', 'max-inline-size'],
  '.star-command-palette': ['width'],
  '.star-menu': ['min-width'],
  '.star-menu-frame--framed': ['min-width'],
  '.star-mega-menu__panel': ['max-width'],
  '.star-dropdown': ['min-width'],
  '.star-calendar': ['width'],
  // The height of a day follows its width (aspect-ratio 1), so it can shrink in a narrow grid.
  '.star-calendar__day': ['width'],
  '.star-color__panel': ['width'],
  '.star-dialog': ['width'],
  '.star-dialog--sm': ['width'],
  '.star-dialog--lg': ['width'],
  '.star-dialog--xl': ['width'],
  '.star-drawer--right': ['width'],
  '.star-drawer--top': ['height'],
};

/** Width properties: each one in the rule of a surface must read a token. */
const WIDTH = /^(?:min-|max-)?(?:width|inline-size)$/;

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

test('every overlay surface reads its size from a token', () => {
  for (const [surface, properties] of Object.entries(SURFACES)) {
    const own = all.filter((rule) => rule.selectors.includes(surface));
    assert.ok(own.length > 0, `no rule styles ${surface}`);
    for (const property of properties) {
      const values = own.flatMap((rule) =>
        rule.declarations.filter(([name]) => name === property).map(([, value]) => value),
      );
      assert.ok(
        values.some((value) => /var\(--star-/.test(value)),
        `${surface} has no ${property} that reads a token`,
      );
    }
    for (const rule of own) {
      for (const [name, value] of rule.declarations) {
        if (!WIDTH.test(name) && !properties.includes(name)) continue;
        // The gap to the window is not a size of the overlay: `100vw - 2rem`, `100dvh - 1rem`.
        const rest = withoutVars(value).replace(/100(?:vw|dvh|vh|%)\s*-\s*[\d.]+(?:rem|px)/g, '');
        assert.doesNotMatch(
          rest,
          /\d(?:rem|px|em)\b/,
          `${surface} sets ${name}: ${value} without a token`,
        );
      }
    }
  }
});

/** Every TypeScript source of the library (not the specs). */
function sources(dir, found = []) {
  for (const name of readdirSync(dir).sort()) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) {
      if (name !== 'node_modules' && name !== 'specs') sources(path, found);
    } else if (name.endsWith('.ts') && !name.endsWith('.spec.ts')) {
      found.push(path);
    }
  }
  return found;
}

test('a connected overlay as wide as its control also has a minimum width', () => {
  let count = 0;
  for (const file of sources(lib)) {
    const text = readFileSync(file, 'utf8');
    // The attributes of each `<ng-template cdkConnectedOverlay ...>` element.
    for (const [element] of text.matchAll(/<ng-template\s+cdkConnectedOverlay\b[^>]*>/g)) {
      if (!/\bcdkConnectedOverlayMatchWidth\b/.test(element)) continue;
      count++;
      assert.match(
        element,
        /\[cdkConnectedOverlayMinWidth\]=/,
        `${relative(root, file)}: an overlay that matches the width of its control binds no minimum width`,
      );
    }
  }
  assert.ok(count >= 4, `only ${count} overlays match the width of their control`);
});

test('every control of the select family that opens a panel has panelMinWidth', () => {
  const data = readFileSync(join(root, 'projects/docs/src/app/generated/docs-data.ts'), 'utf8');
  const start = data.indexOf('{', data.indexOf('export const DOCS_API'));
  let depth = 0;
  let end = start;
  for (; end < data.length; end++) {
    if (data[end] === '{') depth++;
    if (data[end] === '}' && --depth === 0) break;
  }
  const api = JSON.parse(data.slice(start, end + 1));
  const family = [
    'StarSelect',
    'StarMultiSelect',
    'StarCascadeSelect',
    'StarTreeSelect',
    'StarAutoComplete',
    'StarMultiAutoComplete',
    'StarMultiColumnCombobox',
  ];
  for (const name of family) {
    assert.ok(api[name], `${name} is not in the docs data`);
    const input = api[name].inputs.find((member) => member.name === 'panelMinWidth');
    assert.ok(input, `${name} has no panelMinWidth input`);
    assert.match(input.type, /string/, `${name}: panelMinWidth takes a CSS length`);
    assert.match(input.type, /number/, `${name}: panelMinWidth takes a number of pixels`);
  }
});

test('a calendar day is square: its height follows the width token', () => {
  const declarations = all
    .filter((rule) => rule.selectors.includes('.star-calendar__day'))
    .flatMap((rule) => rule.declarations);
  assert.ok(
    declarations.some(([name, value]) => name === 'aspect-ratio' && value === '1'),
    '.star-calendar__day has no aspect-ratio: 1',
  );
});
