// `ng update @star-ng/ui` migration from 0.12 to 1.0 ("Migrating from 0.12" in CHANGELOG.md).
//
// Plain CommonJS with no import: a rule only needs the `tree` and `context` that the Angular CLI
// passes in, so the package needs no dependency on @angular-devkit/schematics.
//
// What it changes:
//   1. `ariaLabelledby` -> `ariaLabelledBy` on <star-dialog>, <star-drawer> and <star-popover>
//      (templates in .html files and inline templates in .ts files). The old name still works in
//      1.x; it is deprecated and removed in 2.0.
//   2. `formatFileSize` from '@star-ng/ui/file-upload' -> `starFormatFileSize` from
//      '@star-ng/ui/core' (same arguments).
// What it reports (no safe automatic fix):
//   3. The removed table print and export helpers.
//   4. `compareValues`, `matchesFilter`, `optionText` and `readOption` from '@star-ng/ui/core'.
//   5. Doughnut and pie charts (<star-chart type="doughnut|pie"> or a bound [type]): from 1.0 they
//      draw in a square with a legend row per slice, about twice as high in a narrow card (#260).
//      Only for an app that comes from 0.x. An app that comes from a 1.0 release candidate gets no
//      chart notice, and when the version before the update is unknown the notice is printed.
//
// Files are edited with an update recorder on the exact text ranges (found with the TypeScript AST),
// so the rest of a file stays byte for byte as it was.
'use strict';

const { execFileSync } = require('node:child_process');

const CHANGELOG_HEADING = 'Migrating from 0.12';

const SKIP_DIRS = new Set(['node_modules', 'dist', '.angular', '.git', 'coverage', 'out-tsc']);
const OPENING_TAG = /<(star-dialog|star-drawer|star-popover)\b(?:[^>"']|"[^"]*"|'[^']*')*>/g;
const REMOVED_TABLE = [
  'buildXlsx',
  'buildPrintDocument',
  'printContext',
  'printColumnAlign',
  'printFitStyle',
  'fitPrintDocument',
  'stylePrintDocument',
  'addPrintStyle',
  'PRINT_STYLE',
  'PRINT_FIT_STEPS',
];
const INTERNAL_CORE = ['compareValues', 'matchesFilter', 'optionText', 'readOption'];
const CHART_TAG = /<star-chart\b(?:[^>"']|"[^"]*"|'[^']*')*>/g;
const ROUND_CHART = `a doughnut or pie chart is drawn in a square with a legend row per slice from 1.0, about twice as high in a narrow card. To keep the 0.12 size, set the legend to { position: 'top', display: 'label' } and --star-chart-round-size: 8rem (see \"${CHANGELOG_HEADING}\" in the changelog).`;

/** Named imports from one module: [{ statement, names: [{ imported, local, text }] }]. */
function namedImports(source, moduleName) {
  const escaped = moduleName.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
  const pattern = new RegExp(
    `import\\s+(type\\s+)?\\{([^}]*)\\}\\s*from\\s*(['"])${escaped}\\3\\s*;?`,
    'g',
  );
  const found = [];
  for (const match of source.matchAll(pattern)) {
    const names = match[2]
      .split(',')
      .map((part) => part.trim())
      .filter(Boolean)
      .map((text) => {
        const [imported, local] = text.replace(/^type\s+/, '').split(/\s+as\s+/);
        return { imported: imported.trim(), local: (local ?? imported).trim(), text };
      });
    found.push({ statement: match[0], typeOnly: Boolean(match[1]), quote: match[3], names });
  }
  return found;
}

/** 1. `ariaLabelledby` inside the opening tags of the dialog, drawer and popover. */
function renameAriaLabelledBy(text) {
  let count = 0;
  const result = text.replace(OPENING_TAG, (tag) =>
    tag.replace(/(\[|\b)ariaLabelledby\b/g, (_, prefix) => {
      count++;
      return `${prefix}ariaLabelledBy`;
    }),
  );
  return { text: result, count };
}

/** The same rename as text edits that replace `ariaLabelledby` only. */
function ariaLabelledByEdits(text) {
  const edits = [];
  for (const tag of text.matchAll(OPENING_TAG)) {
    for (const name of tag[0].matchAll(/\bariaLabelledby\b/g)) {
      const start = tag.index + name.index;
      edits.push({ start, end: start + name[0].length, text: 'ariaLabelledBy' });
    }
  }
  return edits;
}

let tsModule;
/** The TypeScript of the workspace (every Angular app has it); `undefined` when it is not found. */
function loadTypeScript() {
  if (tsModule !== undefined) return tsModule || undefined;
  for (const paths of [undefined, [process.cwd()]]) {
    try {
      tsModule = require(paths ? require.resolve('typescript', { paths }) : 'typescript');
      return tsModule;
    } catch {
      // try the next place
    }
  }
  tsModule = null;
  return undefined;
}

/** End of the line of `end` (after the line break) when only blanks follow `end` on that line. */
function endOfLine(text, end) {
  const match = /^[^\S\r\n]*(\r\n|\n|$)/.exec(text.slice(end));
  return match ? end + match[0].length : end;
}

/**
 * 2. `formatFileSize` -> `starFormatFileSize`, as text edits `{ start, end, text }` on `text`:
 * the import specifier (or the whole import line), the identifiers, and the new import.
 */
function formatFileSizeEdits(text, path = 'file.ts') {
  const ts = loadTypeScript();
  if (!ts) return { edits: [], changed: false, unavailable: true };
  const file = ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true);
  const edits = [];
  const isModule = (node, name) =>
    ts.isImportDeclaration(node) &&
    ts.isStringLiteral(node.moduleSpecifier) &&
    node.moduleSpecifier.text === name;
  const namedOf = (node) =>
    node.importClause?.namedBindings && ts.isNamedImports(node.importClause.namedBindings)
      ? node.importClause.namedBindings
      : undefined;
  const needed = [];
  let quote = "'";
  let renameCalls = false;
  const removedSpecifiers = new Set();
  for (const node of file.statements) {
    if (!isModule(node, '@star-ng/ui/file-upload')) continue;
    const bindings = namedOf(node);
    if (!bindings) continue;
    const old = bindings.elements.find(
      (el) => (el.propertyName ?? el.name).text === 'formatFileSize',
    );
    if (!old) continue;
    quote = node.moduleSpecifier.getText(file)[0];
    removedSpecifiers.add(old);
    if (old.name.text === 'formatFileSize') {
      renameCalls = true;
      if (!needed.includes('starFormatFileSize')) needed.push('starFormatFileSize');
    } else {
      needed.push(`starFormatFileSize as ${old.name.text}`);
    }
    const elements = bindings.elements;
    if (elements.length > 1) {
      const at = elements.indexOf(old);
      if (at < elements.length - 1) {
        edits.push({ start: old.getStart(file), end: elements[at + 1].getStart(file), text: '' });
      } else {
        edits.push({ start: elements[at - 1].end, end: old.end, text: '' });
      }
    } else {
      // The whole import goes, with its line break, so no blank line is left.
      edits.push({ start: node.getStart(file), end: endOfLine(text, node.end), text: '' });
    }
  }
  if (!needed.length) return { edits: [], changed: false };

  if (renameCalls) {
    const visit = (node) => {
      if (
        ts.isIdentifier(node) &&
        node.text === 'formatFileSize' &&
        !removedSpecifiers.has(node.parent)
      ) {
        const parent = node.parent;
        const isName =
          (ts.isPropertyAccessExpression(parent) && parent.name === node) ||
          (ts.isQualifiedName(parent) && parent.right === node) ||
          ((ts.isPropertyAssignment(parent) ||
            ts.isPropertyDeclaration(parent) ||
            ts.isPropertySignature(parent) ||
            ts.isMethodDeclaration(parent) ||
            ts.isMethodSignature(parent) ||
            ts.isGetAccessor(parent) ||
            ts.isSetAccessor(parent) ||
            ts.isEnumMember(parent)) &&
            parent.name === node);
        if (ts.isShorthandPropertyAssignment(parent) && parent.name === node) {
          edits.push({
            start: node.getStart(file),
            end: node.end,
            text: 'formatFileSize: starFormatFileSize',
          });
        } else if (!isName && !ts.isImportSpecifier(parent)) {
          edits.push({ start: node.getStart(file), end: node.end, text: 'starFormatFileSize' });
        }
      }
      ts.forEachChild(node, visit);
    };
    visit(file);
  }

  const core = file.statements.find(
    (node) => isModule(node, '@star-ng/ui/core') && !node.importClause?.isTypeOnly && namedOf(node),
  );
  const missing = needed.filter(
    (spec) => !namedOf(core ?? {})?.elements.some((el) => el.getText(file) === spec),
  );
  if (core && missing.length) {
    const elements = namedOf(core).elements;
    if (elements.length) {
      edits.push({
        start: elements[elements.length - 1].end,
        end: elements[elements.length - 1].end,
        text: `, ${missing.join(', ')}`,
      });
    } else {
      const open = namedOf(core).getStart(file) + 1;
      edits.push({ start: open, end: open, text: ` ${missing.join(', ')} ` });
    }
  } else if (!core && missing.length) {
    const line = `import { ${missing.join(', ')} } from ${quote}@star-ng/ui/core${quote};`;
    const imports = file.statements.filter((node) => ts.isImportDeclaration(node));
    const last = imports.at(-1);
    if (!last) {
      edits.push({ start: 0, end: 0, text: `${line}\n` });
    } else {
      const eol = endOfLine(text, last.end);
      const hasBreak = /[\r\n]$/.test(text.slice(last.end, eol));
      const newline = text.includes('\r\n') ? '\r\n' : '\n';
      edits.push(
        hasBreak
          ? { start: eol, end: eol, text: `${line}${newline}` }
          : { start: eol, end: eol, text: `${newline}${line}` },
      );
    }
  }
  return { edits, changed: true };
}

/** Applies text edits (ranges of the original text) with an update recorder. */
function applyEdits(tree, path, edits) {
  const recorder = tree.beginUpdate(path);
  for (const edit of edits) {
    if (edit.end > edit.start) recorder.remove(edit.start, edit.end - edit.start);
    if (edit.text) recorder.insertLeft(edit.start, edit.text);
  }
  tree.commitUpdate(recorder);
}

/** 3 and 4: names that need a manual change. */
function manualFindings(text) {
  const findings = [];
  for (const entry of namedImports(text, '@star-ng/ui/table')) {
    for (const name of entry.names) {
      if (REMOVED_TABLE.includes(name.imported)) {
        findings.push(
          `${name.imported} was removed from @star-ng/ui/table. Call exportCsv(), exportExcel() or print() on the star-table instance.`,
        );
      }
    }
  }
  for (const entry of namedImports(text, '@star-ng/ui/core')) {
    for (const name of entry.names) {
      if (INTERNAL_CORE.includes(name.imported)) {
        findings.push(
          `${name.imported} is internal from 1.0 (ɵ${name.imported}). Copy the few lines you need into your application.`,
        );
      }
    }
  }
  return findings;
}

/** 5. `<star-chart>` tags that draw a doughnut or a pie, or may (a bound `[type]`). */
function roundChartFindings(text) {
  const findings = [];
  for (const [tag] of text.matchAll(CHART_TAG)) {
    const fixed = /(?:^|\s)type\s*=\s*(["'])(doughnut|pie)\1/.exec(tag);
    if (fixed) findings.push(`<star-chart type="${fixed[2]}">: ${ROUND_CHART}`);
    else if (/\[type\]\s*=/.test(tag))
      findings.push(`<star-chart [type]>: if it is a doughnut or pie, ${ROUND_CHART}`);
  }
  return findings;
}

function visitFiles(tree, visit) {
  const walk = (dir) => {
    for (const name of dir.subfiles) visit(dir.file(name).path);
    for (const name of dir.subdirs) if (!SKIP_DIRS.has(name)) walk(dir.dir(name));
  };
  walk(tree.getDir('/'));
}

/**
 * Major version in a version or a range ("0.12.0", "^0.12.3", "~1.0.0-rc.5"); `undefined` when the
 * text has no version ("latest", "workspace:*", a URL).
 */
function majorOf(spec) {
  const match = /^[\s^~<>=v]*(\d+)(?:\.|$)/.exec(String(spec ?? ''));
  return match ? Number(match[1]) : undefined;
}

/**
 * The version of @star-ng/ui before the update, as text, or `undefined` when it is not known.
 *
 * The Angular CLI gives a migration no `from` version, and it has changed package.json before it
 * runs the migration. So: the `--from` of `ng update --migrate-only`; else the version in the
 * package.json of the last commit (`ng update` wants a clean working tree); else unknown.
 */
function detectFromVersion({ argv = process.argv, readCommittedPackageJson } = {}) {
  for (let i = 0; i < argv.length; i++) {
    const match = /^--from(?:=(.*))?$/.exec(argv[i]);
    if (match) return (match[1] ?? argv[i + 1]) || undefined;
  }
  try {
    const read =
      readCommittedPackageJson ??
      (() =>
        execFileSync('git', ['show', 'HEAD:./package.json'], {
          encoding: 'utf8',
          stdio: ['ignore', 'pipe', 'ignore'],
          timeout: 10000,
        }));
    const pkg = JSON.parse(read());
    for (const key of [
      'dependencies',
      'devDependencies',
      'peerDependencies',
      'optionalDependencies',
    ]) {
      const spec = pkg?.[key]?.['@star-ng/ui'];
      if (spec) return spec;
    }
  } catch {
    // no git, no commit, no package.json there: unknown
  }
  return undefined;
}

/** Runs the migration on a tree. Exported for the tests. `options.from` is the version before. */
function run(tree, logger, options = {}) {
  const summary = { ariaLabelledBy: 0, formatFileSize: 0, manual: 0, visual: 0 };
  // The chart notice is for 0.x apps (below 1.0.0-0) only; when the version is unknown, print it.
  const fromMajor = majorOf(options.from);
  const checkCharts = fromMajor === undefined || fromMajor < 1;
  let noTypeScript = false;
  visitFiles(tree, (path) => {
    if (!/\.(ts|html)$/.test(path) || /\.d\.ts$/.test(path)) return;
    const buffer = tree.read(path);
    if (!buffer) return;
    const original = buffer.toString('utf8');
    if (!original.includes('star-') && !original.includes('@star-ng/ui')) return;
    const edits = ariaLabelledByEdits(original);
    summary.ariaLabelledBy += edits.length;
    if (path.endsWith('.ts')) {
      const size = formatFileSizeEdits(original, path);
      if (size.unavailable && /\bformatFileSize\b/.test(original)) noTypeScript = true;
      edits.push(...size.edits);
      if (size.changed) summary.formatFileSize++;
      for (const finding of manualFindings(original)) {
        summary.manual++;
        logger.warn(`${path}: ${finding}`);
      }
    }
    if (checkCharts) {
      for (const finding of roundChartFindings(original)) {
        summary.visual++;
        logger.warn(`${path}: ${finding}`);
      }
    }
    if (edits.length) applyEdits(tree, path, edits);
  });
  if (noTypeScript) {
    logger.warn(
      'TypeScript was not found, so formatFileSize was not moved. Replace formatFileSize from ' +
        "'@star-ng/ui/file-upload' with starFormatFileSize from '@star-ng/ui/core'.",
    );
  }
  logger.info(
    `@star-ng/ui 1.0: renamed ariaLabelledby in ${summary.ariaLabelledBy} place(s), ` +
      `moved formatFileSize in ${summary.formatFileSize} file(s), ` +
      `${summary.manual} manual change(s)` +
      (checkCharts ? ` and ${summary.visual} chart(s) to check` : '') +
      ` listed above. See "${CHANGELOG_HEADING}" in the changelog.`,
  );
  return summary;
}

function migrate() {
  return (tree, context) => {
    run(tree, context.logger, { from: detectFromVersion() });
    return tree;
  };
}

module.exports = {
  migrate,
  run,
  detectFromVersion,
  majorOf,
  renameAriaLabelledBy,
  ariaLabelledByEdits,
  formatFileSizeEdits,
  manualFindings,
  roundChartFindings,
};
