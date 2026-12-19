import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import {
  ANALYTICS_DOMAIN,
  ANALYTICS_SCRIPT,
  addAnalytics,
  addAnalyticsToFolder,
  addToDirective,
  analyticsDomain,
} from './analytics.mjs';

const POLICY =
  "default-src 'self'; script-src 'self' 'sha256-x='; connect-src 'self'; object-src 'none'";
const page = `<html><head><meta http-equiv="Content-Security-Policy" content="${POLICY}" /></head><body></body></html>`;

test('addToDirective appends the origin once', () => {
  const once = addToDirective(POLICY, 'connect-src', 'https://plausible.io');
  assert.match(once, /connect-src 'self' https:\/\/plausible\.io;/);
  assert.equal(addToDirective(once, 'connect-src', 'https://plausible.io'), once);
  assert.throws(() => addToDirective("default-src 'self'", 'script-src', 'x'), /no script-src/);
});

test('addAnalytics adds an external deferred script and the two CSP sources', () => {
  const html = addAnalytics(page, 'example.org');
  assert.ok(
    html.includes(
      `<script defer data-domain="example.org" src="${ANALYTICS_SCRIPT}"></script></head>`,
    ),
  );
  assert.match(html, /script-src 'self' 'sha256-x=' https:\/\/plausible\.io;/);
  assert.match(html, /connect-src 'self' https:\/\/plausible\.io;/);
  assert.doesNotMatch(html, /unsafe-inline/);
  assert.equal(addAnalytics(html, 'example.org'), html);
});

test('addAnalytics refuses a bad domain and a page without a policy', () => {
  assert.throws(() => addAnalytics(page, '"><script>'), /invalid domain/);
  assert.throws(() => addAnalytics('<html><head></head></html>', 'a.b'), /no CSP/);
});

test('the domain is one constant that the environment can replace or turn off', () => {
  assert.equal(analyticsDomain({}), ANALYTICS_DOMAIN);
  assert.equal(analyticsDomain({ DOCS_ANALYTICS_DOMAIN: 'docs.example.org' }), 'docs.example.org');
  assert.equal(analyticsDomain({ DOCS_ANALYTICS_DOMAIN: '' }), '');
});

test('addAnalyticsToFolder changes every HTML file, and nothing when the domain is empty', () => {
  const folder = mkdtempSync(join(tmpdir(), 'analytics-'));
  try {
    writeFileSync(join(folder, 'a.html'), page);
    assert.equal(addAnalyticsToFolder(folder, ''), 0);
    assert.equal(readFileSync(join(folder, 'a.html'), 'utf8'), page);
    assert.equal(addAnalyticsToFolder(folder, 'example.org'), 1);
    assert.equal(addAnalyticsToFolder(folder, 'example.org'), 0);
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
});
