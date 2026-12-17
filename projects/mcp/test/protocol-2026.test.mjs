// Tests of the two protocol eras: modern (2026-07-28, `_meta` on every request, no handshake) and
// legacy (`initialize`, 2025-11-25 and earlier). Spec: https://modelcontextprotocol.io/specification/2026-07-28
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { readDataFile } from '../src/catalog.mjs';
import {
  BUNDLED_DATA,
  createHandler,
  eraOf,
  META,
  MODERN_PROTOCOL_VERSIONS,
  PROTOCOL_VERSIONS,
  TOOLS,
} from '../src/server.mjs';

const data = readDataFile(BUNDLED_DATA);
const handle = createHandler({
  getData: () => data,
  cwd: fileURLToPath(new URL('.', import.meta.url)),
});

const MODERN = '2026-07-28';
const meta = (version = MODERN, extra = {}) => ({
  [META.protocolVersion]: version,
  [META.clientCapabilities]: {},
  'io.modelcontextprotocol/clientInfo': { name: 'test', version: '1' },
  ...extra,
});
let nextId = 100;
const modern = (method, params = {}, version = MODERN) =>
  handle({ jsonrpc: '2.0', id: nextId++, method, params: { ...params, _meta: meta(version) } });

test('the era of a message is decided per request', () => {
  const cases = [
    [{ method: 'server/discover' }, 'modern'],
    [{ method: 'server/discover', params: { _meta: meta() } }, 'modern'],
    [{ method: 'tools/list', params: { _meta: meta() } }, 'modern'],
    [{ method: 'tools/call', params: { name: 'search', _meta: meta('1999-01-01') } }, 'modern'],
    [{ method: 'ping', params: { _meta: meta() } }, 'modern'],
    [{ method: 'initialize', params: { protocolVersion: '2025-06-18' } }, 'legacy'],
    [{ method: 'tools/list' }, 'legacy'],
    [{ method: 'tools/list', params: { _meta: { progressToken: 1 } } }, 'legacy'],
    [{ method: 'ping' }, 'legacy'],
  ];
  for (const [message, era] of cases) {
    assert.equal(eraOf({ jsonrpc: '2.0', id: 1, ...message }), era, JSON.stringify(message));
  }
});

test('modern: server/discover advertises versions, capabilities, identity and cache hints', () => {
  const { result } = modern('server/discover');
  assert.equal(result.resultType, 'complete');
  assert.deepEqual(result.supportedVersions, MODERN_PROTOCOL_VERSIONS);
  assert.ok(result.supportedVersions.includes(MODERN));
  assert.ok(result.capabilities.tools);
  assert.match(result.instructions, /StarNG/);
  assert.equal(result._meta[META.serverInfo].name, 'star-ng');
  assert.equal(typeof result._meta[META.serverInfo].version, 'string');
  assert.ok(Number.isInteger(result.ttlMs) && result.ttlMs >= 0);
  assert.ok(['public', 'private'].includes(result.cacheScope));
  assert.equal('protocolVersion' in result, false);
});

test('modern: tools/list and tools/call work with _meta and no initialize', () => {
  const list = modern('tools/list').result;
  assert.equal(list.resultType, 'complete');
  assert.ok(Number.isInteger(list.ttlMs) && list.ttlMs >= 0);
  assert.ok(['public', 'private'].includes(list.cacheScope));
  assert.equal(list._meta[META.serverInfo].name, 'star-ng');
  assert.deepEqual(
    list.tools.map((tool) => tool.name),
    TOOLS.map((tool) => tool.name),
  );
  // Deterministic order across requests (server/tools, "Listing Tools").
  assert.deepEqual(modern('tools/list').result.tools, list.tools);

  const found = modern('tools/call', { name: 'get_component', arguments: { name: 'StarButton' } });
  assert.equal(found.result.resultType, 'complete');
  assert.equal(found.result.isError, false);
  assert.match(found.result.content[0].text, /@star-ng\/ui\/button/);
  assert.equal(found.result._meta[META.serverInfo].name, 'star-ng');
  // tools/call is not a cacheable result.
  assert.equal('ttlMs' in found.result, false);
  assert.equal('cacheScope' in found.result, false);

  const missing = modern('tools/call', { name: 'get_component', arguments: {} });
  assert.equal(missing.result.resultType, 'complete');
  assert.equal(missing.result.isError, true);
  assert.equal(modern('tools/call', { name: 'no_such_tool' }).error.code, -32602);
});

test('modern: an unsupported protocol version is -32022 with the supported list', () => {
  for (const method of ['server/discover', 'tools/list', 'tools/call', 'ping']) {
    const response = modern(method, { name: 'search' }, '1999-01-01');
    assert.equal(response.error.code, -32022, method);
    assert.equal(response.error.message, 'Unsupported protocol version');
    assert.deepEqual(response.error.data, {
      supported: MODERN_PROTOCOL_VERSIONS,
      requested: '1999-01-01',
    });
  }
  // A legacy version is negotiated with `initialize`, not declared per request.
  assert.equal(modern('tools/list', {}, PROTOCOL_VERSIONS[0]).error.code, -32022);
});

test('modern: missing required _meta fields are -32602; discover is answered, never ignored', () => {
  const bare = handle({ jsonrpc: '2.0', id: 1, method: 'server/discover' });
  assert.equal(bare.error.code, -32602);
  const noCapabilities = handle({
    jsonrpc: '2.0',
    id: 2,
    method: 'tools/list',
    params: { _meta: { [META.protocolVersion]: MODERN } },
  });
  assert.equal(noCapabilities.error.code, -32602);
  assert.match(noCapabilities.error.message, /clientCapabilities/);
});

test('modern: ping, initialize and unknown methods are -32601', () => {
  assert.equal(modern('ping').error.code, -32601);
  assert.equal(modern('initialize', { protocolVersion: '2025-11-25' }).error.code, -32601);
  assert.equal(modern('logging/setLevel', { level: 'info' }).error.code, -32601);
  assert.equal(modern('resources/list').error.code, -32601);
  // Notifications get no answer.
  assert.equal(
    handle({ jsonrpc: '2.0', method: 'notifications/cancelled', params: { requestId: 1 } }),
    null,
  );
});

test('legacy: results keep their 2025 shape', () => {
  const init = handle({
    jsonrpc: '2.0',
    id: 1,
    method: 'initialize',
    params: { protocolVersion: '2025-11-25' },
  });
  assert.equal(init.result.protocolVersion, '2025-11-25');
  assert.equal(init.result.serverInfo.name, 'star-ng');
  const list = handle({ jsonrpc: '2.0', id: 2, method: 'tools/list' }).result;
  assert.deepEqual(Object.keys(list), ['tools']);
  assert.deepEqual(handle({ jsonrpc: '2.0', id: 3, method: 'ping' }).result, {});
  assert.equal(handle({ jsonrpc: '2.0', id: 4, method: 'server/list' }).error.code, -32601);
});

test('stdio session: a 2026 client probes with server/discover, then lists and calls tools', async () => {
  const bin = fileURLToPath(new URL('../bin/star-ng-mcp.mjs', import.meta.url));
  const child = spawn(process.execPath, [bin], {
    env: { ...process.env, STAR_NG_MCP_OFFLINE: '1' },
    stdio: ['pipe', 'pipe', 'pipe'],
  });
  const messages = [];
  let buffer = '';
  child.stdout.on('data', (chunk) => {
    buffer += chunk;
    let index;
    while ((index = buffer.indexOf('\n')) >= 0) {
      messages.push(JSON.parse(buffer.slice(0, index)));
      buffer = buffer.slice(index + 1);
    }
  });
  const send = (message) => child.stdin.write(`${JSON.stringify(message)}\n`);
  send({ jsonrpc: '2.0', id: 'd', method: 'server/discover', params: { _meta: meta() } });
  send({ jsonrpc: '2.0', id: 1, method: 'tools/list', params: { _meta: meta() } });
  send({
    jsonrpc: '2.0',
    id: 2,
    method: 'tools/call',
    params: { name: 'search', arguments: { query: 'tooltip' }, _meta: meta() },
  });
  send({ jsonrpc: '2.0', id: 3, method: 'ping', params: { _meta: meta() } });
  child.stdin.end();
  const [code] = await once(child, 'close');
  assert.equal(code, 0);
  assert.equal(messages.length, 4, JSON.stringify(messages));
  assert.equal(messages[0].id, 'd');
  assert.deepEqual(messages[0].result.supportedVersions, MODERN_PROTOCOL_VERSIONS);
  assert.equal(messages[1].result.tools.length, TOOLS.length);
  assert.equal(messages[2].result.resultType, 'complete');
  assert.match(messages[2].result.content[0].text, /StarTooltip/);
  assert.equal(messages[3].error.code, -32601);
});
