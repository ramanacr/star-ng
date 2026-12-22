// @ts-check
const eslint = require('@eslint/js');
const { defineConfig } = require('eslint/config');
const tseslint = require('typescript-eslint');
const angular = require('angular-eslint');
const prettier = require('eslint-config-prettier');

const typescript = (/** @type {string} */ prefix) => ({
  extends: [
    eslint.configs.recommended,
    tseslint.configs.recommended,
    tseslint.configs.stylistic,
    angular.configs.tsRecommended,
    prettier,
  ],
  processor: angular.processInlineTemplates,
  rules: {
    '@angular-eslint/directive-selector': [
      'error',
      { type: 'attribute', prefix, style: 'camelCase' },
    ],
    '@angular-eslint/component-selector': [
      'error',
      { type: 'element', prefix, style: 'kebab-case' },
    ],
    '@angular-eslint/prefer-on-push-component-change-detection': 'error',
    '@typescript-eslint/no-explicit-any': 'error',
    '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
    'no-console': ['warn', { allow: ['warn', 'error'] }],
    eqeqeq: ['error', 'always'],
  },
});

module.exports = defineConfig([
  {
    ignores: ['dist/**', 'coverage/**', '.angular/**', 'playwright-report/**', 'test-results/**'],
  },
  { files: ['projects/star-ng/**/*.ts'], ...typescript('star') },
  { files: ['projects/docs/**/*.ts'], ...typescript('docs') },
  // The library never depends on the docs application, and entry points import each other by
  // package name (`@star-ng/ui/button`), never by a relative path that leaves the entry point.
  {
    files: ['projects/star-ng/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['../*'],
              message:
                'Import another entry point by its package name, for example @star-ng/ui/core.',
            },
          ],
        },
      ],
    },
  },
  // Spec files may also use the shared test helper in `specs/` (not part of the package).
  {
    files: ['projects/star-ng/**/*.spec.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              regex: '^\.\./(?!specs/real-timers$)',
              message:
                'Import another entry point by its package name, for example @star-ng/ui/core.',
            },
          ],
        },
      ],
    },
  },
  // The docs application starts on a prerendered page: `Router.url` is `/` and the route snapshot
  // is empty until the first navigation ends, and the router reuses a page component for the next
  // address of the same route. A value read from them once (in a field initializer or in the
  // body of a constructor) is wrong at start or goes stale. Seed a field with `currentPath()`
  // (`shared/current-path.ts`) and follow `NavigationEnd`; a callback (an arrow function or a
  // function) runs later and may read them.
  {
    files: ['projects/docs/**/*.ts'],
    ignores: ['**/*.spec.ts'],
    rules: {
      'no-restricted-syntax': [
        'error',
        ...[
          'PropertyDefinition',
          'MethodDefinition[kind="constructor"] > FunctionExpression > BlockStatement',
        ].flatMap((scope) =>
          [
            [
              `MemberExpression[property.name="url"][object.property.name=/^(router|_router)$/]`,
              'Do not read Router.url once: it is "/" until the first navigation ends.',
            ],
            [
              `MemberExpression[property.name="url"][object.callee.name="inject"]`,
              'Do not read inject(Router).url once: it is "/" until the first navigation ends.',
            ],
            [
              `MemberExpression[property.name="snapshot"]`,
              'Do not read ActivatedRoute.snapshot once: it goes stale when the router reuses the page.',
            ],
          ].map(([node, message]) => ({
            selector: `${scope} ${node}:not(${scope} :function ${node})`,
            message: `${message} Seed it with currentPath() (shared/current-path.ts) and follow NavigationEnd.`,
          })),
        ),
      ],
    },
  },
  {
    files: ['**/*.html'],
    extends: [angular.configs.templateRecommended, angular.configs.templateAccessibility],
    rules: {
      '@angular-eslint/template/prefer-control-flow': 'error',
      '@angular-eslint/template/prefer-self-closing-tags': 'error',
    },
  },
]);
