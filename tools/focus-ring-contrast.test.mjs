// Guard of the default focus rings (WCAG 1.4.11 non-text contrast, 2.4.13 focus appearance).
// `--star-focus-ring` and `--star-focus-ring-primary` in `styles/_tokens.scss` are two opaque
// rings: a gap in the surface color, then the accent or primary color. A translucent ring blends
// into the surface and falls under 3:1, so this test reads the light and dark blocks, checks the
// shape of both rings and checks that the ring color keeps 3:1 against the surfaces it sits on.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const tokens = readFileSync(join(root, 'projects/star-ng/styles/_tokens.scss'), 'utf8');

/** The declarations of the rule whose selector list ends with `selector`. */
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
  const channels = hex
    .replace('#', '')
    .match(/../g)
    .map((pair) => parseInt(pair, 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const schemes = {
  light: block("[data-theme='light']"),
  dark: block("[data-theme='dark']"),
};

const rings = {
  '--star-focus-ring': '--star-accent',
  '--star-focus-ring-primary': '--star-primary',
};

for (const [scheme, declarations] of Object.entries(schemes)) {
  for (const [ring, color] of Object.entries(rings)) {
    test(`${scheme}: ${ring} is an opaque two-tone ring`, () => {
      assert.equal(
        declarations.get(ring),
        `0 0 0 2px var(--star-surface), 0 0 0 4px var(${color})`,
      );
    });

    for (const ground of ['--star-surface', '--star-surface-muted']) {
      test(`${scheme}: ${color} keeps 3:1 against ${ground}`, () => {
        const ratio = contrast(declarations.get(color), declarations.get(ground));
        assert.ok(ratio >= 3, `${color} on ${ground}: ${ratio.toFixed(2)}:1`);
      });
    }
  }
}
