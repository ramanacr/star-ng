// Guard of `--star-primary-text` in the default tokens (WCAG 1.4.3): text in the primary color on
// the soft fill and the surfaces. `_base.scss` aliases it to `--star-primary`, so the primary of
// each scheme must itself reach 4.5:1 on `--star-primary-soft`, `--star-surface` and
// `--star-surface-muted` unless the token file sets its own `--star-primary-text`.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const tokens = readFileSync(join(root, 'projects/star-ng/styles/_tokens.scss'), 'utf8');

function block(selector) {
  const start = tokens.indexOf(`${selector} {`);
  assert.ok(start >= 0, `rule ${selector} not found`);
  const end = tokens.indexOf('\n  }', start);
  const declarations = new Map();
  for (const [, name, value] of tokens
    .slice(start, end)
    .matchAll(/(--star-[a-z0-9-]+):\s*([^;]+);/g)) {
    declarations.set(name, value.trim());
  }
  return declarations;
}

function luminance(hex) {
  const [r, g, b] = hex
    .replace('#', '')
    .match(/../g)
    .map((pair) => parseInt(pair, 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

for (const [scheme, selector] of [
  ['light', "[data-theme='light']"],
  ['dark', "[data-theme='dark']"],
]) {
  test(`${scheme}: the primary text color has 4.5:1 on the soft fill and the surfaces`, () => {
    const d = block(selector);
    const text = d.get('--star-primary-text') ?? d.get('--star-primary');
    for (const bg of ['--star-primary-soft', '--star-surface', '--star-surface-muted']) {
      const ratio = contrast(text, d.get(bg));
      assert.ok(ratio >= 4.5, `${scheme} ${bg}: ${ratio.toFixed(2)}:1`);
    }
  });
}
