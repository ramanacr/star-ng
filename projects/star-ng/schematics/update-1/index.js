// `ng update @star-ng/ui` migration from 0.12 to 1.0 ("Migrating to 1.0" in CHANGELOG.md).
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
'use strict';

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
const ROUND_CHART =
  "a doughnut or pie chart is drawn in a square with a legend row per slice from 1.0, about twice as high in a narrow card. To keep the 0.12 size, set the legend to { position: 'top', display: 'label' } and --star-chart-round-size: 8rem (see \"Migrating to 1.0\" in the changelog).";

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

/** 2. `formatFileSize` -> `starFormatFileSize`. */
function migrateFormatFileSize(text) {
  const imports = namedImports(text, '@star-ng/ui/file-upload');
  let result = text;
  let changed = false;
  for (const entry of imports) {
    const old = entry.names.find((name) => name.imported === 'formatFileSize');
    if (!old) continue;
    changed = true;
    const rest = entry.names.filter((name) => name !== old).map((name) => name.text);
    const replacement = rest.length
      ? `import ${entry.typeOnly ? 'type ' : ''}{ ${rest.join(', ')} } from ${entry.quote}@star-ng/ui/file-upload${entry.quote};`
      : '';
    result = result.replace(entry.statement, replacement);
    // Keep a local alias (`formatFileSize as size`) working; otherwise rename the calls.
    if (old.local === 'formatFileSize') {
      result = result.replace(/\bformatFileSize\b/g, 'starFormatFileSize');
      result = addNamedImport(result, 'starFormatFileSize', '@star-ng/ui/core', entry.quote);
    } else {
      result = addNamedImport(
        result,
        `starFormatFileSize as ${old.local}`,
        '@star-ng/ui/core',
        entry.quote,
      );
    }
  }
  return { text: result, changed };
}

function addNamedImport(text, specifier, moduleName, quote) {
  const existing = namedImports(text, moduleName).find((entry) => !entry.typeOnly);
  if (existing) {
    if (existing.names.some((name) => name.text === specifier)) return text;
    const names = [...existing.names.map((name) => name.text), specifier];
    return text.replace(
      existing.statement,
      `import { ${names.join(', ')} } from ${quote}${moduleName}${quote};`,
    );
  }
  const line = `import { ${specifier} } from ${quote}${moduleName}${quote};\n`;
  // After the last import statement, or at the top.
  const lastImport = [...text.matchAll(/^import[\s\S]*?from\s*['"][^'"]+['"]\s*;?[^\S\n]*\n/gm)].at(
    -1,
  );
  if (!lastImport) return line + text;
  const end = lastImport.index + lastImport[0].length;
  return text.slice(0, end) + line + text.slice(end);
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

/** Runs the migration on a tree. Exported for the tests. */
function run(tree, logger) {
  const summary = { ariaLabelledBy: 0, formatFileSize: 0, manual: 0, visual: 0 };
  visitFiles(tree, (path) => {
    if (!/\.(ts|html)$/.test(path) || /\.d\.ts$/.test(path)) return;
    const buffer = tree.read(path);
    if (!buffer) return;
    const original = buffer.toString('utf8');
    if (!original.includes('star-') && !original.includes('@star-ng/ui')) return;
    let text = original;
    const aria = renameAriaLabelledBy(text);
    text = aria.text;
    summary.ariaLabelledBy += aria.count;
    if (path.endsWith('.ts')) {
      const size = migrateFormatFileSize(text);
      text = size.text;
      if (size.changed) summary.formatFileSize++;
      for (const finding of manualFindings(text)) {
        summary.manual++;
        logger.warn(`${path}: ${finding}`);
      }
    }
    for (const finding of roundChartFindings(text)) {
      summary.visual++;
      logger.warn(`${path}: ${finding}`);
    }
    if (text !== original) tree.overwrite(path, text);
  });
  logger.info(
    `@star-ng/ui 1.0: renamed ariaLabelledby in ${summary.ariaLabelledBy} place(s), ` +
      `moved formatFileSize in ${summary.formatFileSize} file(s), ` +
      `${summary.manual} manual change(s) and ${summary.visual} chart(s) to check listed above. ` +
      'See "Migrating to 1.0" in the changelog.',
  );
  return summary;
}

function migrate() {
  return (tree, context) => {
    run(tree, context.logger);
    return tree;
  };
}

module.exports = {
  migrate,
  run,
  renameAriaLabelledBy,
  migrateFormatFileSize,
  manualFindings,
  roundChartFindings,
};
