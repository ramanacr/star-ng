// The policy of "Supported Angular versions" (README.md) on the peer ranges, and the version
// specs that the compatibility workflow tests.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { angularPeerRange, compatSpecs } from './angular-compat.mjs';

test('each supported major is tested at the floor of its range and at its latest release', () => {
  assert.deepEqual(compatSpecs('^22.0.0'), ['22.0.0', '22']);
  assert.deepEqual(compatSpecs('^22.0.0 || ^23.1.0'), ['22.0.0', '22', '23.1.0', '23']);
});

test('open or partial ranges are refused', () => {
  for (const range of ['>=22.0.0', '^22', '22.x', '~22.1.0', '^22.0.0 || >=23', '*']) {
    assert.throws(() => compatSpecs(range), /caret range/, range);
  }
  assert.throws(() => compatSpecs('^22.0.0 || ^22.1.0'), /twice/);
});

test('every @angular/* peer has the range of @angular/core', () => {
  assert.equal(
    angularPeerRange({ '@angular/core': '^22.0.0', '@angular/cdk': '^22.0.0' }),
    '^22.0.0',
  );
  assert.throws(
    () => angularPeerRange({ '@angular/core': '^22.0.0 || ^23.0.0', '@angular/cdk': '^22.0.0' }),
    /@angular\/cdk/,
  );
});

test('the package peer ranges follow the policy', () => {
  const pkg = JSON.parse(readFileSync('projects/star-ng/package.json', 'utf8'));
  const range = angularPeerRange(pkg.peerDependencies);
  assert.ok(compatSpecs(range).length >= 2);
});
