// Guard of the modifiers that sit on one element (#211).
//
// Two modifier classes of one block that can be on the same element, and set one property to
// different values with the same specificity, win only by source order: a theme or an application
// rule loaded later on one of them (a size, a tone) undoes the other. A modifier that must win has
// a higher specificity (the doubled class, `.star-badge.star-badge--dot`), or the rules exclude
// each other (`.star-calendar__day--today:not(.star-calendar__day--selected)`).
//
// The check compiles the CSS and pairs every two rules whose last compound selector names a block
// (`star-x` or `star-x__y`) with different modifier sets (`star-x--a`), in the same context (the
// selector before the last compound, its pseudo-classes and its pseudo-element) and the same media
// conditions. A pair is reported when the two rules set a property to different values with the
// same specificity, unless:
//   - the modifiers are of one family that never sits on one element (two sizes, two tones, two
//     sides), see EXCLUSIVE;
//   - one rule excludes a modifier of the other (`:not(.star-x--a)`);
//   - one modifier set contains the other, or a rule of both modifiers (`.star-x--a.star-x--b`)
//     sets the property.
// A rule of the bare block inside a context (`.star-tabs--vertical .star-tabs__tab::after`) is
// paired with the modifier rules of the same context too: there the modifier is a state of the
// element, not a variant of the whole control.
//
// The pairs that the library still leaves to the source order are listed in ORDERED with the
// reason; a new pair fails the test, and a listed pair that is gone must be removed from the list.
import assert from 'node:assert/strict';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import * as sass from 'sass';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const { css } = sass.compile(join(root, 'projects/star-ng/styles/star-ng.scss'), {
  style: 'expanded',
});

/** Families of modifiers that never sit on one element together. */
const EXCLUSIVE = [
  /^(xs|sm|md|lg|xl|full)$/,
  /^(primary|secondary|success|info|warn|warning|danger|contrast|help|neutral|tone)$/,
  /^(top|bottom|left|right|start|end|up|down|center)(-(start|end|left|right|center))?$/,
  /^(horizontal|vertical|both)$/,
  /^(n|s|e|w|ne|nw|se|sw)$/,
  /^(col|row)$/,
  /^(circle|square)$/,
  /^(sticky|fixed)$/,
  /^at-/,
  /^(solid|dashed|dotted)$/,
  /^legend-/,
  /^align-/,
  /^drop-/,
  /^bg-/,
  /^(time|timeline|month|day|week)$/,
  /^(fields|values|rows|columns|filters)$/,
  /^(head|summary)$/,
  /^(total|subtotal)$/,
];

/**
 * Pairs that still win by source order, as `block: a | b: properties`, with the reason: the two
 * modifiers never sit on one element, although the family check above cannot tell.
 */
const ORDERED = new Map([
  ['star-draggable: dragging | picked: opacity', 'a pointer drag and a keyboard pick'],
  ['star-scheduler__cell: all-day | day: min-block-size', 'all-day: time grid; day: month grid'],
  ['star-scheduler__cell: all-day | off: background', 'off: a time slot, not the all-day row'],
  ['star-scheduler__cell: all-day | outside: background', 'outside: a day of the month grid'],
  [
    'star-table__cell: frozen.pin-edge | pin-edge.pinned-end: box-shadow',
    'a cell is pinned at one side',
  ],
  ['star-upload__state: done | error: color', 'one state of an upload'],
  [
    'star-carousel__dot: custom | dash: width',
    'an indicator template replaces the dash: a dot is never both',
  ],
  [
    'star-menu-frame: framed | leaving: animation',
    'the leave motion comes after the enter motion; the reduced motion rule (`:root` and one class) must stay stronger than it',
  ],
]);
/** Ties of a bare block rule in a context, with the reason they stay. */
const ORDERED_CONTEXT = new Map([
  // The select button is themed through its tokens (#194), and its focus ring (same specificity,
  // after the selected rule) must stay over the shadow of the selected item.
  ['.star-segmented star-segmented__item: (base) | on: background, color', '#194'],
]);
/** Blocks whose ties are left to another issue. */
const ORDERED_BLOCKS = new Map([
  // The variant and severity classes of the button combine (`ghost` and `danger`); their order is
  // part of the button rework of #195.
  ['star-btn', '#195'],
]);

/** The index after the parenthesis group that starts at `open`. */
function closeOf(text, open) {
  let depth = 0;
  for (let i = open; i < text.length; i++) {
    if (text[i] === '(') depth++;
    if (text[i] === ')' && --depth === 0) return i + 1;
  }
  throw new Error(`unbalanced parentheses in ${text}`);
}

/** Splits at top-level commas. */
function splitList(text) {
  const parts = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < text.length; i++) {
    if (text[i] === '(' || text[i] === '[') depth++;
    if (text[i] === ')' || text[i] === ']') depth--;
    if (text[i] === ',' && depth === 0) {
      parts.push(text.slice(start, i).trim());
      start = i + 1;
    }
  }
  parts.push(text.slice(start).trim());
  return parts.filter(Boolean);
}

/** Specificity `[ids, classes, types]` of one complex selector. */
export function specificity(selector) {
  const out = [0, 0, 0];
  const add = (value) => value.forEach((n, i) => (out[i] += n));
  const max = (list) =>
    list.map(specificity).reduce((a, b) => (compare(a, b) >= 0 ? a : b), [0, 0, 0]);
  for (let i = 0; i < selector.length;) {
    const c = selector[i];
    if (c === '#') {
      out[0]++;
      i = skipName(selector, i + 1);
    } else if (c === '.') {
      out[1]++;
      i = skipName(selector, i + 1);
    } else if (c === '[') {
      out[1]++;
      i = selector.indexOf(']', i) + 1;
    } else if (c === ':' && selector[i + 1] === ':') {
      out[2]++;
      i = skipName(selector, i + 2);
      if (selector[i] === '(') i = closeOf(selector, i);
    } else if (c === ':') {
      const end = skipName(selector, i + 1);
      const name = selector.slice(i + 1, end);
      if (selector[end] === '(') {
        const close = closeOf(selector, end);
        const inner = selector.slice(end + 1, close - 1);
        if (name === 'where') {
          // zero
        } else if (['is', 'not', 'has', 'matches'].includes(name)) {
          add(max(splitList(inner)));
        } else {
          out[1]++;
        }
        i = close;
      } else {
        out[1]++;
        i = end;
      }
    } else if (/[a-zA-Z]/.test(c)) {
      out[2]++;
      i = skipName(selector, i);
    } else {
      i++;
    }
  }
  return out;
}

function skipName(text, i) {
  while (i < text.length && /[\w-]/.test(text[i])) i++;
  return i;
}

function compare(a, b) {
  for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] - b[i];
  return 0;
}

/** The last compound selector and the context before it. */
function lastCompound(selector) {
  let depth = 0;
  let cut = 0;
  for (let i = 0; i < selector.length; i++) {
    const c = selector[i];
    if (c === '(' || c === '[') depth++;
    if (c === ')' || c === ']') depth--;
    if (depth === 0 && /[\s>+~]/.test(c)) cut = i + 1;
  }
  return {
    context: selector.slice(0, cut).replace(/\s+/g, ' ').trim(),
    compound: selector.slice(cut),
  };
}

/** Classes, negated classes and the rest (pseudo-classes, attributes) of a compound selector. */
function parts(compound) {
  const classes = [];
  const negated = [];
  let rest = '';
  for (let i = 0; i < compound.length;) {
    const c = compound[i];
    if (c === '.') {
      const end = skipName(compound, i + 1);
      classes.push(compound.slice(i + 1, end));
      i = end;
    } else if (compound.startsWith(':not(', i)) {
      const close = closeOf(compound, i + 4);
      const inner = compound.slice(i + 5, close - 1);
      for (const m of inner.matchAll(/\.([\w-]+)/g)) negated.push(m[1]);
      rest += compound.slice(i, close);
      i = close;
    } else if (c === ':' || c === '[') {
      let end =
        c === '['
          ? compound.indexOf(']', i) + 1
          : skipName(compound, i + (compound[i + 1] === ':' ? 2 : 1));
      if (compound[end] === '(') end = closeOf(compound, end);
      rest += compound.slice(i, end);
      i = end;
    } else {
      const end = skipName(compound, i);
      rest += compound.slice(i, Math.max(end, i + 1));
      i = Math.max(end, i + 1);
    }
  }
  return { classes, negated, rest };
}

/** Every style rule as `{ selector, media, declarations }`, media rules included. */
function rules(text) {
  const clean = text.replace(/\/\*[\s\S]*?\*\//g, '');
  const found = [];
  const stack = [];
  let start = 0;
  for (let i = 0; i < clean.length; i++) {
    if (clean[i] === '{') {
      const head = clean.slice(start, i).trim();
      const close = clean.indexOf('}', i);
      const nextOpen = clean.indexOf('{', i + 1);
      if (head.startsWith('@')) {
        stack.push(head);
      } else if (close >= 0 && (nextOpen < 0 || close < nextOpen)) {
        const body = clean.slice(i + 1, close);
        const declarations = new Map();
        for (const item of body.split(';')) {
          const colon = item.indexOf(':');
          if (colon < 0) continue;
          const name = item.slice(0, colon).trim();
          if (!name || name.startsWith('--')) continue;
          declarations.set(
            name,
            item
              .slice(colon + 1)
              .trim()
              .replace(/\s+/g, ' '),
          );
        }
        for (const selector of splitList(head)) {
          found.push({
            selector: selector.replace(/\s+/g, ' '),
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

/** `true` when the rule sets the property, itself or through its shorthand (`border-radius`). */
function sets(rule, name) {
  return [...rule.declarations.keys()].some(
    (own) =>
      own === name ||
      name.startsWith(`${own}-`) ||
      (own === 'border-radius' && /^border-.*-radius$/.test(name)),
  );
}

/** The pairs of modifier rules that tie, as `block: a | b: properties`. */
/** The rules of each block, grouped by media, context and pseudo-classes. */
function groupsOf(text) {
  const groups = new Map();
  for (const rule of rules(text)) {
    if (rule.media.startsWith('@keyframes')) continue;
    const { context, compound } = lastCompound(rule.selector);
    const { classes, negated, rest } = parts(compound);
    const blocks = new Set(
      classes.filter((name) => name.startsWith('star-')).map((name) => name.split('--')[0]),
    );
    for (const block of blocks) {
      const mods = classes
        .filter((name) => name.startsWith(`${block}--`))
        .map((name) => name.slice(block.length + 2))
        .sort();
      if (!mods.length && !context) continue;
      const excluded = negated
        .filter((name) => name.startsWith(`${block}--`))
        .map((name) => name.slice(block.length + 2));
      const restKey = rest.replace(/:not\([^)]*\)/g, '');
      const key = [rule.media, context, block, restKey].join('|');
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push({ ...rule, block, mods, excluded, spec: specificity(rule.selector) });
    }
  }
  return groups;
}

export function ties(text) {
  const groups = groupsOf(text);
  const found = new Set();
  const family = (mod) => EXCLUSIVE.findIndex((re) => re.test(mod));
  for (const list of groups.values()) {
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        const [a, b] = [list[i], list[j]];
        const key = (r) => r.mods.join('.');
        if (key(a) === key(b)) continue;
        const subset = (x, y) => x.mods.every((m) => y.mods.includes(m));
        if (subset(a, b) && a.mods.length) continue;
        if (subset(b, a) && b.mods.length) continue;
        // A bare block rule pairs only inside a context (see the header).
        if ((!a.mods.length || !b.mods.length) && !a.selector.includes(' ')) continue;
        if (
          a.excluded.some((m) => b.mods.includes(m)) ||
          b.excluded.some((m) => a.mods.includes(m))
        )
          continue;
        const onlyA = a.mods.filter((m) => !b.mods.includes(m));
        const onlyB = b.mods.filter((m) => !a.mods.includes(m));
        if (onlyA.some((x) => onlyB.some((y) => family(x) >= 0 && family(x) === family(y))))
          continue;
        if (compare(a.spec, b.spec) !== 0) continue;
        // A rule of both modifiers together (`.star-x--a.star-x--b`) settles the property.
        const both = list.filter(
          (r) => r !== a && r !== b && [...a.mods, ...b.mods].every((m) => r.mods.includes(m)),
        );
        const props = [...a.declarations.keys()].filter(
          (name) =>
            b.declarations.has(name) &&
            b.declarations.get(name) !== a.declarations.get(name) &&
            !both.some((r) => sets(r, name)),
        );
        if (!props.length) continue;
        const ctx = a.selector.slice(
          0,
          a.selector.length - lastCompound(a.selector).compound.length,
        );
        const label = (r) => r.mods.join('.') || '(base)';
        found.add(
          `${ctx}${a.block}${a.media ? ` ${a.media}` : ''}: ${[label(a), label(b)].sort().join(' | ')}: ${props.sort().join(', ')}`,
        );
      }
    }
  }
  return [...found].sort();
}

/**
 * The rules where `winner` does not win over `loser` (two modifiers of `block` on one element) by
 * specificity: a rule of `winner` and a rule of `loser` in one context that set one property, and
 * do not exclude each other, must have a higher specificity for `winner`.
 */
export function losses(text, block, winner, loser) {
  const found = [];
  for (const list of groupsOf(text).values()) {
    for (const a of list) {
      if (a.block !== block || !a.mods.includes(winner) || a.excluded.includes(loser)) continue;
      for (const b of list) {
        if (!b.mods.includes(loser) || b.mods.includes(winner) || b.excluded.includes(winner)) {
          continue;
        }
        const shared = [...a.declarations.keys()].some((name) => b.declarations.has(name));
        if (shared && compare(a.spec, b.spec) <= 0) found.push(`${a.selector} <= ${b.selector}`);
      }
    }
  }
  return found;
}

const found = ties(css);

test('the modifiers of #211 win by specificity, not by source order', () => {
  const blocks = [
    'star-badge',
    'star-dialog',
    'star-chip',
    'star-scheduler__event',
    'star-calendar__day',
    'star-tabs__tab',
  ];
  const left = found.filter((line) =>
    blocks.some((block) => new RegExp(`(^|[ .])${block}(?![\\w-])`).test(line.split(':')[0])),
  );
  assert.deepEqual(left, []);
});

test('the modifier that must win has the higher specificity', () => {
  const cases = [
    ['star-badge', 'dot', ['sm', 'lg']],
    ['star-dialog', 'maximized', ['sm', 'lg', 'xl', 'full', 'placed', 'resized', 'sheet']],
    ['star-chip', 'invalid', ['tone', 'neutral', 'secondary', 'primary', 'success', 'danger']],
    ['star-scheduler__event', 'short', ['compact']],
    ['star-calendar__day', 'selected', ['today', 'outside']],
    ['star-calendar__day', 'today', ['outside']],
    ['star-drawer', 'full', ['start', 'end', 'top', 'bottom', 'left', 'right']],
    ['star-listbox__option', 'selected', ['active']],
  ];
  const failed = cases.flatMap(([block, winner, losers]) =>
    losers.flatMap((loser) => losses(css, block, winner, loser)),
  );
  assert.deepEqual(failed, []);
});

test('every other tie of modifiers is listed with its reason', () => {
  const block = (line) => line.split(':')[0].split(' ').pop();
  const unknown = found.filter(
    (line) => !ORDERED.has(line) && !ORDERED_CONTEXT.has(line) && !ORDERED_BLOCKS.has(block(line)),
  );
  assert.deepEqual(unknown, [], `new ties of modifiers:\n${unknown.join('\n')}`);
  const gone = [...ORDERED.keys(), ...ORDERED_CONTEXT.keys()].filter(
    (line) => !found.includes(line),
  );
  assert.deepEqual(gone, [], `listed ties that are gone:\n${gone.join('\n')}`);
});

test('the check finds a tie and skips the resolved forms', () => {
  const sample = `
.star-x--dot { width: 1px; }
.star-x--sm { width: 2px; }
.star-y.star-y--dot { width: 1px; }
.star-y--sm { width: 2px; }
.star-z--today:not(.star-z--selected) { color: red; }
.star-z.star-z--selected { color: blue; }
.star-w--sm { width: 1px; }
.star-w--lg { width: 2px; }
.ctx .star-v::after { scale: 0; }
.ctx .star-v--on::after { scale: 1; }
`;
  assert.deepEqual(ties(sample), ['.ctx star-v: (base) | on: scale', 'star-x: dot | sm: width']);
  assert.deepEqual(specificity('.a.b:not(.c, #d) > e::after'), [1, 2, 2]);
  assert.deepEqual(specificity(':where(.a .b) .c:hover'), [0, 2, 0]);
});
