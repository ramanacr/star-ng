// The `ng update @star-ng/ui` migration to 1.0 (projects/star-ng/schematics/update-1), run on an
// in-memory tree that has the parts of the Angular devkit Tree the rule uses: getDir, read and
// overwrite. The migration has no dependency, so the test needs none either.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const { run, migrate } = require('../projects/star-ng/schematics/update-1/index.js');

function memoryTree(files) {
  const data = new Map(Object.entries(files).map(([path, text]) => [path, Buffer.from(text)]));
  const dir = (path) => {
    const prefix = path === '/' ? '/' : `${path}/`;
    const below = [...data.keys()].filter((key) => key.startsWith(prefix));
    const rest = below.map((key) => key.slice(prefix.length));
    return {
      path,
      subfiles: rest.filter((key) => !key.includes('/')),
      subdirs: [
        ...new Set(rest.filter((key) => key.includes('/')).map((key) => key.split('/')[0])),
      ],
      file: (name) => ({ path: `${prefix}${name}` }),
      dir: (name) => dir(`${prefix}${name}`),
    };
  };
  return {
    getDir: dir,
    read: (path) => data.get(path) ?? null,
    overwrite: (path, text) => data.set(path, Buffer.from(text)),
    text: (path) => data.get(path).toString('utf8'),
  };
}

function logger() {
  const lines = { info: [], warn: [] };
  return { info: (m) => lines.info.push(m), warn: (m) => lines.warn.push(m), lines };
}

test('renames ariaLabelledby on the dialog, drawer and popover only', () => {
  const tree = memoryTree({
    '/src/app/a.html': [
      '<star-dialog [(visible)]="open" ariaLabelledby="t1" header="X">',
      '<star-drawer\n  [ariaLabelledby]="titleId"\n  position="end"></star-drawer>',
      '<star-popover ariaLabelledby="p" [label]="a > b ? 1 : 2"></star-popover>',
      '<my-thing ariaLabelledby="keep"></my-thing>',
      '<star-select ariaLabelledBy="already"></star-select>',
    ].join('\n'),
    '/src/app/b.ts':
      '@Component({ template: `<star-dialog ariaLabelledby="t"></star-dialog>` })\nexport class B {}\n',
  });
  const log = logger();
  const summary = run(tree, log);
  const html = tree.text('/src/app/a.html');
  assert.match(html, /<star-dialog \[\(visible\)\]="open" ariaLabelledBy="t1"/);
  assert.match(html, /\[ariaLabelledBy\]="titleId"/);
  assert.match(html, /<star-popover ariaLabelledBy="p"/);
  assert.match(html, /<my-thing ariaLabelledby="keep">/);
  assert.match(tree.text('/src/app/b.ts'), /<star-dialog ariaLabelledBy="t">/);
  assert.equal(summary.ariaLabelledBy, 4);
});

test('moves formatFileSize to starFormatFileSize from core', () => {
  const tree = memoryTree({
    '/src/a.ts': [
      "import { Component } from '@angular/core';",
      "import { StarFileUpload, formatFileSize } from '@star-ng/ui/file-upload';",
      '',
      'export const s = formatFileSize(2048, "en");',
    ].join('\n'),
    '/src/b.ts': [
      "import { formatFileSize as size } from '@star-ng/ui/file-upload';",
      "import { StarClock } from '@star-ng/ui/core';",
      'export const s = size(1);',
    ].join('\n'),
  });
  run(tree, logger());
  const a = tree.text('/src/a.ts');
  assert.match(a, /import \{ StarFileUpload \} from '@star-ng\/ui\/file-upload';/);
  assert.match(a, /import \{ starFormatFileSize \} from '@star-ng\/ui\/core';/);
  assert.match(a, /starFormatFileSize\(2048, "en"\)/);
  assert.doesNotMatch(a, /\bformatFileSize\b/);
  const b = tree.text('/src/b.ts');
  assert.doesNotMatch(b, /file-upload/);
  assert.match(b, /import \{ StarClock, starFormatFileSize as size \} from '@star-ng\/ui\/core';/);
  assert.match(b, /size\(1\)/);
});

test('reports the removed table helpers and the internal core helpers', () => {
  const tree = memoryTree({
    '/src/x.ts': [
      "import { buildXlsx, StarTable } from '@star-ng/ui/table';",
      "import { compareValues } from '@star-ng/ui/core';",
    ].join('\n'),
  });
  const log = logger();
  const summary = run(tree, log);
  assert.equal(summary.manual, 2);
  assert.match(log.lines.warn[0], /\/src\/x\.ts: buildXlsx was removed/);
  assert.match(log.lines.warn[1], /compareValues is internal/);
});

test('lists doughnut and pie charts, and charts with a bound type, without changing them (#260)', () => {
  const html = [
    '<star-chart type="doughnut" title="A" [labels]="l" [series]="s" />',
    '<star-chart\n  type=\'pie\'\n  [series]="s"></star-chart>',
    '<star-chart type="bar" [series]="s" />',
    '<star-chart [type]="kind()" [series]="s" />',
    '<my-chart type="pie"></my-chart>',
  ].join('\n');
  const tree = memoryTree({
    '/src/c.html': html,
    '/src/d.ts':
      '@Component({ template: `<star-chart type="pie" [series]="s" />` })\nexport class D {}\n',
  });
  const log = logger();
  const summary = run(tree, log);
  assert.equal(summary.visual, 4);
  assert.equal(summary.manual, 0);
  assert.match(log.lines.warn[0], /^\/src\/c\.html: <star-chart type="doughnut">: .*legend.*8rem/);
  assert.match(log.lines.warn[1], /<star-chart type="pie">/);
  assert.match(log.lines.warn[2], /<star-chart \[type\]>: if it is a doughnut or pie/);
  assert.match(log.lines.warn[3], /^\/src\/d\.ts: <star-chart type="pie">/);
  assert.match(log.lines.info[0], /4 chart\(s\) to check/);
  // A report only: the files are not changed.
  assert.equal(tree.text('/src/c.html'), html);
});

test('skips node_modules and leaves unrelated files untouched', () => {
  const source = '<star-dialog ariaLabelledby="t"></star-dialog>';
  const tree = memoryTree({ '/node_modules/x/a.html': source, '/src/plain.ts': 'export {};' });
  let writes = 0;
  const overwrite = tree.overwrite;
  tree.overwrite = (...args) => (writes++, overwrite(...args));
  run(tree, logger());
  assert.equal(tree.text('/node_modules/x/a.html'), source);
  assert.equal(writes, 0);
});

test('migration.json points at the rule, and the package declares it for ng update', () => {
  const collection = JSON.parse(
    readFileSync(join(root, 'projects/star-ng/schematics/migration.json'), 'utf8'),
  );
  const entry = collection.schematics['update-1-0-0'];
  assert.equal(entry.factory, './update-1/index#migrate');
  assert.equal(typeof migrate(), 'function');
  const pkg = JSON.parse(readFileSync(join(root, 'projects/star-ng/package.json'), 'utf8'));
  assert.equal(pkg['ng-update']?.migrations, './schematics/migration.json');
});
