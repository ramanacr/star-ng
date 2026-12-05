// The public API report of `@star-ng/ui`: `api/star-ng-ui.api.json`.
//
// For every entry point (the root `@star-ng/ui` and each `@star-ng/ui/<name>`) it lists the
// exported names with their kind, and for each component and directive its selector and the
// names, types and required flags of its inputs, models and outputs. Names with the `ɵ` prefix
// are internal and left out.
//
// From 1.0 the report is the contract of the package: `tools/api-report.test.mjs` fails when the
// API changes. Write a new report on purpose with `pnpm api:update`, and note the change in
// CHANGELOG.md. A removed or renamed name, a removed input, a narrowed type or a new required
// input is a breaking change.
import { existsSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import ts from 'typescript';
import { readDocsApi } from './gen-docs-data.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const lib = join(root, 'projects/star-ng');
export const REPORT_FILE = join(root, 'api/star-ng-ui.api.json');

/** `[import path, index file]` of every entry point, root first. */
function entryPoints() {
  const secondary = readdirSync(lib, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .filter((name) => existsSync(join(lib, name, 'ng-package.json')))
    .sort()
    .map((name) => [`@star-ng/ui/${name}`, join(lib, name, 'index.ts')]);
  return [['@star-ng/ui', join(lib, 'src/public-api.ts')], ...secondary];
}

function kindOf(symbol) {
  const flags = symbol.getFlags();
  if (flags & ts.SymbolFlags.Class) return 'class';
  if (flags & ts.SymbolFlags.Interface) return 'interface';
  if (flags & ts.SymbolFlags.TypeAlias) return 'type';
  if (flags & ts.SymbolFlags.Enum) return 'enum';
  if (flags & ts.SymbolFlags.Function) return 'function';
  if (flags & ts.SymbolFlags.Variable) return 'const';
  return 'other';
}

function members(list) {
  return list.map((member) => {
    const out = { name: member.name, type: member.type };
    if (member.required) out.required = true;
    if (member.inheritedFrom) out.inheritedFrom = member.inheritedFrom;
    return out;
  });
}

/** Builds the report object. */
export async function buildReport() {
  const config = ts.parseJsonConfigFileContent(
    ts.readConfigFile(join(root, 'tsconfig.json'), ts.sys.readFile).config,
    ts.sys,
    root,
  );
  const entries = entryPoints();
  const program = ts.createProgram(
    entries.map(([, file]) => file),
    { ...config.options, noEmit: true },
  );
  const checker = program.getTypeChecker();
  // Selectors, inputs, models and outputs, read from the library source (as the docs API tables).
  const api = readDocsApi();
  const report = {};
  for (const [path, file] of entries) {
    const source = program.getSourceFile(file);
    const module = source && checker.getSymbolAtLocation(source);
    const exports = {};
    for (const symbol of module ? checker.getExportsOfModule(module) : []) {
      const name = symbol.getName();
      if (name.startsWith('ɵ')) continue;
      const target =
        symbol.getFlags() & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol;
      exports[name] = kindOf(target);
    }
    const names = Object.keys(exports).sort();
    const entry = { exports: Object.fromEntries(names.map((name) => [name, exports[name]])) };
    // Components and directives: only in their own entry point, not again in the root.
    if (path !== '@star-ng/ui') {
      const controls = {};
      for (const name of names) {
        const data = api[name];
        if (!data || data.entry !== path) continue;
        controls[name] = {
          kind: data.kind,
          selector: data.selector,
          inputs: members(data.inputs),
          models: members(data.models),
          outputs: members(data.outputs),
        };
      }
      if (Object.keys(controls).length) entry.controls = controls;
    }
    report[path] = entry;
  }
  return report;
}

export function serialize(report) {
  return `${JSON.stringify(report, null, 2)}\n`;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { mkdirSync } = await import('node:fs');
  mkdirSync(dirname(REPORT_FILE), { recursive: true });
  writeFileSync(REPORT_FILE, serialize(await buildReport()));
  console.log(`Wrote ${REPORT_FILE.slice(root.length + 1)}`);
}
