// The `ng update @star-ng/ui` migration to 1.0 (projects/star-ng/schematics/update-1), run on an
// in-memory tree that has the parts of the Angular devkit Tree the rule uses: getDir, read,
// beginUpdate and commitUpdate (the rule never prints a whole file with overwrite). The migration has no dependency, so the test needs none either.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const {
  run,
  migrate,
  detectFromVersion,
  majorOf,
} = require('../projects/star-ng/schematics/update-1/index.js');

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
    overwrite: () => {
      throw new Error('the migration must edit exact ranges with beginUpdate, not overwrite');
    },
    // Like the devkit UpdateRecorder: every index is a position in the original text.
    beginUpdate: (path) => ({
      path,
      ops: [],
      remove(index, length) {
        this.ops.push({ index, length, text: '', order: 1 });
      },
      insertLeft(index, text) {
        this.ops.push({ index, length: 0, text, order: 0 });
      },
      insertRight(index, text) {
        this.ops.push({ index, length: 0, text, order: 2 });
      },
    }),
    commitUpdate(recorder) {
      const original = data.get(recorder.path).toString('utf8');
      const ops = [...recorder.ops].sort((a, b) => a.index - b.index || a.order - b.order);
      let out = '';
      let at = 0;
      for (const op of ops) {
        out += original.slice(at, op.index) + op.text;
        at = op.index + op.length;
      }
      data.set(recorder.path, Buffer.from(out + original.slice(at)));
    },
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
  const summary = run(tree, log); // from-version unknown: the notice is printed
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
  const commitUpdate = tree.commitUpdate;
  tree.commitUpdate = (...args) => (writes++, commitUpdate(...args));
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

const CHART_HTML = '<star-chart type="doughnut" [series]="s" />';

test('a 0.12 from-version prints the chart notice, an rc from-version prints none (#341)', () => {
  const files = { '/src/c.html': CHART_HTML };
  for (const from of ['0.12.0', '^0.12.3', '0.12.x']) {
    const log = logger();
    const summary = run(memoryTree(files), log, { from });
    assert.equal(summary.visual, 1, from);
    assert.match(log.lines.warn[0], /<star-chart type="doughnut">/);
    assert.match(log.lines.info[0], /1 chart\(s\) to check/);
  }
  for (const from of ['1.0.0-rc.5', '1.0.0-rc.0', '^1.0.0-rc.2', '1.0.0']) {
    const log = logger();
    const summary = run(memoryTree(files), log, { from });
    assert.equal(summary.visual, 0, from);
    assert.deepEqual(log.lines.warn, []);
    assert.doesNotMatch(log.lines.info[0], /chart/);
  }
  const log = logger();
  run(memoryTree(files), log, { from: 'latest' }); // not a version: unknown, so print
  assert.equal(log.lines.warn.length, 1);
});

test('the messages name the changelog heading that exists (#341)', () => {
  const changelog = readFileSync(join(root, 'CHANGELOG.md'), 'utf8');
  const heading = /^## \[1\.0\.0\][\s\S]*?^### (Migrating[^\n]*)$/m.exec(changelog)?.[1];
  assert.equal(heading, 'Migrating from 0.12');
  const log = logger();
  run(memoryTree({ '/src/c.html': CHART_HTML }), log, { from: '0.12.0' });
  assert.match(log.lines.warn[0], new RegExp(`see "${heading}" in the changelog`));
  assert.match(log.lines.info[0], new RegExp(`See "${heading}" in the changelog\\.$`));
  assert.doesNotMatch(log.lines.warn[0] + log.lines.info[0], /Migrating to 1\.0/);
  assert.match(readFileSync(join(root, 'README.md'), 'utf8'), new RegExp(`"${heading}"`));
});

test('finds the version before the update: --from, else the last commit, else unknown', () => {
  const pkg = (spec) => () => JSON.stringify({ dependencies: { '@star-ng/ui': spec } });
  assert.equal(detectFromVersion({ argv: ['ng', 'update', '--from=0.12.0'] }), '0.12.0');
  assert.equal(detectFromVersion({ argv: ['ng', 'update', '--from', '0.12.1'] }), '0.12.1');
  assert.equal(
    detectFromVersion({ argv: ['ng', 'update'], readCommittedPackageJson: pkg('^1.0.0-rc.5') }),
    '^1.0.0-rc.5',
  );
  const dev = () => JSON.stringify({ devDependencies: { '@star-ng/ui': '~0.12.2' } });
  assert.equal(detectFromVersion({ argv: [], readCommittedPackageJson: dev }), '~0.12.2');
  const fails = () => {
    throw new Error('not a git repository');
  };
  assert.equal(detectFromVersion({ argv: [], readCommittedPackageJson: fails }), undefined);
  assert.equal(detectFromVersion({ argv: [], readCommittedPackageJson: () => '{}' }), undefined);
  assert.equal(majorOf('^0.12.3'), 0);
  assert.equal(majorOf('1.0.0-rc.5'), 1);
  assert.equal(majorOf('workspace:*'), undefined);
});

const APP = [
  "import { Component } from '@angular/core';",
  "import { StarChart } from '@star-ng/ui/chart';",
  "import { formatFileSize } from '@star-ng/ui/file-upload';",
  '',
  '@Component({',
  '  selector: "app-root",',
  '  template: `<star-chart',
  '      type="doughnut"   [series]="s"',
  '   />  <star-dialog   ariaLabelledby="t"  ></star-dialog>`,',
  '})',
  'export class App {',
  '  readonly rows = [ 1,2,',
  '        3, {a:1,   b:2} ];',
  '  readonly text = formatFileSize(1024, "en");',
  '  readonly obj = { formatFileSize: 1 }.formatFileSize;',
  '}',
  '',
].join('\n');

test('edits only the exact ranges: the rest of the file is byte-identical (#341)', () => {
  const tree = memoryTree({ '/src/app.ts': APP });
  run(tree, logger(), { from: '0.12.0' });
  const expected = APP.replace("import { formatFileSize } from '@star-ng/ui/file-upload';\n", '')
    .replace(
      "import { StarChart } from '@star-ng/ui/chart';\n",
      "import { StarChart } from '@star-ng/ui/chart';\nimport { starFormatFileSize } from '@star-ng/ui/core';\n",
    )
    .replace('ariaLabelledby="t"', 'ariaLabelledBy="t"')
    .replace('= formatFileSize(1024', '= starFormatFileSize(1024');
  assert.equal(tree.text('/src/app.ts'), expected);
});

test('leaves no blank line where an import was removed, also in CRLF files (#341)', () => {
  const tree = memoryTree({
    '/src/a.ts': [
      "import { formatFileSize } from '@star-ng/ui/file-upload';",
      "import { Component } from '@angular/core';",
      'export const s = formatFileSize(1);',
    ].join('\n'),
    '/src/b.ts': [
      "import { A } from '@a/a';",
      "import { formatFileSize } from '@star-ng/ui/file-upload';",
      "import { B } from '@b/b';",
      'export const s = formatFileSize(1);',
    ].join('\r\n'),
    '/src/c.ts':
      "import { formatFileSize } from '@star-ng/ui/file-upload'; export const s = formatFileSize(1);",
  });
  run(tree, logger(), { from: '0.12.0' });
  assert.equal(
    tree.text('/src/a.ts'),
    [
      "import { Component } from '@angular/core';",
      "import { starFormatFileSize } from '@star-ng/ui/core';",
      'export const s = starFormatFileSize(1);',
    ].join('\n'),
  );
  assert.equal(
    tree.text('/src/b.ts'),
    [
      "import { A } from '@a/a';",
      "import { B } from '@b/b';",
      "import { starFormatFileSize } from '@star-ng/ui/core';",
      'export const s = starFormatFileSize(1);',
    ].join('\r\n'),
  );
  assert.doesNotMatch(tree.text('/src/c.ts'), /file-upload/);
  assert.match(tree.text('/src/c.ts'), /starFormatFileSize\(1\)/);
  for (const path of ['/src/a.ts', '/src/b.ts', '/src/c.ts']) {
    assert.doesNotMatch(tree.text(path), /(\r?\n){2}/);
  }
});
