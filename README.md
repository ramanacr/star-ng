<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="projects/docs/public/brand/starng-logo-dark.svg" />
    <img src="projects/docs/public/brand/starng-logo.svg" alt="StarNG" height="64" />
  </picture>
</p>

# StarNG

[![npm version](https://img.shields.io/npm/v/@star-ng/ui)](https://www.npmjs.com/package/@star-ng/ui)
[![CI](https://github.com/ramanacr/star-ng/actions/workflows/ci.yml/badge.svg)](https://github.com/ramanacr/star-ng/actions/workflows/ci.yml)
[![Docs](https://img.shields.io/badge/docs-ramanacr.github.io%2Fstar--ng-blue)](https://ramanacr.github.io/star-ng/)
[![License: MIT](https://img.shields.io/badge/license-MIT-green)](LICENSE)
[![GitHub Sponsors](https://img.shields.io/github/sponsors/ramanacr)](https://github.com/sponsors/ramanacr)
[![Socket Badge](https://badge.socket.dev/npm/package/@star-ng/ui)](https://socket.dev/npm/package/@star-ng/ui)

StarNG is a library of accessible Angular controls, built on signals, Signal Forms and the Angular CDK. The npm package is `@star-ng/ui`. Each control group is its own entry point, for example `@star-ng/ui/button`, so an application bundles only what it imports. The library does not depend on Angular Material or another UI kit.

> **Status:** stable. 1.0 is the first stable release; the public API follows semantic versioning (see [Versioning and stability](#versioning-and-stability)). Updating from 0.12: run `ng update @star-ng/ui` and read "Migrating from 0.12" in the [changelog](CHANGELOG.md).

**[Documentation and live examples](https://ramanacr.github.io/star-ng/)** · [Getting started](https://ramanacr.github.io/star-ng/guides/getting-started) · [Changelog](CHANGELOG.md)

## Highlights

- **Modern Angular:** standalone components, signal inputs and models, `OnPush`, no `zone.js`. The controls render on the server and hydrate without a mismatch.
- **Forms:** the form controls implement the Signal Forms control interfaces (`[formField]`), work with two-way binding, and work in Reactive Forms through the compat layer.
- **Accessible by default:** the target is WCAG 2.2 AA. Every docs page and 189 opened states are scanned with axe in CI, and the keyboard handling and right-to-left layout are tested.
- **Themeable:** `--star-*` design tokens, light and dark themes, a theme factory, and every rule in the cascade layer `starng`, so your own CSS always wins.
- **Styling hooks:** public part names (`data-star-part`), pass-through attributes (`pt`) and an `unstyled` mode for utility CSS such as Tailwind.
- **Broad coverage:** 94 entry points, from buttons and inputs to a virtual-scrolling table, a tree table, a spreadsheet, a scheduler, a Gantt chart and charts.
- **Agent-ready:** `llms.txt` files and an MCP server give coding agents the API and example markup.

## Contents

- [What is in the package](#what-is-in-the-package)
- [Requirements](#requirements) · [Install](#install) · [Include the styles](#include-the-styles) · [Use a control](#use-a-control) · [Forms](#forms)
- [Theme and dark mode](#theme-and-dark-mode) · [Styling hooks](#styling-hooks)
- [Language packs](#language-packs) · [Right-to-left](#right-to-left)
- [Browser support](#browser-support) · [Accessibility](#accessibility)
- [Use with AI coding agents](#use-with-ai-coding-agents)
- [Versioning and stability](#versioning-and-stability) · [Supported Angular versions](#supported-angular-versions) · [Known limits](#known-limits) · [Community](#community)

## What is in the package

The package has 94 entry points. The docs have 138 control pages and 12 guides. Each control page has live examples, their source and an API table.

| Group                 | Controls                                                                                                                                                                                         |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Buttons               | button, button group, split button, speed dial                                                                                                                                                   |
| Forms                 | field and input, in-field label, checkbox, radio, toggle switch, input number, password, input mask, one-time code, tags field, slider, rating, knob, color picker, select button, signature pad |
| Selection             | select, multi-select, cascade select, listbox, autocomplete, multi-column combobox, mention, tree, tree select                                                                                   |
| Date and time         | date picker, calendar, time picker, clock, stopwatch, timer, scheduler                                                                                                                           |
| Table                 | table (sorting, filtering, paging, selection, editing, columns, export), tree table, hierarchical grid, pivot grid, spreadsheet, query builder                                                   |
| Menus                 | menu, drop-down, menubar, context menu, mega menu, panel menu, command palette, ribbon                                                                                                           |
| Panels and navigation | accordion, card, tabs, stepper, toolbar, tile layout, kanban board, app bar, app sidebar, breadcrumb, bottom navigation, paginator                                                               |
| Overlays and feedback | dialog, confirm, drawer, window, bottom sheet, popover, tooltip, toast, message, banner, progress bar, skeleton                                                                                  |
| Data display          | icon, tag, badge, avatar, chip, timeline, list, virtual scroller, data view, organization chart, file manager, Gantt chart                                                                       |
| Charts                | chart, sparkline, gauge, barcode, QR code, map, diagram                                                                                                                                          |
| Media                 | file upload, editor, document viewer, carousel, galleria, image, image editor                                                                                                                    |
| Utilities             | splitter, drag and drop, focus trap, scroll panel, theme switch, terminal, and more                                                                                                              |

The docs navigation has the full, current list.

## Requirements

| Package                                              | Version                                                            |
| ---------------------------------------------------- | ------------------------------------------------------------------ |
| `@angular/core`, `@angular/common`, `@angular/forms` | 22 (see [Supported Angular versions](#supported-angular-versions)) |
| `@angular/cdk`                                       | 22, the same major as `@angular/core`                              |
| `@angular/router`                                    | 22, the same major as `@angular/core`                              |
| `@phosphor-icons/web`                                | 2.1 or later, optional (default icons)                             |
| `rxjs`                                               | 7.8 or later                                                       |
| `@jsverse/transloco`                                 | 8 or later, optional (`@star-ng/ui/transloco`)                     |

### Change detection

The controls use signals and `OnPush`, and need no `zone.js`. They work in a zoneless application (the Angular default). An application that still uses `provideZoneChangeDetection` is supported, but not tested: the tests of the library run zoneless only.

## Install

Use one of these commands.

```bash
pnpm add @star-ng/ui @angular/cdk @phosphor-icons/web
npm install @star-ng/ui @angular/cdk @phosphor-icons/web
yarn add @star-ng/ui @angular/cdk @phosphor-icons/web
```

## Include the styles

Add the compiled CSS and two Phosphor icon weights to the `styles` of your build target in `angular.json`:

```json
"styles": [
  "@phosphor-icons/web/bold/style.css",
  "@phosphor-icons/web/fill/style.css",
  "@star-ng/ui/styles/star-ng.css",
  "src/styles.scss"
]
```

The global stylesheet `styles/star-ng.css` has every control and is about 460 kB raw (about 57 kB gzipped). The initial bundle of a new Angular application has a budget of 500 kB (warning) and 1 MB (error), so `ng build` can warn or fail after you add it. Raise the `initial` budget in the production configuration of `angular.json`:

```json
"budgets": [
  { "type": "initial", "maximumWarning": "2MB", "maximumError": "3MB" }
]
```

With Sass, you can use the SCSS entry instead: `@use '@star-ng/ui/styles/star-ng';`.

If you import single style partials instead of the whole entry, also import `base`: the reduced-motion rules of all controls are in it.

### Cascade layer

Every StarNG rule is in the cascade layer `starng` (the compiled CSS, each partial, the generated themes and the component styles). A rule of your application outside a layer always wins over a StarNG rule, whatever the order of the stylesheets and the specificity of the selectors. With other layers, for example those of a utility CSS framework, declare the order before the StarNG CSS loads, with `starng` after your resets and before your components and utilities:

```css
/* src/styles.css */
@layer theme, base, starng, components, utilities;
@import '@star-ng/ui/styles/star-ng.css';
@import 'tailwindcss';
```

An important StarNG declaration (`!important`) wins over an important declaration of your application. For the cascade of StarNG 0.11 and earlier (no layer), use `@star-ng/ui/styles/star-ng.unlayered.css` (and `themes/<name>.unlayered.css`), or with Sass `@use '@star-ng/ui/styles/layer' with ($layer: false);` before the first StarNG module. See the [styling hooks guide](https://ramanacr.github.io/star-ng/guides/styling-hooks#cascade-layer).

## Use a control

Import a control from its entry point, not from the package root.

```ts
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { StarButton } from '@star-ng/ui/button';

@Component({
  selector: 'app-orders',
  imports: [StarButton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<star-button (pressed)="create()">New order</star-button>`,
})
export class Orders {
  create(): void {}
}
```

`star-icon` (`@star-ng/ui/icon`) draws a Phosphor icon from a `name`, a `weight` and a `size`. It sets `role="img"` when you give it a `label`, and it is decorative without one.

The query model has its own entry point, `@star-ng/ui/query-builder/model`. It holds `starQueryToPredicate`, `starQueryToText`, `starQueryComplete` and the query types, and it does not load the query builder component. Import from it when you only need to turn a query into a row test. `@star-ng/ui/query-builder` exports the same names, so existing imports keep working.

## Forms

1. Form controls implement the Signal Forms control interfaces. Bind them with `[formField]`.
2. Without a form, use two-way binding, for example `[(checked)]` or `[(value)]`.
3. In Reactive Forms, use `SignalFormControl` from `@angular/forms/signals/compat`.

See the [forms guide](https://ramanacr.github.io/star-ng/guides/forms).

## Theme and dark mode

Override the `--star-*` tokens in a stylesheet of your application (outside a cascade layer, it wins over the StarNG styles in any order). Put light values on `:root` and dark values on `[data-theme='dark']`.

```css
:root {
  --star-primary: #0f766e;
}
[data-theme='dark'] {
  --star-primary: #2dd4bf;
}
```

`StarThemeService` (`@star-ng/ui/theme`) is an optional helper for a system, light or dark choice. A first-paint script avoids a flash of the wrong theme. See the guides [theming and tokens](https://ramanacr.github.io/star-ng/guides/theming) and [dark mode](https://ramanacr.github.io/star-ng/guides/dark-mode).

The theme factory (`@star-ng/ui/theme-factory`) makes a complete theme from a hue and a few inputs, with translucent floating layers and a contrast check of the text against any backdrop. The package ships the first generated theme, glass: `@use '@star-ng/ui/styles/themes/glass';` and `<html data-star-theme="glass">`. See the guide [theme factory and glass](https://ramanacr.github.io/star-ng/guides/theme-factory).

## Styling hooks

Each element of a control has a part name in the attribute `data-star-part`. The host element is the part `root`. The part names are public API: a renamed part is a breaking change in the changelog. The API section of each control page lists its parts.

Use the input `pt` (pass-through) to add classes, styles and the attributes `title`, `data-*` and `aria-*` to a part. Use the input `unstyled` to remove the StarNG look of a control and keep its layout and behavior. `provideStarNg({ pt, unstyled })` sets both for all controls.

```html
<star-select
  [options]="cities"
  [(value)]="city"
  ariaLabel="City"
  unstyled
  [pt]="{
    root: { class: 'relative w-64' },
    triggerPanel: { class: 'flex items-center rounded-md border border-slate-300 px-3 py-2' },
    panel: { class: 'rounded-md border border-slate-200 bg-white shadow-lg' },
  }"
/>
```

See the [styling hooks guide](https://ramanacr.github.io/star-ng/guides/styling-hooks).

## Language packs

The built-in text of the controls is English. The German and Spanish packs are separate entry points. The `locale` inputs of the controls set number and date formats. They do not depend on the pack.

```ts
import { provideStarUiText } from '@star-ng/ui/core';
import { STAR_UI_TEXT_DE } from '@star-ng/ui/i18n/de';

providers: [provideStarUiText(STAR_UI_TEXT_DE)];
```

A language model wrote the German and Spanish packs. Native speakers did not review them. See the [internationalisation guide](https://ramanacr.github.io/star-ng/guides/i18n) for run-time switching, your own pack and Transloco.

## Right-to-left

Set `dir="rtl"` on `<html>`. The styles use logical properties, the arrow keys follow the visual direction, and overlays follow the direction at run time. See the [right-to-left guide](https://ramanacr.github.io/star-ng/guides/right-to-left).

## Browser support

| Engine                                 | What runs                                                                                                                                                                                                                                                                                |
| -------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Chromium                               | The full end-to-end, accessibility and visual suites (Playwright), on every pull request.                                                                                                                                                                                                |
| Firefox, WebKit (the engine of Safari) | The tests tagged `@cross-browser` in the required CI job `e2e-cross-browser`: focus return, outside clicks, menus, select, popover, dialog service, tooltip and leave motion. The whole suite also runs in both engines in `cross-browser-audit.yml`, every night on `main` and by hand. |

The full Firefox and WebKit runs found real bugs, and these are fixed in the [changelog](CHANGELOG.md): table sorting with Shift+Enter, the field tooltip with date inputs, right-to-left arrow keys, editor shortcuts, a tab stop in the app sidebar, and a listbox with virtual scrolling that stayed at the bottom after End then Home. WebKit now passes the whole suite, and the nightly run fails when it does not. Firefox still has failures, and the nightly run only reports them: see [Known limits](#known-limits). No real Safari on macOS or iOS is tested.

The library uses these modern CSS and platform features. Check them against your browser targets.

- `:has()` and `:dir()`
- container queries
- `@starting-style`
- `field-sizing` (with a script fallback for an auto-sized text area)
- `color-mix()`
- logical properties
- cascade layers
- the native `<dialog>` element and popover behavior (through the Angular CDK)

## Accessibility

The target is WCAG 2.2 level AA. CI runs an automated axe scan on every docs page in the light and dark themes, at desktop and phone widths, and on 189 opened states (for example panels, menus, dialogs and a field with an error). Unit tests and keyboard tests cover roles, states and key handling. While an async validator runs, every control that links to a field sets `aria-busy`, and the field says "Checking…" in a polite live region, because most screen readers do not announce `aria-busy`. A test reads the accessibility tree of Chromium for this busy state.

One manual screen-reader pass exists: Windows Narrator with Chrome, on 22 November 2026, for the busy state of a field with a text box, a select, a date picker, checkboxes and a radio group. The pass found that Narrator did not read the hint and the error of a radio group, and that it did not say "busy". Both are fixed.

Real screen readers also run in CI ([`e2e/screen-reader`](e2e/screen-reader), workflow `Screen reader`, every night and on pull requests that change these tests): NVDA with Chromium on Windows, VoiceOver with WebKit on macOS and Orca with Chromium on Linux, driven by [Guidepup](https://www.guidepup.dev/). Ten scenarios of the [screen-reader test script](docs/screen-reader-test-script.md) (a field, a checkbox with the mixed state, a radio group, a switch, a select, tabs, a menu, a dialog, a confirm dialog and a toast) check what each reader says: the name, the role, the state and the position in a set. The first runs found that VoiceOver did not read the question of the confirm dialog; that is fixed. JAWS, Narrator with Edge and Firefox, VoiceOver on iOS, TalkBack and a review by people who use a screen reader every day are not covered.

Forced colors: a test checks, with forced colors emulated in Chromium, that the focus rings stay visible. Reflow: a test opens every docs page at 320 CSS pixels wide (a 1280px window at 400 % zoom) and fails if the page scrolls sideways. Not tested: screen-reader output of the other controls and of other readers, zoom without reflow, text spacing, and a full review in forced-colors mode. An automated scan finds only some problems. Your application must also name every control and set the page language. See the [accessibility guide](https://ramanacr.github.io/star-ng/guides/accessibility).

## Use with AI coding agents

StarNG gives coding agents (Claude Code, Cursor, Copilot, Codex and others) its setup, API and example markup in two ways:

1. Plain text on the docs site: [llms.txt](https://ramanacr.github.io/star-ng/llms.txt) is a short index, and [llms-full.txt](https://ramanacr.github.io/star-ng/llms-full.txt) has the API of every control and all example markup.
2. The MCP server [`@star-ng/mcp`](https://github.com/ramanacr/star-ng/tree/main/projects/mcp). It runs on your computer and has tools to search controls, read their API and examples, and check the StarNG markup that the agent writes. For Claude Code:

   ```bash
   claude mcp add star-ng -- npx -y @star-ng/mcp
   ```

## Versioning and stability

The package follows semantic versioning. Read the [changelog](CHANGELOG.md) before you update. The dist-tag `latest` is for releases. The dist-tag `next` is for prereleases.

- The public API is every name that an entry point exports, and the selector, inputs, models and outputs of each component and directive. The file [`api/star-ng-ui.api.json`](https://github.com/ramanacr/star-ng/blob/main/api/star-ng-ui.api.json) lists it, and a test fails when it changes without an update of that file.
- From 1.0, a breaking change of the public API comes only in a major version: removing or renaming an export, an input, a model or an output, narrowing a type, or adding a required input. Before a removal, a minor version marks the name `@deprecated` and the changelog names the replacement.
- Names with the `ɵ` prefix, files that an entry point does not export, the DOM structure and the class names of the controls are not public API. Style through the `--star-*` tokens, `pt` and the `data-star-part` hooks (see [Styling hooks](#styling-hooks)).
- In `0.x` versions, the API can change between minor versions.
- Updating from `0.12`: run `ng update @star-ng/ui`. It makes the automatic changes and lists what needs a manual change. Then read "Migrating from 0.12" in the [changelog](CHANGELOG.md).

## Supported Angular versions

| StarNG | Angular | Status | Support for the Angular major ends                               |
| ------ | ------- | ------ | ---------------------------------------------------------------- |
| 1.x    | 22      | Active | With Angular's own long-term support for 22, about December 2027 |

StarNG supports an Angular major for as long as Angular supports it (active and long-term support, about 18 months from its release). The peer ranges in `package.json` list exactly the majors that the CI tests; there is no open range such as `>=22`.

- **A new Angular major** is added in a StarNG minor release, usually within two weeks of the Angular release, once the compatibility check passes on it. The peer range then widens, for example to `^22.0.0 || ^23.0.0`. Nothing changes for apps that stay on the older major.
- **An Angular major is dropped** only in a StarNG major release, and only after Angular's long-term support for it has ended. The changelog announces it in the minor release before.
- **The package is built with the lowest supported Angular major** and published in partial compilation mode, which later Angular versions can link. The CI installs the packed package into a test app and builds and prerenders it with every supported major. A nightly run does the same with Angular's `next` prerelease; it does not block releases and opens an issue when it fails.
- **The previous StarNG major** gets critical and security fixes for six months after the next major is released, from a `1.x` branch.
- **Experimental Angular APIs** are not used in the package, so an Angular minor that changes them cannot break it. The watch list below names the ones StarNG will adopt when they are stable.

### Update Angular and StarNG

Update Angular first, then StarNG, one major at a time:

```bash
ng update @angular/core@23 @angular/cli@23 @angular/cdk@23
ng update @star-ng/ui
```

`ng update @star-ng/ui` runs the migrations of the StarNG release, if it has any, and lists what needs a manual change. Read the [changelog](CHANGELOG.md) of every StarNG version you skip. When StarNG has no release yet for a new Angular major, stay on the current Angular major: `ng update` refuses the peer conflict, and `--force` installs a combination that the CI has not tested.

### Angular API watch list

| Angular API                                     | Status in Angular 22.3   | What StarNG does with it when it is stable                                                                                                                                                  |
| ----------------------------------------------- | ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `debounced()`                                   | Experimental (22.0)      | Replaces the timers of the table `filterDelay`, the autocomplete `delay`, the editor source text and the virtual scroller `delay` ([#127](https://github.com/ramanacr/star-ng/issues/127)). |
| WebMCP tools (`provideExperimentalWebMcpTools`) | Experimental (22.0)      | Used by the docs site only; the package keeps the `@star-ng/mcp` server for coding agents.                                                                                                  |
| Router resources (`withRouterResources`)        | Developer preview (22.2) | Not applicable to the package: routing belongs to the app.                                                                                                                                  |

The docs page "Angular features" lists every Angular 17 to 22 feature and where the package uses it.

## Known limits

- Firefox and WebKit run the full suite in the nightly audit, not on each pull request; the required CI job runs the `@cross-browser` subset. No real Safari is tested ([#35](https://github.com/ramanacr/star-ng/issues/35)).
- In the official Firefox (162, driven over WebDriver BiDi), about 55 end-to-end tests crash the content process (signal 11): the opened-state accessibility scans, the page outline and a few others. It is a Firefox bug, and the trigger is the test tool, not the library: the crash needs a precise sequence of queries of Playwright's selector engine, which runs in an isolated script world. Playwright's own Firefox build of the same version (build 1586, Playwright 1.66) passes the full suite and blocks the nightly audit ([#245](https://github.com/ramanacr/star-ng/issues/245)). The tests are not skipped.
- In the official Firefox, Playwright drives the browser over WebDriver BiDi, which does not emulate reduced motion, forced colors or contrast, and handles pointer drags, window focus (so focus, blur and select-on-focus checks) and some scroll positions differently. Those tests fail there for the tool, not the library: the same tests pass in Playwright's Firefox build of the same version.
- The German and Spanish text packs have no native-speaker review.
- Real screen readers (NVDA, VoiceOver on macOS, Orca) run ten scenarios in CI, for ten controls ([#36](https://github.com/ramanacr/star-ng/issues/36)). The other controls are checked through the accessibility tree (`e2e/aria-snapshots.spec.ts`). JAWS, mobile screen readers and a review by daily screen-reader users are not covered; [`docs/screen-reader-test-script.md`](docs/screen-reader-test-script.md) is the script for a manual pass.
- The editor and the file upload do not protect your server. See [SECURITY.md](SECURITY.md).

## Community

Contributions are welcome and appreciated.

- Start with issues that have the label [help wanted](https://github.com/ramanacr/star-ng/labels/help%20wanted) or `good first issue`.
- Two requests are open now:
  - [Review of the German text pack by a native speaker](https://github.com/ramanacr/star-ng/issues/33)
  - [Review of the Spanish text pack by a native speaker](https://github.com/ramanacr/star-ng/issues/34)
- A manual pass with JAWS or a mobile screen reader is welcome too: follow [`docs/screen-reader-test-script.md`](docs/screen-reader-test-script.md) and open an issue with the results.
- Ask questions and share ideas in [GitHub Discussions](https://github.com/ramanacr/star-ng/discussions).
- Read [CONTRIBUTING.md](CONTRIBUTING.md) and [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) before you start.
- To support the project, [sponsor it on GitHub](https://github.com/sponsors/ramanacr).

## Trademarks

PrimeNG, Angular Material, Ignite UI, Kendo UI, Syncfusion, DevExtreme and AG Grid are trademarks of their respective owners. StarNG has no affiliation with these owners, and they do not endorse it. This README, the docs and the API comments name these products only to show which StarNG API does the same job.

## Third-party notices

[THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) lists the code that StarNG adapted from other projects and the licences of the third-party assets that the docs site bundles. The package contains this file.

## Links

- [Documentation site](https://ramanacr.github.io/star-ng/)
- [Changelog](CHANGELOG.md)
- [Contributing](CONTRIBUTING.md)
- [Releasing](RELEASING.md)
- [Security](SECURITY.md)
- [License (MIT)](LICENSE)
