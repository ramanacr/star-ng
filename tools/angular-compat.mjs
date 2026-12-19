// Angular compatibility check: builds and prerenders the consumer fixture with the PACKED package
// against every Angular version that the peer ranges promise (see "Supported Angular versions" in
// README.md). For each major in the `@angular/core` peer range it tests the lowest version of the
// range (for example 22.0.0) and the latest release of that major (22). With `--next` it tests
// only Angular's `next` prerelease (the nightly job, which does not block merges).
// It also enforces the policy on the ranges: every `@angular/*` peer has the same range, made only
// of caret ranges of whole majors (`^22.0.0 || ^23.0.0`), with no open range such as `>=22`.
// Usage: node tools/angular-compat.mjs [--next] [path to star-ng-ui-<version>.tgz]
//   Without a tarball the script packs dist/star-ng once (run `pnpm build:lib` first).
import { execFileSync, spawnSync } from 'node:child_process';
import { appendFileSync, existsSync, mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

/**
 * The Angular version specs to test for a peer range. Throws when the range breaks the policy.
 * @param {string} range the `@angular/core` peer range, for example `^22.0.0 || ^23.0.0`
 * @returns {string[]} for example `['22.0.0', '22', '23.0.0', '23']`
 */
export function compatSpecs(range) {
  const parts = range.split('||').map((part) => part.trim());
  const specs = [];
  const majors = new Set();
  for (const part of parts) {
    const match = /^\^(\d+)\.(\d+)\.(\d+)$/.exec(part);
    if (!match) {
      throw new Error(
        `"${part}" in "${range}" is not a caret range of one major (^N.M.P): ` +
          'the peer range lists only the tested majors.',
      );
    }
    const major = match[1];
    if (majors.has(major)) throw new Error(`major ${major} is listed twice in "${range}".`);
    majors.add(major);
    specs.push(`${major}.${match[2]}.${match[3]}`, major);
  }
  return specs;
}

/**
 * The `@angular/core` peer range of the package, after a check that every `@angular/*` peer has
 * the same range.
 * @param {Record<string, string>} peers `peerDependencies` of projects/star-ng/package.json
 */
export function angularPeerRange(peers) {
  const angular = Object.entries(peers).filter(([name]) => name.startsWith('@angular/'));
  const core = peers['@angular/core'];
  if (!core) throw new Error('@angular/core is not a peer dependency.');
  const different = angular.filter(([, range]) => range !== core);
  if (different.length) {
    throw new Error(
      `every @angular/* peer must have the range of @angular/core (${core}): ` +
        different.map(([name, range]) => `${name} ${range}`).join(', '),
    );
  }
  return core;
}

function main() {
  const args = process.argv.slice(2);
  const next = args.includes('--next');
  let tarball = args.find((arg) => !arg.startsWith('--')) ?? '';
  const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';

  const peers = JSON.parse(
    readFileSync(join(root, 'projects/star-ng/package.json'), 'utf8'),
  ).peerDependencies;
  const range = angularPeerRange(peers);
  const specs = next ? ['next'] : compatSpecs(range);
  console.log(`Peer range ${range}; testing Angular ${specs.join(', ')}.`);

  if (tarball) tarball = resolve(tarball);
  else {
    const dist = join(root, 'dist/star-ng');
    if (!existsSync(join(dist, 'package.json'))) {
      console.error('dist/star-ng does not exist. Run `pnpm build:lib`.');
      process.exit(1);
    }
    const packDir = mkdtempSync(join(tmpdir(), 'star-ng-pack-'));
    const json = execFileSync(
      npm,
      ['pack', '--json', '--ignore-scripts', '--pack-destination', packDir],
      { cwd: dist, encoding: 'utf8', shell: process.platform === 'win32' },
    );
    tarball = join(packDir, JSON.parse(json)[0].filename);
  }

  const results = [];
  for (const spec of specs) {
    console.log(`\n=== Angular ${spec}`);
    const started = Date.now();
    const run = spawnSync(process.execPath, [join(root, 'tools/smoke-consumer.mjs'), tarball], {
      stdio: ['ignore', 'pipe', 'pipe'],
      encoding: 'utf8',
      env: { ...process.env, SMOKE_ANGULAR: spec },
    });
    const output = `${run.stdout ?? ''}${run.stderr ?? ''}`;
    process.stdout.write(output);
    const resolved = /Angular for "[^"]+": (core [^,]+)/.exec(output)?.[1] ?? '';
    results.push({
      spec,
      resolved,
      ok: run.status === 0,
      seconds: Math.round((Date.now() - started) / 1000),
    });
  }

  const table = [
    '| Angular spec | Resolved | Result | Time |',
    '| --- | --- | --- | --- |',
    ...results.map(
      (r) =>
        `| \`${r.spec}\` | ${r.resolved} | ${r.ok ? 'passed' : '**failed**'} | ${r.seconds} s |`,
    ),
  ].join('\n');
  console.log(`\n${table}`);
  if (process.env['GITHUB_STEP_SUMMARY']) {
    appendFileSync(
      process.env['GITHUB_STEP_SUMMARY'],
      `## Angular compatibility (peer range \`${range}\`)\n\n${table}\n`,
    );
  }
  if (results.some((r) => !r.ok)) process.exit(1);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
