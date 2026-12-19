// Adds Plausible analytics to the published docs: `node tools/analytics.mjs [folder]`
// (default `dist/docs/browser`). Only `build:pages` (the GitHub Pages build, `tools/build-pages.mjs`)
// runs this step. `ng build docs`, `build:docs`, `ng serve`, the unit tests and the e2e and visual
// runs never get the script, and the prerender (server) never runs it, because the step edits the
// finished HTML files and the application code has no analytics.
//
// Plausible (https://plausible.io) counts page views without cookies and without personal data.
// The default script follows `history.pushState`, so each route change of the single-page
// application is one page view. It sends the address of the page without its query string
// (Plausible keeps only the `utm_*` and `ref` parameters). Docs: https://plausible.io/data-policy.
//
// async, not defer: a deferred script runs before the module script of the app and could delay
// the bootstrap. The step adds one external `<script async data-domain src>` to the `<head>` of every HTML file,
// and `https://plausible.io` to `script-src` and `connect-src` of the Content Security Policy
// `<meta>` of that file. There is no inline script, so `csp-hashes.mjs` does not change.
//
// The site name that Plausible shows is ONE value: ANALYTICS_DOMAIN below. The environment
// variable DOCS_ANALYTICS_DOMAIN replaces it (a fork or a custom domain); an empty value turns
// the step off. The site must exist in the Plausible account under that name.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

/** The site as Plausible knows it: the host of the published docs. Change it here. */
export const ANALYTICS_DOMAIN = 'ramanacr.github.io';
export const ANALYTICS_ORIGIN = 'https://plausible.io';
export const ANALYTICS_SCRIPT = `${ANALYTICS_ORIGIN}/js/script.js`;

const META = /(<meta\s+http-equiv="Content-Security-Policy"\s+content=")([^"]*)(")/i;

/** The domain to use: DOCS_ANALYTICS_DOMAIN when set (empty turns analytics off), else the constant. */
export function analyticsDomain(env = process.env) {
  return env.DOCS_ANALYTICS_DOMAIN ?? ANALYTICS_DOMAIN;
}

/** Adds the origin to the named directive of a policy text. Throws when there is no such directive. */
export function addToDirective(policy, directive, source) {
  const directives = policy.split(';');
  const index = directives.findIndex((part) => new RegExp(`^\\s*${directive}\\s`).test(part));
  if (index < 0) throw new Error(`analytics: the policy has no ${directive} directive: ${policy}`);
  const sources = directives[index].trim().split(/\s+/);
  if (!sources.includes(source)) sources.push(source);
  directives[index] = /^\s*/.exec(directives[index])[0] + sources.join(' ');
  return directives.join(';');
}

/** The HTML with the Plausible script and the two CSP sources. Unchanged when it has the script. */
export function addAnalytics(html, domain) {
  if (!/^[a-z0-9.-]+$/i.test(domain)) throw new Error(`analytics: invalid domain "${domain}"`);
  if (html.includes(ANALYTICS_SCRIPT)) return html;
  const meta = META.exec(html);
  if (!meta) throw new Error('analytics: an HTML file has no CSP <meta>');
  const tag = `<script async data-domain="${domain}" src="${ANALYTICS_SCRIPT}"></script>`;
  if (!html.includes('</head>')) throw new Error('analytics: an HTML file has no </head>');
  return html
    .replace(META, (_, start, policy, end) => {
      const withScript = addToDirective(policy, 'script-src', ANALYTICS_ORIGIN);
      return start + addToDirective(withScript, 'connect-src', ANALYTICS_ORIGIN) + end;
    })
    .replace('</head>', `${tag}</head>`);
}

function htmlFiles(folder) {
  return readdirSync(folder, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith('.html'))
    .map((entry) => join(entry.parentPath, entry.name));
}

/** Adds analytics to every HTML file of the folder. Returns the number of changed files. */
export function addAnalyticsToFolder(folder, domain = analyticsDomain()) {
  if (!domain) return 0;
  let changed = 0;
  for (const file of htmlFiles(folder)) {
    const html = readFileSync(file, 'utf8');
    let next;
    try {
      next = addAnalytics(html, domain);
    } catch (error) {
      throw new Error(`${error.message} (in ${file})`);
    }
    if (next !== html) {
      writeFileSync(file, next);
      changed++;
    }
  }
  return changed;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const folder = resolve(process.argv[2] ?? 'dist/docs/browser');
  try {
    const changed = addAnalyticsToFolder(folder);
    console.log(`analytics: added the Plausible script to ${changed} HTML files in ${folder}`);
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }
}
