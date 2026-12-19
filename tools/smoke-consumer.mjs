// Consumer smoke test: proves that the PACKED package works for a real Angular application.
// It copies the fixture tools/fixtures/consumer to a temp folder OUTSIDE the repository, installs
// the tarball into it (with the Angular versions of this workspace), and runs a production build.
// The fixture imports `@star-ng/ui/button`, `@star-ng/ui/core` and `@star-ng/ui/i18n/de`, uses <star-button>,
// and includes `@star-ng/ui/styles/star-ng.css` and the first-paint script through angular.json.
// A failure means that an entry point, a typing, a peer dependency range or a style export does
// not resolve for a consumer, which no test inside this repository can show.
// The build also prerenders the page (`outputMode: static`), so a control that touches the DOM or
// `window` outside the render hooks fails here as it would in an app with SSR.
// Usage: node tools/smoke-consumer.mjs [path to star-ng-ui-<version>.tgz]
//   Without an argument the script packs dist/star-ng itself (run `pnpm build:lib` first).
//   SMOKE_KEEP=1 keeps the temp folder. SMOKE_DIR=<path> chooses its parent folder.
//   SMOKE_ANGULAR=<spec> installs the Angular packages of that npm version spec instead of the
//   versions of this workspace: a major (`22`), an exact version (`22.0.0`) or a dist-tag
//   (`next`). Each package gets the highest version that matches, and TypeScript the range that
//   that `@angular/compiler-cli` accepts. The compatibility workflow runs it for every supported
//   Angular major and, nightly, for `next`. With a prerelease, peer range warnings about
//   `@angular/*` are printed but do not fail the run (the peer ranges never include prereleases).
import { execFileSync, spawnSync } from 'node:child_process';
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const started = Date.now();
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const fixture = join(root, 'tools/fixtures/consumer');
const npmCommand = process.platform === 'win32' ? 'npm.cmd' : 'npm';

const step = (message) =>
  console.log(`\n[smoke ${((Date.now() - started) / 1000).toFixed(0)}s] ${message}`);
const die = (message) => {
  console.error(`\nsmoke-consumer FAILED: ${message}`);
  process.exit(1);
};

// How to run pnpm: the program that started this script when it is pnpm, else `pnpm` on PATH.
const execPath = process.env['npm_execpath'];
const pnpm = (args, cwd, env = {}) => {
  // pnpm 12 is a native program; an older pnpm is a JavaScript file that node must start.
  const fromScript = Boolean(execPath && /pnpm/i.test(execPath));
  const isScript = fromScript && /\.[cm]?js$/i.test(execPath);
  const [command, prefix] = isScript
    ? [process.execPath, [execPath]]
    : [fromScript ? execPath : 'pnpm', []];
  const result = spawnSync(command, [...prefix, ...args], {
    cwd,
    encoding: 'utf8',
    shell: command === 'pnpm' && process.platform === 'win32',
    env: { ...process.env, NG_CLI_ANALYTICS: 'false', CI: 'true', ...env },
  });
  return { ...result, output: `${result.stdout ?? ''}${result.stderr ?? ''}` };
};

// 1. The tarball.
let tarball = process.argv[2] ? resolve(process.argv[2]) : '';
if (!tarball) {
  const dist = join(root, 'dist/star-ng');
  if (!existsSync(join(dist, 'package.json')))
    die('dist/star-ng does not exist. Run `pnpm build:lib`.');
  const packDir = mkdtempSync(join(tmpdir(), 'star-ng-pack-'));
  step('Packing dist/star-ng');
  const json = execFileSync(
    npmCommand,
    ['pack', '--json', '--ignore-scripts', '--pack-destination', packDir],
    {
      cwd: dist,
      encoding: 'utf8',
      shell: process.platform === 'win32',
    },
  );
  tarball = join(packDir, JSON.parse(json)[0].filename);
}
if (!existsSync(tarball)) die(`tarball not found: ${tarball}`);

// 2. The temp project, outside the repository.
const parent = process.env['SMOKE_DIR'] ? resolve(process.env['SMOKE_DIR']) : tmpdir();
mkdirSync(parent, { recursive: true });
const app = mkdtempSync(join(parent, 'star-ng-consumer-'));
if (resolve(app).startsWith(resolve(root))) die('the temp folder is inside the repository.');
cpSync(fixture, app, {
  recursive: true,
  filter: (file) => !file.endsWith('package.template.json'),
});

// Without SMOKE_ANGULAR: the workspace's own versions (exact), so the install is fast and the test
// is the same on every machine. The versions come from node_modules, not from the ranges in
// package.json. With SMOKE_ANGULAR: the highest version of each Angular package for that spec.
const installed = (name) =>
  JSON.parse(readFileSync(join(root, 'node_modules', name, 'package.json'), 'utf8')).version;
const angularSpec = process.env['SMOKE_ANGULAR']?.trim() || '';
const npmView = (spec, field) => {
  const json = execFileSync(npmCommand, ['view', spec, field, '--json'], {
    encoding: 'utf8',
    shell: process.platform === 'win32',
  }).trim();
  if (!json) die(`npm has no version for ${spec}.`);
  const value = JSON.parse(json);
  return Array.isArray(value) ? value.at(-1) : value;
};
const angularPackages = new Set([
  '@angular/build',
  '@angular/cdk',
  '@angular/cli',
  '@angular/common',
  '@angular/compiler',
  '@angular/compiler-cli',
  '@angular/core',
  '@angular/forms',
  '@angular/platform-browser',
  '@angular/platform-server',
  '@angular/router',
  '@angular/ssr',
]);
const version = (name) => {
  if (!angularSpec) return installed(name);
  if (angularPackages.has(name)) return npmView(`${name}@${angularSpec}`, 'version');
  if (name === 'typescript') {
    const compiler = npmView(`@angular/compiler-cli@${angularSpec}`, 'version');
    const range = npmView(`@angular/compiler-cli@${compiler}`, 'peerDependencies.typescript');
    if (!range) die(`@angular/compiler-cli@${compiler} names no TypeScript range.`);
    return range;
  }
  return installed(name);
};
const dependencies = {};
for (const name of [
  '@angular/cdk',
  '@angular/common',
  '@angular/compiler',
  '@angular/core',
  '@angular/forms',
  '@angular/platform-browser',
  '@angular/platform-server',
  '@angular/router',
  '@angular/ssr',
  '@phosphor-icons/web',
  'rxjs',
  'tslib',
]) {
  dependencies[name] = version(name);
}
const devDependencies = {};
for (const name of ['@angular/build', '@angular/cli', '@angular/compiler-cli', 'typescript']) {
  devDependencies[name] = version(name);
}
const prerelease = [...angularPackages].some((name) =>
  (dependencies[name] ?? devDependencies[name] ?? '').includes('-'),
);
step(
  `Angular ${angularSpec ? `for "${angularSpec}"` : 'of the workspace'}: ` +
    `core ${dependencies['@angular/core']}, cdk ${dependencies['@angular/cdk']}, ` +
    `cli ${devDependencies['@angular/cli']}, typescript ${devDependencies['typescript']}`,
);
writeFileSync(
  join(app, 'package.json'),
  JSON.stringify(
    {
      name: 'star-ng-consumer-smoke',
      version: '0.0.0',
      private: true,
      dependencies: { ...dependencies, '@star-ng/ui': `file:${tarball.replaceAll('\\', '/')}` },
      devDependencies,
    },
    null,
    2,
  ),
);
// Same build-script policy as the workspace: no install scripts are needed for a build.
writeFileSync(
  join(app, 'pnpm-workspace.yaml'),
  "packages:\n  - '.'\nallowBuilds:\n  '@parcel/watcher': false\n  esbuild: false\n  lmdb: false\n  msgpackr-extract: false\n",
);

try {
  // 3. Install. An unmet or invalid peer dependency of @star-ng/ui is a failure.
  step(`Installing @star-ng/ui from ${tarball} into ${app}`);
  const install = pnpm(['install', '--no-frozen-lockfile', '--prefer-offline'], app);
  if (install.status !== 0) die(`pnpm install failed:\n${install.output.slice(-3000)}`);
  // Only the peers of the package matter here: optional native bindings of the build tools
  // (wasm fallbacks and the like) report their own unmet peers, which say nothing about StarNG.
  const peerIssue = install.output
    .split('\n')
    .filter((line) => /peer/i.test(line) && /(unmet|missing|invalid|incompatible)/i.test(line))
    .filter((line) => /@angular\/|@star-ng\/|rxjs|tslib|@phosphor-icons\//.test(line));
  const tolerated = prerelease ? peerIssue.filter((line) => /@angular\//.test(line)) : [];
  if (tolerated.length) {
    console.log(
      `Peer range warnings for an Angular prerelease (not a failure):\n${tolerated.join('\n')}`,
    );
  }
  const blocking = peerIssue.filter((line) => !tolerated.includes(line));
  if (blocking.length) die(`peer dependency problem reported by pnpm:\n${blocking.join('\n')}`);
  const consumerStarNg = join(app, 'node_modules/@star-ng/ui/package.json');
  if (!existsSync(consumerStarNg)) die('@star-ng/ui is not in the temp project node_modules.');

  // 4. Production build with strict templates and full library type checking, and the prerender.
  step('Building and prerendering the consumer application (production)');
  const build = pnpm(['exec', 'ng', 'build', '--configuration', 'production'], app);
  console.log(build.output.split('\n').slice(-25).join('\n'));
  if (build.status !== 0) die('ng build failed.');

  // 5. The output holds what the fixture asked for.
  const out = join(app, 'dist/consumer/browser');
  const files = readdirSync(out);
  const css = files.filter((file) => file.endsWith('.css'));
  const cssText = css.map((file) => readFileSync(join(out, file), 'utf8')).join('\n');
  if (!cssText.includes('.star-btn'))
    die('the built CSS has no .star-btn rule (star-ng.css is not included).');
  if (!cssText.includes('--star-')) die('the built CSS has no --star- token.');
  if (!files.includes('star-theme-first-paint.js'))
    die('star-theme-first-paint.js is not in the build output.');
  const html = readFileSync(join(out, 'index.html'), 'utf8');
  if (!html.includes('star-theme-first-paint.js')) {
    die('index.html does not load the first-paint script.');
  }
  // The prerendered page holds the rendered controls, not only <app-root>.
  for (const [needle, what] of [
    ['Saved 0 times', 'the button text'],
    ['star-select', 'the select'],
    ['Schweiz', 'the selected option of the select'],
    ['star-date-picker', 'the date picker'],
  ]) {
    if (!html.includes(needle)) die(`the prerendered index.html has no ${what} ("${needle}").`);
  }
  const jsText = files
    .filter((file) => file.endsWith('.js') && file !== 'star-theme-first-paint.js')
    .map((file) => readFileSync(join(out, file), 'utf8'))
    .join('\n');
  if (!jsText.includes('Schlie')) die('the German texts (STAR_UI_TEXT_DE) are not in the bundle.');
  if (!jsText.includes('star-button')) die('the star-button component is not in the bundle.');
  console.log(
    'Output: styles, first-paint script, German texts, star-button and the prerendered controls are present.',
  );
} finally {
  if (process.env['SMOKE_KEEP'] === '1') console.log(`\nKept: ${app}`);
  else rmSync(app, { recursive: true, force: true });
}

console.log(`\nsmoke-consumer: passed in ${((Date.now() - started) / 1000).toFixed(0)} s.`);
