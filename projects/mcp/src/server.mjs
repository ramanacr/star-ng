// The MCP server of StarNG over stdio: JSON-RPC 2.0 messages, one per line
// (https://modelcontextprotocol.io/specification, transport "stdio"). It has no dependencies.
//
// It is a dual-era server (spec 2026-07-28, basic/versioning, "Backward Compatibility with
// Initialization-Based Versions"). Each request is served by the era it opens with:
// - modern (2026-07-28): the request carries `_meta["io.modelcontextprotocol/protocolVersion"]`,
//   or it is `server/discover`. No handshake; each request is checked and served on its own.
// - legacy (2025-11-25 and earlier): `initialize`, then requests without that `_meta` key. This
//   path is unchanged.
//
// Data: the server starts with the snapshot in `data/mcp/components.json` (bundled in the npm
// package). Then it fetches the current data from the docs site once, in the background, and uses it
// when it is valid. Set STAR_NG_MCP_OFFLINE=1 to never fetch, or STAR_NG_MCP_DATA_URL to fetch from
// another address (for example a fork or a local preview).
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import {
  getComponent,
  getExamples,
  getSetup,
  listComponents,
  readDataFile,
  search,
  validateData,
  validateUsage,
} from './catalog.mjs';

const packageJson = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));

export const DEFAULT_DATA_URL = 'https://ramanacr.github.io/star-ng/mcp/components.json';
export const BUNDLED_DATA = new URL('../data/mcp/components.json', import.meta.url);

/** Legacy protocol versions (negotiated with `initialize`) this server speaks, newest first. */
export const PROTOCOL_VERSIONS = ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05'];

/**
 * Modern protocol versions (declared on every request in `_meta`) this server speaks, newest
 * first. These are the `supportedVersions` of `server/discover` and the `supported` list of an
 * UnsupportedProtocolVersionError: a client can use them in a request's `_meta`. Legacy versions
 * are not listed there, because a client uses them only through `initialize`.
 */
export const MODERN_PROTOCOL_VERSIONS = ['2026-07-28'];

/** Reserved `_meta` keys (spec 2026-07-28, basic/index, "_meta"). */
export const META = {
  protocolVersion: 'io.modelcontextprotocol/protocolVersion',
  clientCapabilities: 'io.modelcontextprotocol/clientCapabilities',
  serverInfo: 'io.modelcontextprotocol/serverInfo',
};

/** Error codes (spec 2026-07-28, basic/index, "Error Codes", and the schema). */
export const ERROR = {
  invalidRequest: -32600,
  methodNotFound: -32601,
  invalidParams: -32602,
  unsupportedProtocolVersion: -32022,
};

/**
 * Freshness hint of the cacheable results (spec 2026-07-28, server/utilities/caching). The tools
 * and the discover result change only with a new package version, so one hour is safe. They hold
 * no user data, so any cache may share them ("public").
 */
export const CACHE_HINT = { ttlMs: 3_600_000, cacheScope: 'public' };

const SERVER_INFO = { name: 'star-ng', title: 'StarNG', version: packageJson.version };

const INSTRUCTIONS =
  'StarNG (@star-ng/ui) is a library of accessible Angular controls (signals, Signal Forms, Angular ' +
  'CDK). When you build Angular UI in a project that uses StarNG, use its controls instead of ' +
  'hand-written HTML controls. Call get_setup once for install and styles, then search or ' +
  'list_components to find a control, get_component for its API, get_examples for template markup, ' +
  'and validate_usage to check the markup you wrote. Import each class from its entry point ' +
  '(for example @star-ng/ui/button), never from the package root.';

const NAME_SCHEMA = {
  type: 'string',
  description:
    'A docs page slug (date-picker), a class name (StarDatePicker) or a selector (star-date-picker).',
};

export const TOOLS = [
  {
    name: 'get_setup',
    title: 'Set up StarNG',
    description: 'Install commands, styles, first use, forms and the list of guides of StarNG.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: 'list_components',
    title: 'List StarNG controls',
    description: 'Every StarNG docs page with its classes and selectors. Optional filter text.',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Filter, for example "menu" or "date".' },
      },
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: 'search',
    title: 'Search StarNG',
    description:
      'Find StarNG controls, inputs, outputs and guides by words, for example "multiple selection chips".',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Words to find. Every word must match.' },
        limit: {
          type: 'integer',
          minimum: 1,
          maximum: 50,
          description: 'Maximum results (default 10).',
        },
      },
      required: ['query'],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: 'get_component',
    title: 'Get a StarNG control API',
    description:
      'Import line, selector, inputs, two-way models and outputs of a StarNG control (all classes of its docs page), with the docs URL and example keys.',
    inputSchema: {
      type: 'object',
      properties: { name: NAME_SCHEMA },
      required: ['name'],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: 'get_examples',
    title: 'Get StarNG example markup',
    description:
      'The template markup of the live examples of a StarNG docs page, or of one example key (page/id).',
    inputSchema: {
      type: 'object',
      properties: {
        name: {
          ...NAME_SCHEMA,
          description: `${NAME_SCHEMA.description} Or an example key, for example date-picker/range.`,
        },
        limit: {
          type: 'integer',
          minimum: 1,
          maximum: 50,
          description: 'Maximum examples (default 5).',
        },
      },
      required: ['name'],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: 'validate_usage',
    title: 'Check StarNG markup',
    description:
      'Checks Angular template markup: unknown star-* elements and bindings that no StarNG input or output declares, with suggestions. Lists the imports the markup needs.',
    inputSchema: {
      type: 'object',
      properties: { html: { type: 'string', description: 'Angular template markup.' } },
      required: ['html'],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
];

/** The version of @star-ng/ui in the project the agent works in, or undefined. */
function installedVersion(cwd) {
  const path = join(cwd, 'node_modules/@star-ng/ui/package.json');
  try {
    return existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')).version : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Which era serves a message (see the comment at the top of the file). A request whose `_meta`
 * has the protocol version key is modern, and so is `server/discover` (a modern-only method that
 * a dual-era client sends as its stdio probe). Everything else is legacy.
 */
export function eraOf(message) {
  const meta = message?.params?._meta;
  if (meta && typeof meta === 'object' && META.protocolVersion in meta) return 'modern';
  return message?.method === 'server/discover' ? 'modern' : 'legacy';
}

/**
 * Creates the request handler. `getData` returns the current catalog data.
 * Returns `handle(message)`: the response object, or null for a notification.
 */
export function createHandler({ getData, cwd = process.cwd() }) {
  const tools = {
    get_setup: (data) => ({ text: getSetup(data, { installedVersion: installedVersion(cwd) }) }),
    list_components: (data, args) => ({ text: listComponents(data, args) }),
    search: (data, args) => ({ text: search(data, args) }),
    get_component: (data, args) => getComponent(data, args),
    get_examples: (data, args) => getExamples(data, args),
    validate_usage: (data, args) => validateUsage(data, args),
  };

  /** Runs `tools/call`. Returns `{ result }` (a CallToolResult) or `{ error: [code, text] }`. */
  function callTool(params) {
    const tool = tools[params?.name];
    if (!tool) return { error: [ERROR.invalidParams, `Unknown tool: ${params?.name}`] };
    const args = params?.arguments ?? {};
    const schema = TOOLS.find((item) => item.name === params.name).inputSchema;
    for (const key of schema.required ?? []) {
      if (typeof args[key] !== 'string' || !args[key].trim()) {
        return {
          result: { content: [{ type: 'text', text: `"${key}" is required.` }], isError: true },
        };
      }
    }
    try {
      const result = tool(getData(), args);
      return {
        result: {
          content: [{ type: 'text', text: result.error ?? result.text }],
          isError: Boolean(result.error),
        },
      };
    } catch (error) {
      return {
        result: { content: [{ type: 'text', text: `Error: ${error.message}` }], isError: true },
      };
    }
  }

  /**
   * The methods of each era. A method returns `{ result }` or `{ error: [code, text, data?] }`.
   * `cacheable` marks the results that need `ttlMs` and `cacheScope` in the modern era
   * (spec 2026-07-28, server/utilities/caching, "Cacheable Results").
   */
  const methods = {
    legacy: {
      initialize: (params) => {
        const asked = params?.protocolVersion;
        return {
          result: {
            protocolVersion: PROTOCOL_VERSIONS.includes(asked) ? asked : PROTOCOL_VERSIONS[0],
            capabilities: { tools: { listChanged: false } },
            serverInfo: SERVER_INFO,
            instructions: INSTRUCTIONS,
          },
        };
      },
      ping: () => ({ result: {} }),
      'tools/list': () => ({ result: { tools: TOOLS } }),
      'tools/call': callTool,
    },
    // Spec 2026-07-28: no `initialize` and no `ping` (changelog, items 2 and 5); they fall to
    // -32601 like any unknown method.
    modern: {
      // server/discover, DiscoverResult (schema `DiscoverResult extends CacheableResult`).
      'server/discover': {
        cacheable: true,
        run: () => ({
          result: {
            supportedVersions: MODERN_PROTOCOL_VERSIONS,
            capabilities: { tools: { listChanged: false } },
            instructions: INSTRUCTIONS,
          },
        }),
      },
      // server/tools, "Listing Tools": TOOLS is a constant array, so the order is deterministic.
      'tools/list': { cacheable: true, run: () => ({ result: { tools: TOOLS } }) },
      'tools/call': { cacheable: false, run: callTool },
    },
  };

  /**
   * Checks the per-request `_meta` of a modern request (spec 2026-07-28, basic/index,
   * "Per-request protocol fields", and basic/versioning, "Protocol Version Negotiation").
   * Returns an error tuple, or undefined when the request may be served.
   */
  function checkModernMeta(meta) {
    const version = meta?.[META.protocolVersion];
    if (typeof version !== 'string') {
      return [ERROR.invalidParams, `Missing _meta["${META.protocolVersion}"]`];
    }
    if (!MODERN_PROTOCOL_VERSIONS.includes(version)) {
      return [
        ERROR.unsupportedProtocolVersion,
        'Unsupported protocol version',
        { supported: MODERN_PROTOCOL_VERSIONS, requested: version },
      ];
    }
    const capabilities = meta[META.clientCapabilities];
    if (!capabilities || typeof capabilities !== 'object' || Array.isArray(capabilities)) {
      return [ERROR.invalidParams, `Missing _meta["${META.clientCapabilities}"]`];
    }
    return undefined;
  }

  return function handle(message) {
    const { id, method, params } = message ?? {};
    const isRequest = id !== undefined && id !== null;
    const reply = (result) => (isRequest ? { jsonrpc: '2.0', id, result } : null);
    const fail = ([code, text, data]) =>
      isRequest
        ? {
            jsonrpc: '2.0',
            id,
            error: data ? { code, message: text, data } : { code, message: text },
          }
        : null;

    if (message?.jsonrpc !== '2.0' || typeof method !== 'string') {
      return {
        jsonrpc: '2.0',
        id: id ?? null,
        error: { code: ERROR.invalidRequest, message: 'Invalid Request' },
      };
    }
    // Notifications (initialized, cancelled and others) need no answer in either era. The server
    // finishes each request at once, so there is nothing to cancel.
    if (!isRequest) return null;

    if (eraOf(message) === 'legacy') {
      const run = methods.legacy[method];
      if (!run) return fail([ERROR.methodNotFound, `Method not found: ${method}`]);
      const outcome = run(params);
      return outcome.error ? fail(outcome.error) : reply(outcome.result);
    }

    const invalid = checkModernMeta(params?._meta);
    if (invalid) return fail(invalid);
    const entry = methods.modern[method];
    if (!entry) return fail([ERROR.methodNotFound, `Method not found: ${method}`]);
    const outcome = entry.run(params);
    if (outcome.error) return fail(outcome.error);
    // Every modern result has `resultType` (basic/index, "ResultType") and, as a SHOULD,
    // `_meta["io.modelcontextprotocol/serverInfo"]` (basic/index, "Per-response protocol fields").
    return reply({
      resultType: 'complete',
      ...outcome.result,
      ...(entry.cacheable ? CACHE_HINT : {}),
      _meta: { [META.serverInfo]: SERVER_INFO },
    });
  };
}

/** Fetches newer data. Resolves to the data, or null when it is not available or not valid. */
export async function fetchData(url, { timeoutMs = 4000, fetchImpl = globalThis.fetch } = {}) {
  try {
    const response = await fetchImpl(url, { signal: AbortSignal.timeout(timeoutMs) });
    if (!response.ok) return null;
    return validateData(await response.json());
  } catch {
    return null;
  }
}

/** Runs the server on stdin and stdout. Logs go to stderr (stdout is the protocol channel). */
export function runServer({
  input = process.stdin,
  output = process.stdout,
  env = process.env,
  log = (text) => process.stderr.write(`[star-ng-mcp] ${text}\n`),
} = {}) {
  let data = readDataFile(BUNDLED_DATA);
  log(`StarNG ${data.version} data loaded from the package`);

  if (env.STAR_NG_MCP_OFFLINE !== '1') {
    const url = env.STAR_NG_MCP_DATA_URL || DEFAULT_DATA_URL;
    fetchData(url).then((fresh) => {
      if (fresh) {
        data = fresh;
        log(`StarNG ${fresh.version} data loaded from ${url}`);
      } else {
        log(`could not load ${url}; using the package data`);
      }
    });
  }

  const handle = createHandler({ getData: () => data });
  const lines = createInterface({ input, crlfDelay: Infinity });
  lines.on('line', (line) => {
    if (!line.trim()) return;
    let response;
    try {
      const message = JSON.parse(line);
      response = Array.isArray(message)
        ? {
            jsonrpc: '2.0',
            id: null,
            error: { code: -32600, message: 'Batches are not supported' },
          }
        : handle(message);
    } catch {
      response = { jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } };
    }
    if (response) output.write(`${JSON.stringify(response)}\n`);
  });
  return lines;
}
