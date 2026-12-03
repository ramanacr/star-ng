// The cascade layer of the library CSS (#210). Every StarNG rule is in the layer `starng`
// (`projects/star-ng/styles/_layer.scss`), so any rule of an application outside a layer wins over
// it, whatever the order of the stylesheets and the specificity of the selectors.
//
// The test checks:
//   - every rule of the compiled CSS (star-ng.css, each partial alone, each generated theme, each
//     route stylesheet of the docs and the shell block of the docs) is inside `@layer starng`;
//   - the unlayered build (`$layer: false`, star-ng.unlayered.css) has the same rules in the same
//     order, only without the layer;
//   - the component styles of the library (`styles`, `styleUrl`, `styleUrls` of the components
//     in `projects/star-ng`) are in the same layer, before and after the emulated encapsulation of
//     Angular, and in the built package when `dist/star-ng` exists.
import { encapsulateStyle } from '@angular/compiler';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import * as sass from 'sass';
import ts from 'typescript';
import { generatedSheets, shellBlockText, shellStylesFile } from './docs-page-styles.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const stylesDir = join(root, 'projects/star-ng/styles');
const libDir = join(root, 'projects/star-ng');
const LAYER = 'starng';

/** Compiles SCSS source with the library styles on the load path. */
function compile(source, { style = 'compressed', url } = {}) {
  return sass.compileString(source, { loadPaths: [stylesDir], style, url }).css;
}

/**
 * The top-level items of a stylesheet: `{ prelude, body }` for a block (`body` without the braces)
 * and `{ prelude, body: null }` for a statement. Comments are left out; strings are skipped.
 */
export function topLevel(css) {
  const items = [];
  let start = 0;
  let depth = 0;
  let open = -1;
  for (let i = 0; i < css.length; i++) {
    const c = css[i];
    if (c === '/' && css[i + 1] === '*') {
      const end = css.indexOf('*/', i + 2);
      if (depth === 0) {
        // A comment between items is not part of the next prelude.
        const before = css.slice(start, i).trim();
        if (before) throw new Error(`comment inside a prelude: ${before}`);
        start = end + 2;
      }
      i = end + 1;
      continue;
    }
    if (c === '"' || c === "'") {
      let j = i + 1;
      while (j < css.length && css[j] !== c) j += css[j] === '\\' ? 2 : 1;
      i = j;
      continue;
    }
    if (c === '{') {
      if (depth === 0) open = i;
      depth++;
    } else if (c === '}') {
      depth--;
      if (depth === 0) {
        items.push({ prelude: css.slice(start, open).trim(), body: css.slice(open + 1, i) });
        start = i + 1;
      }
    } else if (c === ';' && depth === 0) {
      items.push({ prelude: css.slice(start, i).trim(), body: null });
      start = i + 1;
    }
  }
  // The compressed style leaves out the last semicolon.
  const tail = css.slice(start).trim();
  if (tail.startsWith('@')) items.push({ prelude: tail, body: null });
  else if (tail) throw new Error(`unterminated item: ${tail}`);
  return items;
}

/**
 * The top-level items that are not in the layer: every item must be the layer statement
 * `@layer starng;`, a block `@layer starng { ... }` or `@charset`.
 */
export function unlayered(css, layer = LAYER) {
  return topLevel(css)
    .filter(({ prelude, body }) => {
      if (body === null) return !(prelude === `@layer ${layer}` || prelude.startsWith('@charset'));
      return prelude !== `@layer ${layer}`;
    })
    .map(({ prelude }) => prelude.replace(/\s+/g, ' '));
}

/** The CSS without the layer: the statements left out, the blocks replaced by their content. */
export function withoutLayer(css, layer = LAYER) {
  return topLevel(css)
    .filter(({ prelude, body }) => !(body === null && prelude === `@layer ${layer}`))
    .map(({ prelude, body }) =>
      prelude === `@layer ${layer}` ? body : body === null ? `${prelude};` : `${prelude}{${body}}`,
    )
    .join('');
}

/** Every partial of the library (`tokens`, `controls/button`, `themes/glass`...). */
function partialNames() {
  const names = [];
  for (const dir of ['', 'controls', 'themes']) {
    for (const file of readdirSync(join(stylesDir, dir))) {
      const m = /^_([a-z0-9-]+)\.scss$/.exec(file);
      if (m) names.push(dir ? `${dir}/${m[1]}` : m[1]);
    }
  }
  return names;
}

const entries = ['star-ng', ...partialNames()];

/** Fails with the first rules outside the layer (the whole list can have thousands of rules). */
function noneOutside(outside) {
  assert.equal(
    outside.length,
    0,
    `${outside.length} rules outside the layer, for example:\n${outside.slice(0, 20).join('\n')}`,
  );
}

test('the check finds a rule outside the layer and accepts the layer statement and blocks', () => {
  const css =
    '@charset "UTF-8";@layer starng;@layer starng{.a{color:red}@media print{.b{color:red}}}';
  assert.deepEqual(unlayered(css), []);
  assert.deepEqual(unlayered(`${css}.c{color:red}`), ['.c']);
  assert.deepEqual(unlayered(`${css}@media print{.c{color:red}}`), ['@media print']);
  assert.deepEqual(unlayered(`${css}@layer other{.c{color:red}}`), ['@layer other']);
  assert.deepEqual(unlayered(`${css}@keyframes k{to{opacity:0}}`), ['@keyframes k']);
  assert.deepEqual(unlayered('@layer starng.theme{.c{color:red}}'), ['@layer starng.theme']);
  assert.equal(
    withoutLayer('@layer starng;@layer starng{.a{color:red}}.b{x:y}'),
    '.a{color:red}.b{x:y}',
  );
});

test('every rule of star-ng.css, of each partial and of each theme is in the layer starng', () => {
  const outside = [];
  for (const name of entries) {
    for (const style of ['compressed', 'expanded']) {
      const css = compile(`@use '${name}';`, { style });
      for (const prelude of unlayered(css)) outside.push(`${name} (${style}): ${prelude}`);
      if (name !== 'shared' && name !== 'layer') {
        const rules = css.replace(/\/\*[^]*?\*\/\s*/g, '');
        assert.ok(rules.startsWith(`@layer ${LAYER};`), `${name}: no layer statement first`);
      }
    }
  }
  noneOutside(outside);
});

test('star-ng.css declares the layer once, before its first rule', () => {
  const css = compile(`@use 'star-ng';`, { style: 'expanded' });
  assert.equal(css.match(/@layer starng;/g)?.length, 1);
  assert.ok(css.startsWith('@layer starng;\n'));
});

test('the unlayered build has the same rules in the same order, without a layer', () => {
  for (const name of entries) {
    const layered = compile(`@use '${name}';`);
    const plain = compile(`@use 'layer' as config with ($layer: false);\n@use '${name}';`);
    assert.doesNotMatch(plain, /@layer/, `${name}: the unlayered build has a layer`);
    assert.equal(withoutLayer(layered), plain, `${name}: the two builds differ`);
  }
});

test('the layer can take another name', () => {
  const css = compile(`@use 'layer' as config with ($layer: lib);\n@use 'star-ng';`);
  assert.deepEqual(unlayered(css, 'lib'), []);
  assert.equal(
    withoutLayer(css, 'lib'),
    compile(`@use 'layer' as config with ($layer: false);@use 'star-ng';`),
  );
});

test('the route stylesheets and the shell block of the docs keep the library in the layer', () => {
  const sheets = generatedSheets();
  assert.ok(sheets.length > 50, `only ${sheets.length} route stylesheets`);
  const outside = [];
  for (const file of sheets) {
    const css = sass.compile(file, { style: 'compressed' }).css;
    for (const prelude of unlayered(css)) outside.push(`${relative(root, file)}: ${prelude}`);
  }
  // The shell block of styles.scss alone (the rest of styles.scss is the docs layout, outside a
  // layer like the CSS of an application).
  const shell = shellBlockText()
    .split('\n')
    .filter((line) => line.startsWith('@use '))
    .join('\n');
  const css = compile(shell, { url: new URL(`file://${shellStylesFile}`) });
  for (const prelude of unlayered(css)) outside.push(`styles.scss shell block: ${prelude}`);
  noneOutside(outside);
});

/** Every TypeScript file of the library, without the tests. */
function libraryFiles(dir = libDir, found = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name !== 'node_modules') libraryFiles(path, found);
    } else if (entry.name.endsWith('.ts') && !entry.name.endsWith('.spec.ts')) {
      found.push(path);
    }
  }
  return found;
}

/** The styles of each `@Component` of a file: `{ name, css }` (inline or from a style file). */
export function componentStyles(path, text = readFileSync(path, 'utf8')) {
  const source = ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true);
  const found = [];
  const visit = (node) => {
    if (
      ts.isDecorator(node) &&
      ts.isCallExpression(node.expression) &&
      node.expression.expression.getText(source) === 'Component'
    ) {
      const meta = node.expression.arguments[0];
      for (const prop of meta && ts.isObjectLiteralExpression(meta) ? meta.properties : []) {
        if (!ts.isPropertyAssignment(prop)) continue;
        const key = prop.name.getText(source);
        if (!['styles', 'styleUrl', 'styleUrls'].includes(key)) continue;
        const values = ts.isArrayLiteralExpression(prop.initializer)
          ? prop.initializer.elements
          : [prop.initializer];
        for (const value of values) {
          if (!ts.isStringLiteralLike(value)) {
            throw new Error(`${relative(root, path)}: ${key} is not a string literal`);
          }
          if (key === 'styles')
            found.push({ name: `${relative(root, path)} styles`, css: value.text });
          if (key === 'styleUrl' || key === 'styleUrls') {
            const file = join(dirname(path), value.text);
            const css = file.endsWith('.scss')
              ? sass.compile(file, { loadPaths: [stylesDir] }).css
              : readFileSync(file, 'utf8');
            found.push({ name: relative(root, file), css });
          }
        }
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  return found;
}

test('the component styles of the library are in the layer starng', () => {
  const styles = libraryFiles().flatMap((file) => componentStyles(file));
  // The button host rules today; the check covers any component that gets styles later.
  assert.ok(styles.length >= 1, 'no component styles found: the scan is broken');
  const outside = [];
  for (const { name, css } of styles) {
    for (const prelude of unlayered(css)) outside.push(`${name}: ${prelude}`);
    // Angular scopes the selectors inside the layer (emulated encapsulation).
    for (const prelude of unlayered(encapsulateStyle(css, 'c0'))) {
      outside.push(`${name} (encapsulated): ${prelude}`);
    }
  }
  noneOutside(outside);
});

test('the check finds component styles outside the layer', () => {
  const file = join(libDir, 'x/x.ts');
  const text = (styles) =>
    `@Component({ selector: 'star-x', template: '', styles: ${styles} }) export class X {}`;
  const plain = componentStyles(file, text('`:host { display: block; }`'));
  assert.deepEqual(unlayered(plain[0].css), [':host']);
  const list = componentStyles(
    file,
    text("[':host { display: block; }', '@layer starng { a {} }']"),
  );
  assert.deepEqual(
    list.flatMap(({ css }) => unlayered(css)),
    [':host'],
  );
  const layered = componentStyles(file, text('`@layer starng { :host { display: block; } }`'));
  assert.deepEqual(unlayered(encapsulateStyle(layered[0].css, 'c0')), []);
});

test('the built package keeps the component styles in the layer', (t) => {
  const fesm = join(root, 'dist/star-ng/fesm2022');
  if (!existsSync(fesm)) {
    t.skip('dist/star-ng is not built (corepack pnpm build:lib)');
    return;
  }
  const outside = [];
  let count = 0;
  for (const file of readdirSync(fesm).filter((name) => name.endsWith('.mjs'))) {
    const text = readFileSync(join(fesm, file), 'utf8');
    for (const m of text.matchAll(/\bstyles: \[((?:"(?:[^"\\]|\\.)*",?\s*)+)\]/g)) {
      for (const literal of m[1].matchAll(/"((?:[^"\\]|\\.)*)"/g)) {
        count++;
        const css = JSON.parse(`"${literal[1]}"`);
        for (const prelude of unlayered(css)) outside.push(`${file}: ${prelude}`);
      }
    }
  }
  assert.ok(count >= 1, 'no component styles found in the package: the scan is broken');
  noneOutside(outside);
});

test('the package has the layered and the unlayered CSS', (t) => {
  const dist = join(root, 'dist/star-ng/styles');
  if (!existsSync(join(dist, 'star-ng.unlayered.css'))) {
    t.skip('dist/star-ng/styles is not built (corepack pnpm build:lib)');
    return;
  }
  const read = (file) => readFileSync(join(dist, file), 'utf8');
  for (const [layered, plain] of [
    ['star-ng.css', 'star-ng.unlayered.css'],
    ...readdirSync(join(dist, 'themes'))
      .filter((file) => /^[a-z0-9-]+\.css$/.test(file))
      .map((file) => [`themes/${file}`, `themes/${file.replace(/\.css$/, '.unlayered.css')}`]),
  ]) {
    assert.deepEqual(unlayered(read(layered)), [], layered);
    assert.doesNotMatch(read(plain), /@layer/, plain);
  }
  // The same rules: without the layer, the layered CSS is the unlayered CSS (both compressed the
  // same way, so the indentation inside the layer does not count).
  const compress = (css) => sass.compileString(css, { style: 'compressed' }).css;
  assert.equal(
    compress(withoutLayer(read('star-ng.css'))),
    compress(read('star-ng.unlayered.css')),
  );
});
