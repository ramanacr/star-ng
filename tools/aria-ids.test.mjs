// Guard of the id lists `aria-describedby`, `aria-labelledby` and `aria-controls` (#200).
//
// 1. Only `core/aria-ids.ts` writes these attributes from a script (`setAttribute`,
//    `removeAttribute`, `toggleAttribute`): every other control or directive that adds an id to an
//    element it shares (a tooltip, an overlay badge, a popover anchor) calls `ɵstarAddIdRef`,
//    which merges the id into the list and removes only that id again.
// 2. The tooltip has no `aria-describedby` binding of its own: a binding replaces the whole list
//    (the hint of a field, an id that the application set).
// 3. Only `field/field.ts` reads `describedBy()` of a `star-field`. A control builds its
//    description with `starFieldDescribedBy`, in the one order of every control (the ids of the
//    application, then the field, then the control), and a class that does has the input
//    `ariaDescribedBy`.
// 4. A host binding of `aria-describedby` or `aria-labelledby` is in a file that reads the
//    attribute that the application wrote on the host (`HostAttributeToken`), so the binding
//    keeps it instead of replacing it.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const lib = join(root, 'projects/star-ng');
const ATTRIBUTES = ['aria-describedby', 'aria-labelledby', 'aria-controls'];
/**
 * Files that may write an id list from a script, with the reason. Only elements that the control
 * renders itself and that no other code shares.
 */
const OWN_ELEMENTS = {
  // The expander button of a row of the table: it points `aria-controls` at the child grids.
  'hierarchical-grid/hierarchical-grid.ts': 'the expander button that the grid renders',
};

function sources(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) out.push(...sources(path));
    else if (name.endsWith('.ts') && !name.endsWith('.spec.ts')) out.push(path);
  }
  return out;
}

/** The source without comments, so a doc comment that names a pattern does not count. */
function code(path) {
  return readFileSync(path, 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[^:'"`])\/\/.*$/gm, '$1');
}

const files = sources(lib)
  .filter((path) => !relative(lib, path).startsWith('specs/'))
  .map((path) => ({ path, name: relative(lib, path).split('\\').join('/'), text: code(path) }));

test('only core/aria-ids.ts writes the id lists from a script', () => {
  const writes = new RegExp(
    `\\.(?:setAttribute|removeAttribute|toggleAttribute)\\(\\s*['"\`](?:${ATTRIBUTES.join('|')})['"\`]`,
  );
  const offenders = files
    .filter(({ name, text }) => name !== 'core/aria-ids.ts' && !OWN_ELEMENTS[name])
    .filter(({ text }) => writes.test(text))
    .map(({ name }) => name);
  assert.deepEqual(offenders, [], 'call ɵstarAddIdRef from @star-ng/ui/core instead');
});

test('the tooltip merges its id instead of binding aria-describedby', () => {
  const tooltip = files.find(({ name }) => name === 'tooltip/tooltip.ts');
  assert.ok(tooltip);
  assert.doesNotMatch(tooltip.text, /attr\.aria-describedby/);
  assert.match(tooltip.text, /ɵstarAddIdRef\(\s*ɵstarFocusTarget\(/);
});

test('only the field reads describedBy() of a star-field', () => {
  const read = /[Ff]ield(?:\(\))?\??\.describedBy\(\)/;
  const offenders = files
    .filter(({ name, text }) => name !== 'field/field.ts' && read.test(text))
    .map(({ name }) => name);
  assert.deepEqual(offenders, [], 'build the description with starFieldDescribedBy');
});

test('every class that builds a field description has the input ariaDescribedBy', () => {
  const missing = [];
  for (const { name, text } of files) {
    const classes = text.split(/^export (?:abstract )?class /m).slice(1);
    for (const body of classes) {
      // The field defines the helper; only a call with `this` builds a description.
      if (!/starFieldDescribedBy\(\s*this\./.test(body)) continue;
      if (!/readonly ariaDescribedBy = input</.test(body)) {
        missing.push(`${name} ${body.slice(0, body.search(/[\s<]/))}`);
      }
    }
  }
  assert.deepEqual(missing, []);
  // The controls that link to a field all build their description this way.
  const linked = files.filter(({ text }) => /injectStarFieldLink\(/.test(text));
  const without = linked
    .filter(
      ({ name, text }) => name !== 'field/field.ts' && !text.includes('starFieldDescribedBy('),
    )
    .map(({ name }) => name);
  assert.deepEqual(without, []);
});

test('a host binding of an id list keeps the attribute of the host', () => {
  const offenders = [];
  for (const { name, text } of files) {
    for (const attribute of ['aria-describedby', 'aria-labelledby']) {
      if (!text.includes(`'[attr.${attribute}]':`)) continue;
      if (!text.includes(`HostAttributeToken('${attribute}')`)) {
        offenders.push(`${name} ${attribute}`);
      }
    }
  }
  assert.deepEqual(offenders, []);
});
