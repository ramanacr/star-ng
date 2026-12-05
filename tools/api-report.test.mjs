// The public API of `@star-ng/ui` must match the committed report `api/star-ng-ui.api.json`
// (see tools/api-report.mjs). A change of the API needs a deliberate update of the report,
// `pnpm api:update`, and a CHANGELOG entry; a breaking change also needs a major version.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { REPORT_FILE, buildReport, serialize } from './api-report.mjs';

/** Human-readable differences: removed and added names, and changed controls. */
function differences(expected, actual) {
  const lines = [];
  for (const path of new Set([...Object.keys(expected), ...Object.keys(actual)])) {
    const before = expected[path];
    const after = actual[path];
    if (!before) {
      lines.push(`+ entry point ${path}`);
      continue;
    }
    if (!after) {
      lines.push(`- entry point ${path} (breaking)`);
      continue;
    }
    for (const name of Object.keys(before.exports)) {
      if (!(name in after.exports)) lines.push(`- ${path}: ${name} (breaking)`);
      else if (after.exports[name] !== before.exports[name])
        lines.push(`~ ${path}: ${name} ${before.exports[name]} -> ${after.exports[name]}`);
    }
    for (const name of Object.keys(after.exports)) {
      if (!(name in before.exports)) lines.push(`+ ${path}: ${name}`);
    }
    const controls = new Set([
      ...Object.keys(before.controls ?? {}),
      ...Object.keys(after.controls ?? {}),
    ]);
    for (const name of controls) {
      const a = JSON.stringify(before.controls?.[name]);
      const b = JSON.stringify(after.controls?.[name]);
      if (a !== b) lines.push(`~ ${path}: ${name} (selector, inputs, models or outputs)`);
    }
  }
  return lines;
}

test('the public API matches api/star-ng-ui.api.json', async () => {
  const actual = await buildReport();
  const expected = JSON.parse(readFileSync(REPORT_FILE, 'utf8'));
  const diff = differences(expected, actual);
  assert.ok(
    diff.length === 0 && serialize(actual) === readFileSync(REPORT_FILE, 'utf8'),
    'The public API changed:\n' +
      diff.join('\n') +
      '\n\nIf the change is meant, run `corepack pnpm api:update`, commit api/star-ng-ui.api.json ' +
      'and describe the change in CHANGELOG.md. Removing or renaming an export, input, model or ' +
      'output, narrowing a type or adding a required input is breaking: it needs a major version ' +
      '(see "Versioning and stability" in README.md). An internal name takes the ɵ prefix.',
  );
});
