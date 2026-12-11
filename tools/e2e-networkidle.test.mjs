// Guard: no end-to-end test waits with `waitForLoadState('networkidle')` (#245).
//
// That wait ends only when the browser has reported every request as finished. Playwright's
// Firefox 162 (build 1586) sometimes never reports one, although the page has every response,
// and the test then times out. A test waits for a docs page with `waitForSettledPage()` of
// `e2e/support.ts` instead: hydration, no new request for a moment, then fonts and images.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const e2e = join(dirname(fileURLToPath(import.meta.url)), '..', 'e2e');

test('no e2e test waits for networkidle', () => {
  const found = [];
  for (const name of readdirSync(e2e, { recursive: true })) {
    if (!String(name).endsWith('.ts')) continue;
    const lines = readFileSync(join(e2e, String(name)), 'utf8').split('\n');
    lines.forEach((line, index) => {
      // The comment of `waitForSettledPage` names the wait it replaces.
      if (/['"`]networkidle['"`]/.test(line) && !/^\s*\*/.test(line)) {
        found.push(`e2e/${name}:${index + 1}: ${line.trim()}`);
      }
    });
  }
  assert.deepEqual(found, [], 'use waitForSettledPage() of e2e/support.ts instead');
});
