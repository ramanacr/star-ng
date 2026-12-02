// Guard of the measurements in the cross-browser end-to-end tests (#206).
//
// Chromium and WebKit place boxes on a grid of 1/64 px, and Firefox reports sizes such as
// 32.000244 for a 32px box. An exact `toBe` (or `toEqual`) on a measured box (`boundingBox()`,
// `getBoundingClientRect()`, `getClientRects()`) then passes in one browser and fails in the
// next. The tests tagged `@cross-browser` run in Chromium, Firefox and WebKit, so in them a
// measured value is compared through a helper of `e2e/support.ts`: `px()` (rounds to 1/100 px),
// `near()` or `expectClose()` (a tolerance), or `Math.round()` to whole pixels.
//
// The test reads every spec with the TypeScript parser and follows each measured value through
// variables, object properties, destructuring, loops, helper functions and the callbacks of
// `evaluate()`, `map()` and `expect.poll()`. A value that goes through `px()` or `Math.round()`
// is a rounded measurement; the result of `near()` or `expectClose()` is not a measurement. It
// reports each exact matcher (`toBe`, `toEqual`, `toStrictEqual`, not after `.not`) inside a
// `@cross-browser` test, or inside a helper function that such a test calls, that compares a raw
// measurement, or two rounded measurements (one can round up and the other down: 10.49 and
// 10.51). A rounded measurement against a number is fine. A string, boolean, `null` or
// `undefined` expected value is not a size, so it is not reported.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

/** Methods that return a measured box. */
const MEASURES = new Set(['boundingBox', 'getBoundingClientRect', 'getClientRects']);
/** Calls that round a measurement: the result is a rounded measurement. */
const ROUNDING = new Set(['px', 'Math.round']);
/** Calls that compare with a tolerance: the result is not a measurement. */
const TOLERANT = new Set(['near', 'expectClose']);
/** Matchers that compare for exact equality. */
const EXACT = new Set(['toBe', 'toEqual', 'toStrictEqual']);
const TAG = '@cross-browser';

/**
 * The shape of a value: `RAW` (a measurement), `ROUNDED` (a measurement rounded with `px()` or
 * `Math.round()`), `false` (not measured) or an object of the shapes of its properties (an object
 * literal, so that `state.name` is not measured when `state.width` is).
 */
const RAW = 2;
const ROUNDED = 1;

/** The strongest measurement in a shape: `RAW`, `ROUNDED` or 0. */
function level(shape) {
  if (shape && typeof shape === 'object') return Math.max(0, ...Object.values(shape).map(level));
  return shape || 0;
}

/** A shape as one value (`RAW`, `ROUNDED` or `false`). */
function scalar(shape) {
  return level(shape) || false;
}

function union(a, b) {
  const objectA = a && typeof a === 'object';
  const objectB = b && typeof b === 'object';
  if (objectA && objectB) {
    const out = { ...a };
    for (const [key, value] of Object.entries(b)) out[key] = union(out[key] ?? false, value);
    return out;
  }
  if (objectA || objectB) {
    const [object, other] = objectA ? [a, b] : [b, a];
    return level(other) === RAW ? RAW : object;
  }
  return Math.max(level(a), level(b)) || false;
}

/** The name of a property, or `null` for a computed one. */
function nameOf(node) {
  return ts.isIdentifier(node) || ts.isStringLiteral(node) || ts.isPrivateIdentifier(node)
    ? node.text
    : null;
}

/** The callee as text without spaces: `Math.round`, `expect.poll`, `test.describe`. */
function calleeText(call) {
  return call.expression.getText().replace(/\s+/g, '');
}

/** The findings of one spec: `line: text` for each exact matcher on a measured value. */
export function exactMeasures(fileName, text) {
  const source = ts.createSourceFile(fileName, text, ts.ScriptTarget.Latest, true);
  /** Shapes of the variables (by name: the specs do not shadow a measured name with another). */
  const env = new Map();
  /** Shapes of what helper functions return, by name. */
  const functions = new Map();

  const isFunction = (node) =>
    !!node && (ts.isArrowFunction(node) || ts.isFunctionExpression(node));

  function bind(name, shape) {
    if (ts.isIdentifier(name)) {
      env.set(name.text, shape);
    } else if (ts.isObjectBindingPattern(name)) {
      for (const element of name.elements) {
        const key = element.propertyName ? nameOf(element.propertyName) : nameOf(element.name);
        const part = shape && typeof shape === 'object' ? (shape[key] ?? false) : scalar(shape);
        bind(element.name, part);
      }
    } else if (ts.isArrayBindingPattern(name)) {
      for (const element of name.elements) {
        if (ts.isBindingElement(element)) bind(element.name, scalar(shape));
      }
    }
  }

  /** Records the declarations of a function body (in order) and returns the shape it returns. */
  function returns(fn) {
    for (const parameter of fn.parameters) bind(parameter.name, false);
    if (!ts.isBlock(fn.body)) return shapeOf(fn.body);
    let result = false;
    const visit = (node) => {
      if (ts.isFunctionLike(node) && node !== fn) {
        declare(node);
        return;
      }
      record(node);
      if (ts.isReturnStatement(node) && node.expression) {
        result = union(result, shapeOf(node.expression));
      }
      ts.forEachChild(node, visit);
    };
    ts.forEachChild(fn.body, visit);
    return result;
  }

  /** Remembers a named helper function and the shape of its result. */
  function declare(node) {
    let name = null;
    if (ts.isFunctionDeclaration(node) && node.name) name = node.name.text;
    if (
      (ts.isArrowFunction(node) || ts.isFunctionExpression(node)) &&
      ts.isVariableDeclaration(node.parent) &&
      ts.isIdentifier(node.parent.name)
    ) {
      name = node.parent.name.text;
    }
    if (!name || !node.body) return;
    functions.set(name, false);
    functions.set(name, returns(node));
  }

  /** Records a variable declaration or an assignment. */
  function record(node) {
    // `for (const box of boxes)`: an item has the shape of the list (a list of measured objects
    // has the shape of one of them).
    if (ts.isForOfStatement(node) && ts.isVariableDeclarationList(node.initializer)) {
      const shape = shapeOf(node.expression);
      for (const declaration of node.initializer.declarations) bind(declaration.name, shape);
    } else if (ts.isParameter(node)) {
      bind(node.name, false);
    } else if (
      ts.isVariableDeclaration(node) &&
      node.initializer &&
      !isFunction(node.initializer)
    ) {
      bind(node.name, shapeOf(node.initializer));
    } else if (
      ts.isBinaryExpression(node) &&
      node.operatorToken.kind === ts.SyntaxKind.EqualsToken &&
      ts.isIdentifier(node.left)
    ) {
      env.set(node.left.text, shapeOf(node.right));
    }
  }

  function shapeOf(node) {
    if (!node) return false;
    if (
      ts.isParenthesizedExpression(node) ||
      ts.isAwaitExpression(node) ||
      ts.isNonNullExpression(node) ||
      ts.isAsExpression(node) ||
      ts.isSatisfiesExpression(node) ||
      ts.isTypeAssertionExpression(node) ||
      ts.isSpreadElement(node)
    ) {
      return shapeOf(node.expression);
    }
    if (ts.isIdentifier(node)) return env.get(node.text) ?? false;
    if (ts.isPropertyAccessExpression(node)) {
      if (node.name.text === 'length') return false;
      const owner = shapeOf(node.expression);
      if (owner && typeof owner === 'object') return owner[node.name.text] ?? false;
      return owner;
    }
    if (ts.isElementAccessExpression(node)) return scalar(shapeOf(node.expression));
    if (ts.isCallExpression(node)) {
      const callee = calleeText(node);
      if (TOLERANT.has(callee)) return false;
      if (ROUNDING.has(callee)) {
        return node.arguments.some((argument) => level(shapeOf(argument))) ? ROUNDED : false;
      }
      if (ts.isPropertyAccessExpression(node.expression)) {
        if (MEASURES.has(node.expression.name.text)) return RAW;
      }
      if (ts.isIdentifier(node.expression) && functions.has(node.expression.text)) {
        return functions.get(node.expression.text);
      }
      // `evaluate(() => …)`, `map((item) => …)`, `expect.poll(() => …)`: what the callback returns.
      const callbacks = node.arguments.filter(isFunction);
      if (callbacks.length) return callbacks.map(returns).reduce(union, false);
      // `Math.max(a.x, b.x)`, `Math.abs(box.top - 10)`: measured when an argument is.
      return Math.max(0, ...node.arguments.map((argument) => level(shapeOf(argument)))) || false;
    }
    if (ts.isBinaryExpression(node)) {
      const kind = node.operatorToken.kind;
      if (
        kind === ts.SyntaxKind.PlusToken ||
        kind === ts.SyntaxKind.MinusToken ||
        kind === ts.SyntaxKind.AsteriskToken ||
        kind === ts.SyntaxKind.SlashToken ||
        kind === ts.SyntaxKind.PercentToken
      ) {
        return Math.max(level(shapeOf(node.left)), level(shapeOf(node.right))) || false;
      }
      if (
        kind === ts.SyntaxKind.BarBarToken ||
        kind === ts.SyntaxKind.AmpersandAmpersandToken ||
        kind === ts.SyntaxKind.QuestionQuestionToken
      ) {
        return union(shapeOf(node.left), shapeOf(node.right));
      }
      return false;
    }
    if (ts.isPrefixUnaryExpression(node)) {
      return node.operator === ts.SyntaxKind.MinusToken ? shapeOf(node.operand) : false;
    }
    if (ts.isConditionalExpression(node)) {
      return union(shapeOf(node.whenTrue), shapeOf(node.whenFalse));
    }
    if (ts.isObjectLiteralExpression(node)) {
      let out = {};
      for (const property of node.properties) {
        if (ts.isPropertyAssignment(property)) {
          const key = nameOf(property.name);
          if (key) out[key] = shapeOf(property.initializer);
        } else if (ts.isShorthandPropertyAssignment(property)) {
          out[property.name.text] = env.get(property.name.text) ?? false;
        } else if (ts.isSpreadAssignment(property)) {
          out = union(out, shapeOf(property.expression));
          if (!out || typeof out !== 'object') return out;
        }
      }
      return out;
    }
    if (ts.isArrayLiteralExpression(node)) {
      return Math.max(0, ...node.elements.map((element) => level(shapeOf(element)))) || false;
    }
    return false;
  }

  /** `true` when the call is `test(…)` or `test.describe(…)` with the tag. */
  function crossBrowser(call) {
    if (!/^test(\.(describe|only|skip|fixme|fail|serial|parallel))*$/.test(calleeText(call))) {
      return false;
    }
    return call.arguments.some(
      (argument) => !isFunction(argument) && argument.getText().includes(TAG),
    );
  }

  /** The value an assertion receives: `expect(x)`, `expect.soft(x)`, `expect.poll(() => x)`. */
  function received(chain) {
    let negated = false;
    let node = chain;
    while (ts.isPropertyAccessExpression(node)) {
      if (node.name.text === 'not') negated = true;
      node = node.expression;
    }
    if (!ts.isCallExpression(node)) return null;
    const callee = calleeText(node);
    if (callee !== 'expect' && callee !== 'expect.soft' && callee !== 'expect.poll') return null;
    const [first] = node.arguments;
    if (!first) return null;
    const shape = callee === 'expect.poll' && isFunction(first) ? returns(first) : shapeOf(first);
    return { negated, shape, poll: callee === 'expect.poll', text: first.getText() };
  }

  const literal = (node) =>
    !!node &&
    (ts.isStringLiteral(node) ||
      ts.isNoSubstitutionTemplateLiteral(node) ||
      ts.isTemplateExpression(node) ||
      node.kind === ts.SyntaxKind.TrueKeyword ||
      node.kind === ts.SyntaxKind.FalseKeyword ||
      node.kind === ts.SyntaxKind.NullKeyword ||
      (ts.isIdentifier(node) && node.text === 'undefined'));

  const findings = new Set();
  function check(call) {
    if (!ts.isPropertyAccessExpression(call.expression)) return;
    if (!EXACT.has(call.expression.name.text)) return;
    const value = received(call.expression.expression);
    if (!value || value.negated) return;
    const [expected] = call.arguments;
    if (literal(expected)) return;
    // A raw measurement on either side is fragile. Two rounded measurements are fragile too: one
    // can round up and the other down (10.49 and 10.51). A rounded one against a number is not.
    const got = level(value.shape);
    const want = level(shapeOf(expected));
    if (got < RAW && want < RAW && !(got && want)) return;
    const { line } = source.getLineAndCharacterOfPosition(call.getStart());
    const what = value.poll ? 'expect.poll(…)' : `expect(${value.text.replace(/\s+/g, ' ')})`;
    findings.add(`${line + 1}: ${what}.${call.expression.name.text}(…)`);
  }

  // Named helper functions: declarations and `const name = (…) => …`, known before the tests run.
  const helpers = new Map();
  const collect = (node) => {
    if (ts.isFunctionDeclaration(node) && node.name && node.body) {
      helpers.set(node.name.text, node);
    }
    if (
      ts.isVariableDeclaration(node) &&
      ts.isIdentifier(node.name) &&
      isFunction(node.initializer)
    ) {
      helpers.set(node.name.text, node.initializer);
    }
    ts.forEachChild(node, collect);
  };
  collect(source);
  // Twice, so that a helper that calls a helper written below it sees its result.
  for (let pass = 0; pass < 2; pass++) for (const fn of helpers.values()) declare(fn);

  /** Helpers being checked, so that a recursive helper is checked once. */
  const active = new Set();
  const walk = (node, tagged) => {
    record(node);
    if (tagged && ts.isCallExpression(node)) {
      check(node);
      // A helper that a tagged test calls is checked with the shapes of its arguments.
      const helper = ts.isIdentifier(node.expression) && helpers.get(node.expression.text);
      if (helper && !active.has(helper)) {
        active.add(helper);
        helper.parameters.forEach((parameter, index) =>
          bind(parameter.name, shapeOf(node.arguments[index])),
        );
        walk(helper.body, true);
        active.delete(helper);
      }
    }
    // A helper body is checked where a tagged test calls it, not where it is written.
    if (!tagged && (ts.isFunctionDeclaration(node) || helpers.get(nameOfFn(node)) === node)) return;
    const next = tagged || (ts.isCallExpression(node) && crossBrowser(node));
    ts.forEachChild(node, (child) => walk(child, next));
  };
  const nameOfFn = (node) =>
    isFunction(node) && ts.isVariableDeclaration(node.parent) && ts.isIdentifier(node.parent.name)
      ? node.parent.name.text
      : null;
  walk(source, false);
  return [...findings].sort((a, b) => parseInt(a) - parseInt(b));
}

/** Every spec of the end-to-end tests. */
function specs(dir) {
  return readdirSync(dir, { recursive: true })
    .filter((name) => name.endsWith('.spec.ts'))
    .map((name) => join(dir, name))
    .sort();
}

test('cross-browser tests compare measured sizes with px(), near() or expectClose()', () => {
  const found = [];
  for (const file of specs(join(root, 'e2e'))) {
    for (const finding of exactMeasures(file, readFileSync(file, 'utf8'))) {
      found.push(`${file.slice(root.length + 1)}:${finding}`);
    }
  }
  assert.deepEqual(found, []);
});

test('the check finds exact comparisons of measured boxes in tagged tests only', () => {
  const sample = `
async function rounded(element) {
  const box = (await element.boundingBox())!;
  return { x: Math.round(box.x), y: Math.round(box.y) };
}
async function raw(element) {
  return (await element.boundingBox())!;
}
function expectAtTop(top) {
  expect(top).toBe(0);
}
test('tagged @cross-browser', async ({ page }) => {
  const box = (await page.locator('a').boundingBox())!;
  expect(box.width).toBe(32);
  expect(px(box.width)).toBe(32);
  expect(Math.round(box.height)).toBe(40);
  expect(near(box.x, 10)).toBe(true);
  expect(box.width).not.toBe(0);
  const { height } = box;
  expect(height).toEqual(40);
  const r = await rounded(page.locator('b'));
  expect(r.x).toBe(12);
  const s = await raw(page.locator('c'));
  expect(s.y).toBe(12);
  const state = await page.locator('d').evaluate((el) => {
    const rect = el.getBoundingClientRect();
    return { name: el.className, top: rect.top, size: Math.round(rect.width) };
  });
  expect(state.name).toBe(other);
  expect(state.top).toBe(0);
  expect(state.size).toBe(10);
  await expect.poll(async () => (await page.locator('e').boundingBox())!.y).toBe(5);
  await expect.poll(async () => Math.round((await page.locator('e').boundingBox())!.y)).toBe(5);
  expect(box.x + box.width).toBe(100);
  expectAtTop(box.y);
  const other = (await page.locator('f').boundingBox())!;
  expect(Math.round(other.y)).toBe(Math.round(box.y));
  expect(near(other.y, box.y)).toBe(true);
  expectClose(other.y, box.y);
});
test.describe('group @cross-browser', () => {
  test('inner', async ({ page }) => {
    const rect = await page.evaluate(() => document.body.getBoundingClientRect().top);
    expect(rect).toBe(0);
  });
});
test('untagged', async ({ page }) => {
  const box = (await page.locator('a').boundingBox())!;
  expect(box.width).toBe(32);
});
`;
  assert.deepEqual(exactMeasures('sample.spec.ts', sample), [
    '10: expect(top).toBe(…)',
    '14: expect(box.width).toBe(…)',
    '20: expect(height).toEqual(…)',
    '24: expect(s.y).toBe(…)',
    '30: expect(state.top).toBe(…)',
    '32: expect.poll(…).toBe(…)',
    '34: expect(box.x + box.width).toBe(…)',
    '37: expect(Math.round(other.y)).toBe(…)',
    '44: expect(rect).toBe(…)',
  ]);
});
