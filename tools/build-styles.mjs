// Compiles the library SCSS entry to CSS and puts it in the built package:
//   dist/star-ng/styles/star-ng.css      (readable)
//   dist/star-ng/styles/star-ng.min.css  (compressed)
//   dist/star-ng/styles/themes/<name>.css (each generated theme, see tools/gen-themes.mjs)
// Every rule is in the cascade layer `starng` (`projects/star-ng/styles/_layer.scss`). The
// unlayered build (the cascade of StarNG 0.11 and earlier) has the same rules without the layer:
//   dist/star-ng/styles/star-ng.unlayered.css    (readable; an application build minifies it)
//   dist/star-ng/styles/themes/<name>.unlayered.css
// tools/cascade-layer.test.mjs checks that both builds have the same rules.
// It also copies README.md, LICENSE and THIRD_PARTY_NOTICES.md of the repository root into the
// package: ng-packagr cannot read assets from outside the library folder (so the notices are not
// an `assets` entry of ng-package.json), and npm shows the README on the package page.
// Run after `ng build star-ng` (see the `build:lib` script). The SCSS sources are copied
// into the package by ng-packagr (`assets` in projects/star-ng/ng-package.json).
import { copyFileSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as sass from 'sass';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const stylesDir = join(root, 'projects/star-ng/styles');
const out = join(root, 'dist/star-ng/styles');

/**
 * Compiles a module of the library styles (`star-ng`, `themes/glass`). `layered: false` configures
 * the layer module first (`$layer: false`), so no rule is in a layer.
 */
export function compileStyles(module, { style = 'expanded', layered = true } = {}) {
  const config = layered ? '' : "@use 'layer' as config with ($layer: false);\n";
  return sass.compileString(`${config}@use '${module}';\n`, { loadPaths: [stylesDir], style }).css;
}

function build() {
  if (!existsSync(join(root, 'dist/star-ng/package.json'))) {
    console.error('dist/star-ng does not exist. Run `ng build star-ng` first.');
    process.exit(1);
  }

  mkdirSync(out, { recursive: true });
  for (const [file, style, layered] of [
    ['star-ng.css', 'expanded', true],
    ['star-ng.min.css', 'compressed', true],
    ['star-ng.unlayered.css', 'expanded', false],
  ]) {
    const css = compileStyles('star-ng', { style, layered });
    writeFileSync(join(out, file), css);
    console.log(`${file}: ${(css.length / 1024).toFixed(1)} kB`);
  }

  const themesIn = join(root, 'projects/star-ng/styles/themes');
  const themesOut = join(out, 'themes');
  mkdirSync(themesOut, { recursive: true });
  for (const file of readdirSync(themesIn).filter((name) => /^_[a-z0-9-]+\.scss$/.test(name))) {
    const name = file.slice(1, -'.scss'.length);
    for (const [suffix, layered] of [
      ['', true],
      ['.unlayered', false],
    ]) {
      const css = compileStyles(`themes/${name}`, { style: 'expanded', layered });
      writeFileSync(join(themesOut, `${name}${suffix}.css`), css);
      console.log(`themes/${name}${suffix}.css: ${(css.length / 1024).toFixed(1)} kB`);
    }
  }

  for (const file of ['README.md', 'LICENSE', 'THIRD_PARTY_NOTICES.md']) {
    copyFileSync(join(root, file), join(root, 'dist/star-ng', file));
    console.log(`${file}: copied from the repository root`);
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) build();
