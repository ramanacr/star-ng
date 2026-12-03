// Guard of the scroll areas of the controls (#207).
//
// 1. A rule that sets one scroll axis (`overflow-x` or `overflow-y`: `auto`, `scroll` or
//    `hidden`) also sets the other one. CSS computes a `visible` axis next to a non-visible one to
//    `auto`, so `overflow-x: auto` alone lets the area scroll down too: anything that leaves the
//    bottom of an item by a pixel (the line under a tab, a KeyTip, a focus ring) then draws a
//    vertical scroll bar. Each rule decides: `hidden` for a row that scrolls sideways (nothing
//    scrolls across it) and for a list of items of a fixed size, `auto` where text or content of
//    the application can be wider than the area, so that it stays reachable. Another rule of the
//    same selector may set the other axis (a vertical variant of a track sets both).
// 2. No rule moves a box out of its parent with a negative inset (`top: -3px`,
//    `inset-inline-end: -0.5rem`). In a scroll area such a decoration makes the area scroll by a
//    few pixels (a resize handle at the last column), and in an area with `overflow: hidden` a
//    focus inside it scrolls the area (and the whole control) out of place. DECORATIONS lists the
//    rules that do it on purpose, with the reason, and the test checks the rules that keep each
//    one in place: the ancestor that clips it and the rules that put it inside at an edge.
// 3. The `:where()` list in `styles/_base.scss` makes each scroll area of the controls a
//    containing block (see `e2e/sr-only-containment.spec.ts`). The list is written by hand, so the
//    test computes it from the CSS: every class that a rule makes a scroll area (`auto` or
//    `scroll`) is in the list or sets its own `position`, and every class in the list is a scroll
//    area. Checking a written list keeps `_base.scss` readable and needs no build step.
//
// `e2e/scroll-regions.spec.ts` checks the result in the browser: no scroll area of a docs page
// overflows by a few pixels.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import * as sass from 'sass';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const styles = join(root, 'projects/star-ng/styles');
const { css } = sass.compile(join(styles, 'star-ng.scss'), { style: 'expanded' });

/**
 * Rules that move a decoration out of its parent on purpose, with the reason it is safe. `clip`
 * names an ancestor that must clip it (`overflow: clip`: it cuts the decoration but is no scroll
 * area, so neither a scroll bar nor a focus can move it). `edge` names the rules that put the
 * decoration inside where it would leave the ancestor (a property set to 0).
 */
const DECORATIONS = new Map([
  [
    '.star-editor__image-handle',
    {
      reason: 'straddles the corner of the image frame, which the editor clips',
      clip: '.star-editor',
    },
  ],
  [
    '.star-spreadsheet__resizer--col',
    {
      reason: 'straddles the line between two column headers',
      clip: '.star-spreadsheet__grid',
      edge: { '.star-spreadsheet__resizer--col.star-spreadsheet__resizer--last': 'right' },
    },
  ],
  [
    '.star-spreadsheet__resizer--row',
    {
      reason: 'straddles the line between two row headers',
      clip: '.star-spreadsheet__grid',
      edge: { '.star-spreadsheet__resizer--row.star-spreadsheet__resizer--last': 'bottom' },
    },
  ],
  [
    '.star-spreadsheet__fill',
    {
      reason: 'sits on the end corner of the selection',
      clip: '.star-spreadsheet__grid',
      edge: {
        '.star-spreadsheet__selection--last-column .star-spreadsheet__fill': 'right',
        '.star-spreadsheet__selection--last-row .star-spreadsheet__fill': 'bottom',
      },
    },
  ],
  [
    '.star-speed-dial--circular .star-speed-dial__list li',
    {
      reason:
        'centres each action on its point of the circle (half its size up and back): the list ' +
        'is a point at the centre of the main button, in no scroll area of the control',
    },
  ],
  [
    '.star-ribbon--peek .star-ribbon__panel',
    {
      reason:
        'the peek panel drops over the page and covers the 1px side borders of the ribbon, ' +
        'which is not a scroll area',
    },
  ],
  [
    '.star-ribbon__keytip',
    {
      reason:
        'a KeyTip sits over the lower edge of its command in the panel, which does not scroll; ' +
        'in the tab bar (a scroll area) the edge rule puts it at 0',
      edge: { '.star-ribbon__header .star-ribbon__keytip': 'inset-block-end' },
    },
  ],
]);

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

/** Every style rule as `{ selectors, context, declarations }`, rules in at-rules included. */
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
        // The cascade layer of the library (`@layer starng`) is not a condition: left out.
        const context = stack.filter((at) => !at.startsWith('@layer')).join(' ');
        found.push({ selectors: splitTop(head), context, declarations });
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
  return found.filter((rule) => !/@keyframes/.test(rule.context));
}

/** The value of each scroll axis that a rule sets: `{ x, y }` (a missing axis is not set). */
function axes(declarations) {
  const out = {};
  const both = declarations.get('overflow');
  if (both) {
    const [x, y = x] = both.split(/\s+/);
    out.x = x;
    out.y = y;
  }
  for (const [name, axis] of [
    ['overflow-x', 'x'],
    ['overflow-inline', 'x'],
    ['overflow-y', 'y'],
    ['overflow-block', 'y'],
  ]) {
    if (declarations.has(name)) out[axis] = declarations.get(name);
  }
  return out;
}

/** Rules that set one scroll axis and leave the other one to `visible` (computed to `auto`). */
export function oneAxis(text) {
  const all = rules(text);
  const found = [];
  for (const rule of all) {
    const own = axes(rule.declarations);
    const set = Object.keys(own);
    if (set.length !== 1 || !/^(auto|scroll|hidden)$/.test(own[set[0]])) continue;
    const other = set[0] === 'x' ? 'y' : 'x';
    for (const selector of rule.selectors) {
      const covered = all.some(
        (item) => item.selectors.includes(selector) && axes(item.declarations)[other],
      );
      if (!covered) found.push(`${selector}: overflow-${set[0]}: ${own[set[0]]} alone`);
    }
  }
  return found;
}

const INSETS =
  /^(top|right|bottom|left|inset|inset-(inline|block)|inset-(inline|block)-(start|end))$/;
/** A negative length or factor: `-3px`, `-0.5rem`, `calc(x / -2)`, `calc(-1 * x)`. */
const NEGATIVE = /(?:^|[\s(,*/])-(?:\d|\.\d)/;

/** Rules that move a box out of its parent with a negative inset: `selector: property: value`. */
export function negativeInsets(text) {
  const found = [];
  for (const rule of rules(text)) {
    for (const [name, value] of rule.declarations) {
      if (!INSETS.test(name) || !NEGATIVE.test(value)) continue;
      for (const selector of rule.selectors) found.push({ selector, name, value });
    }
  }
  return found;
}

/** The class of the element that a selector styles: `.star-a .star-b__c:hover` gives `.star-b__c`. */
function subject(selector) {
  const last = selector.split(/\s*[\s>+~]\s*/).pop() ?? '';
  return last.match(/\.star-[\w-]+/)?.[0] ?? null;
}

/** The classes of the controls that a rule makes a scroll area (`auto` or `scroll`). */
export function scrollAreas(text) {
  const found = new Set();
  for (const rule of rules(text)) {
    const own = axes(rule.declarations);
    if (!Object.values(own).some((value) => /^(auto|scroll)$/.test(value))) continue;
    for (const selector of rule.selectors) {
      const name = subject(selector);
      if (name) found.add(name);
    }
  }
  return found;
}

/** The classes of the `:where()` list in `_base.scss` that the rule makes containing blocks. */
function baseList(text) {
  const rule = rules(text).find(
    (item) =>
      item.selectors.length === 1 &&
      item.selectors[0].startsWith(':where(') &&
      item.declarations.get('position') === 'relative',
  );
  assert.ok(rule, 'the :where() list of the scroll areas is in the CSS');
  return new Set(splitTop(rule.selectors[0].slice(':where('.length, -1)));
}

test('every rule that sets one scroll axis sets the other one too', () => {
  assert.deepEqual(oneAxis(css), []);
});

test('no decoration leaves its box with a negative inset, unless it is listed with a reason', () => {
  const found = negativeInsets(css);
  assert.deepEqual(
    found
      .filter((item) => !DECORATIONS.has(item.selector))
      .map((item) => `${item.selector}: ${item.name}: ${item.value}`),
    [],
  );
  const all = rules(css);
  const problems = [];
  for (const [selector, { clip, edge = {} }] of DECORATIONS) {
    // Every listed rule still has its negative inset; a fixed one leaves the list.
    if (!found.some((item) => item.selector === selector)) {
      problems.push(`${selector} has no negative inset any more: remove it from DECORATIONS`);
    }
    if (
      clip &&
      !all.some((rule) => {
        const own = axes(rule.declarations);
        return rule.selectors.includes(clip) && own.x === 'clip' && own.y === 'clip';
      })
    ) {
      problems.push(`${selector}: ${clip} does not clip (overflow: clip)`);
    }
    for (const [inside, property] of Object.entries(edge)) {
      if (
        !all.some(
          (rule) => rule.selectors.includes(inside) && rule.declarations.get(property) === '0',
        )
      ) {
        problems.push(`${selector}: ${inside} does not set ${property}: 0`);
      }
    }
  }
  assert.deepEqual(problems, []);
});

test('the containing-block list of _base.scss matches the scroll areas of the CSS', () => {
  const list = baseList(css);
  const all = rules(css);
  const positioned = (name) =>
    all.some(
      (rule) =>
        rule.selectors.includes(name) &&
        /^(relative|absolute|fixed|sticky)$/.test(rule.declarations.get('position') ?? ''),
    );
  const areas = scrollAreas(css);
  const missing = [...areas].filter((name) => !list.has(name) && !positioned(name)).sort();
  const stale = [...list].filter((name) => !areas.has(name)).sort();
  assert.deepEqual({ missing, stale }, { missing: [], stale: [] });
  // The list in the source is sorted, so a new entry has one place.
  const source = readFileSync(join(styles, '_base.scss'), 'utf8');
  const written = [
    ...source.match(/:where\(([^)]*)\)\s*\{\s*position: relative;/)[1].matchAll(/\.star-[\w-]+/g),
  ].map((match) => match[0]);
  assert.deepEqual(written, [...written].sort());
});

test('the checks find one-axis rules, negative insets and scroll areas', () => {
  const sample = `
.a { overflow-x: auto; }
.b { overflow-y: auto; overflow-x: hidden; }
.c { overflow: auto hidden; }
.d { overflow-x: auto; }
.e .d { overflow-y: hidden; }
.v .f { overflow-y: auto; }
.f { overflow-x: hidden; }
.g { overflow-x: clip; }
@media (min-width: 1px) { .h { overflow-block: scroll; } }
.i { top: -3px; left: calc(var(--x) / -2); }
.j { inset-inline-end: calc(100% - var(--x)); bottom: 0; }
.k::after { inset-block-end: -0.25rem; }
.star-l .star-m__n:hover { overflow: auto; }
`;
  assert.deepEqual(oneAxis(sample), [
    '.a: overflow-x: auto alone',
    '.d: overflow-x: auto alone',
    '.e .d: overflow-y: hidden alone',
    '.v .f: overflow-y: auto alone',
    '.f: overflow-x: hidden alone',
    '.h: overflow-y: scroll alone',
  ]);
  assert.deepEqual(
    negativeInsets(sample).map((item) => `${item.selector} ${item.name}`),
    ['.i top', '.i left', '.k::after inset-block-end'],
  );
  assert.deepEqual([...scrollAreas(sample)], ['.star-m__n']);
});
