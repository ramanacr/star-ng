// Guard of the theming tokens of the button, the field minimum width, the select button, the
// sizes of the overlays (popover, tooltip, toast, mention, command palette, menus, dropdown,
// calendar, color panel, dialog and drawer), the sizes of the controls (choice controls,
// avatar, badge, slider, rating, paginator, stepper, one-time code, speed dial, dock, scroll top,
// progress bar and table cells), the fade of the carousel, the disabled opacity of every control
// and the states of the items of the selection controls.
//
// Like the compact tokens (`compact-tokens.test.mjs`), these tokens are not declared on `:root`.
// Every rule that reads one carries the value that the control had before the token as the
// `var()` fallback, so a page that sets none of them looks as before, and a theme or a wrapper
// sets one to change a control. This test compiles the CSS and checks, for every token below,
// that
//
// 1. a rule reads it (a token that nothing reads is a dead token), and every read has a fallback
//    that is one of the values listed here (the look before the token);
// 2. no stylesheet declares it (a declared default would win over the per-control fallbacks);
// 3. the docs page of the control lists it;
// 4. no token of the same families is read in the CSS without being listed here, so a new token
//    cannot be added without a fallback check and a docs row.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import * as sass from 'sass';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const styles = join(root, 'projects/star-ng/styles');
const { css } = sass.compile(join(styles, 'star-ng.scss'));
const controls = join(root, 'projects/docs/src/app/controls');

/** token -> { fallbacks: the allowed `var()` fallbacks, page: the docs page that lists it } */
const TOKENS = {};

/** Adds the tokens of one family. */
function add(page, entries) {
  for (const [name, fallbacks] of Object.entries(entries)) {
    assert.ok(!(name in TOKENS), `${name} is listed twice`);
    TOKENS[name] = { fallbacks, page };
  }
}

// Button: a scale per size.
const SIZES = {
  sm: { block: '0.4rem', inline: '0.875rem', font: '0.75rem', box: '2rem' },
  md: { block: '0.55rem', inline: '1.15rem', font: '0.8125rem', box: '2.25rem' },
  lg: { block: '0.7rem', inline: '1.5rem', font: '0.9375rem', box: '2.5rem' },
};
for (const [size, v] of Object.entries(SIZES)) {
  add('button.page.ts', {
    // `auto`: the height of a button with text comes from its text; the icon box falls back to it.
    [`--star-button-height-${size}`]: ['auto', v.box],
    [`--star-button-padding-block-${size}`]: [v.block],
    [`--star-button-padding-inline-${size}`]: [v.inline],
    [`--star-button-gap-${size}`]: ['0.4rem'],
    [`--star-button-font-size-${size}`]: [v.font],
    [`--star-button-icon-box-${size}`]: [`var(--star-button-height-${size}, ${v.box})`],
    // 1.25em: a Phosphor icon (the base rule); inherit: any other icon, through a :where() rule.
    [`--star-button-icon-glyph-${size}`]: ['1.25em', 'inherit'],
  });
}

// Field minimum width: the select family (the class `.star-select` is on each host), the shared
// field token, the date and time pickers and the input of the autocomplete.
add('select.page.ts', {
  '--star-select-min-width': ['var(--star-field-min-width, 12rem)'],
  '--star-field-min-width': ['12rem', '11rem', '16rem', '9rem'],
});
add('date-picker.page.ts', {
  '--star-date-min-width': ['var(--star-field-min-width, 11rem)'],
  '--star-date-range-min-width': ['var(--star-field-min-width, 16rem)'],
});
add('time-picker.page.ts', { '--star-time-min-width': ['var(--star-field-min-width, 9rem)'] });
add('autocomplete.page.ts', { '--star-ac-input-min-width': ['6rem'] });

// Select button: a matching set for the segmented look and the pill look (`pill-` prefix).
const SB = '--star-select-button-';
const COUNT_SELECTED =
  'color-mix(in srgb, var(--star-select-button-pill-selected-color, var(--star-on-tone)) 85%, var(--star-select-button-pill-selected-bg, var(--star-primary-fill)))';
add('select-button.page.ts', {
  // Segmented look.
  [`${SB}track-bg`]: ['var(--star-surface-muted)'],
  [`${SB}track-border`]: ['1px solid var(--star-border)'],
  [`${SB}track-padding`]: ['0.25rem'],
  [`${SB}track-gap`]: ['0.25rem'],
  [`${SB}track-radius`]: ['var(--star-radius-pill)'],
  [`${SB}item-height`]: ['auto'],
  [`${SB}item-padding-block`]: ['0.5rem', '0.3rem'],
  [`${SB}item-padding-inline`]: ['1rem', '0.75rem'],
  [`${SB}item-radius`]: ['var(--star-radius-pill)'],
  [`${SB}item-color`]: ['var(--star-text-muted)'],
  // One font value per size: the weight, the size and the line height of the look before.
  [`${SB}item-font`]: [
    '600 14px/22px var(--star-font-sans)',
    '600 12px/22px var(--star-font-sans)',
  ],
  [`${SB}hover-bg`]: ['transparent'],
  [`${SB}hover-color`]: ['var(--star-text-strong)'],
  [`${SB}selected-bg`]: ['var(--star-surface)'],
  [`${SB}selected-color`]: ['var(--star-primary-text)'],
  [`${SB}selected-shadow`]: ['var(--star-shadow-sm)'],
  [`${SB}selected-disabled-bg`]: ['var(--star-sb-on-bg)'],
  [`${SB}selected-disabled-color`]: ['var(--star-sb-on-color)'],
  [`${SB}focus-ring`]: ['var(--star-focus-ring)'],
  // The selected-disabled tokens fall back to the resolved selected value of the bar.
  // Pill look: the old names are kept, the new ones fall back to them.
  [`${SB}pill-track-gap`]: ['var(--star-select-button-pill-gap, 0.5rem)'],
  [`${SB}pill-gap`]: ['0.5rem'],
  [`${SB}pill-item-height`]: ['auto'],
  [`${SB}pill-item-padding-block`]: ['0.375rem', '0.25rem'],
  [`${SB}pill-item-padding-inline`]: ['0.75rem', '0.625rem'],
  [`${SB}pill-item-radius`]: ['var(--star-select-button-pill-radius, var(--star-radius-pill))'],
  [`${SB}pill-radius`]: ['var(--star-radius-pill)'],
  [`${SB}pill-item-bg`]: ['var(--star-surface)'],
  [`${SB}pill-item-border`]: ['1px solid var(--star-border)'],
  [`${SB}pill-item-color`]: ['var(--star-text)'],
  [`${SB}pill-item-font`]: [
    '600 12.5px/16px var(--star-font-sans)',
    '600 12px/14px var(--star-font-sans)',
  ],
  [`${SB}pill-hover-bg`]: ['var(--star-surface-muted)'],
  [`${SB}pill-hover-color`]: ['var(--star-text-strong)'],
  [`${SB}pill-selected-bg`]: ['var(--star-primary-fill)'],
  [`${SB}pill-selected-color`]: ['var(--star-on-tone)'],
  [`${SB}pill-selected-shadow`]: ['none'],
  [`${SB}pill-selected-disabled-bg`]: ['var(--star-sb-on-bg)'],
  [`${SB}pill-selected-disabled-color`]: ['var(--star-sb-on-color)'],
  [`${SB}pill-focus-ring`]: ['var(--star-focus-ring-primary)'],
  // Both looks.
  [`${SB}item-gap`]: ['0.375rem'],
  [`${SB}disabled-opacity`]: ['var(--star-state-disabled-opacity, 0.5)'],
  [`${SB}count-color`]: ['var(--star-text-muted)'],
  [`${SB}count-selected-color`]: [COUNT_SELECTED],
});

// Overlay sizes: each overlay reads its width (or minimum, or maximum) from a token, so a theme
// or a wrapper sizes it without targeting internal classes. The fallback is the size before.
add('popover.page.ts', {
  '--star-popover-width': ['auto', '24rem'],
  '--star-popover-max-width': ['min(var(--star-popover-width, 24rem), 100vw - 2rem)'],
  '--star-popover-max-height': ['none'],
  '--star-popover-padding': ['1rem'],
  '--star-popover-overflow': ['visible'],
});
add('tooltip.page.ts', { '--star-tooltip-max-width': ['18rem'] });
add('toast.page.ts', { '--star-toast-width': ['24rem'] });
add('mention.page.ts', {
  '--star-mention-min-width': ['12rem'],
  '--star-mention-max-width': ['22rem'],
});
add('command-palette.page.ts', { '--star-command-palette-width': ['36rem'] });
add('menu.page.ts', { '--star-menu-min-width': ['12rem'] });
add('mega-menu.page.ts', { '--star-mega-menu-max-width': ['56rem'] });
add('dropdown.page.ts', { '--star-dropdown-min-width': ['10rem'] });
add('calendar.page.ts', {
  '--star-calendar-width': ['18.5rem'],
  '--star-calendar-day-size': ['2.25rem'],
});
add('color-picker.page.ts', { '--star-color-panel-width': ['15rem'] });
add('dialog.page.ts', {
  '--star-dialog-width-sm': ['26rem'],
  '--star-dialog-width-md': ['32rem'],
  '--star-dialog-width-lg': ['48rem'],
  '--star-dialog-width-xl': ['64rem'],
});
add('drawer.page.ts', { '--star-drawer-size': ['28rem'] });

// Control sizes: the boxes of the choice controls, avatar, badge, slider, rating, paginator,
// stepper, one-time code, speed dial, dock, scroll top, progress bar and the table cells. Each size
// of a control (sm, md, lg, xl) has its own token; the fallback is the size before the token.
const PER_SIZE = (page, prefix, values) => {
  const entries = {};
  for (const [size, value] of Object.entries(values)) entries[`${prefix}-${size}`] = [value];
  add(page, entries);
};
PER_SIZE('checkbox.page.ts', '--star-checkbox-box', { md: '1.25rem', sm: '1rem' });
PER_SIZE('checkbox.page.ts', '--star-checkbox-icon', { md: '0.8rem', sm: '0.65rem' });
PER_SIZE('radio.page.ts', '--star-radio-box', { md: '1.25rem', sm: '1rem' });
PER_SIZE('radio.page.ts', '--star-radio-checked-border', { md: '6px', sm: '5px' });
PER_SIZE('toggle-switch.page.ts', '--star-switch-track-width', { md: '2.5rem', sm: '2rem' });
PER_SIZE('toggle-switch.page.ts', '--star-switch-track-height', { md: '1.5rem', sm: '1.25rem' });
PER_SIZE('toggle-switch.page.ts', '--star-switch-thumb', { md: '1.0625rem', sm: '0.8125rem' });
PER_SIZE('avatar.page.ts', '--star-avatar-size', {
  sm: '2rem',
  md: '2.5rem',
  lg: '3rem',
  xl: '4rem',
});
PER_SIZE('avatar.page.ts', '--star-avatar-font-size', {
  sm: '0.75rem',
  md: '0.875rem',
  lg: '1rem',
  xl: '1.25rem',
});
PER_SIZE('badge.page.ts', '--star-badge-size', { sm: '1.125rem', md: '1.375rem', lg: '1.75rem' });
PER_SIZE('badge.page.ts', '--star-badge-font-size', { sm: '10px', md: '11px', lg: '13px' });
add('badge.page.ts', { '--star-badge-dot-size': ['0.5rem'] });
add('slider.page.ts', {
  '--star-slider-track-size': ['0.375rem'],
  '--star-slider-thumb-size': ['1.25rem'],
});
add('rating.page.ts', {
  '--star-rating-star-size': ['1.75rem'],
  '--star-rating-icon-size': ['1.375rem'],
});
add('paginator.page.ts', { '--star-paginator-button-size': ['2.25rem'] });
add('stepper.page.ts', {
  '--star-stepper-number-size': ['2rem'],
  '--star-stepper-number-font-size': ['13px'],
});
add('input-otp.page.ts', {
  '--star-otp-box-width': ['2.75rem'],
  '--star-otp-box-height': ['3.25rem'],
  '--star-otp-font-size': ['1.25rem'],
});
PER_SIZE('speed-dial.page.ts', '--star-speed-dial-button-size', { md: '3rem', sm: '2.25rem' });
PER_SIZE('speed-dial.page.ts', '--star-speed-dial-icon-size', { md: '1.25rem', sm: '1rem' });
add('speed-dial.page.ts', { '--star-speed-dial-action-size': ['2.25rem'] });
add('dock.page.ts', { '--star-dock-item-size': ['2.75rem'], '--star-dock-icon-size': ['1.25rem'] });
add('scroll-top.page.ts', { '--star-scroll-top-size': ['2.75rem'] });
PER_SIZE('progress-bar.page.ts', '--star-progress-bar-height', { md: '0.5rem', sm: '0.25rem' });
PER_SIZE('table.page.ts', '--star-table-cell-padding-block', { md: '0.875rem', sm: '0.5rem' });
PER_SIZE('table.page.ts', '--star-table-cell-padding-inline', { md: '1rem', sm: '0.75rem' });

// Disabled opacity (#215): one default for every control. Each control reads its own token, then
// the shared one, then 0.5; the shared one is listed on the theming guide.
const DISABLED = {
  accordion: 'accordion',
  'bottom-nav': 'bottom-nav',
  button: 'button',
  chat: 'chat',
  chip: 'chip',
  'chips-area': 'chip',
  'tree-table': 'tree-table',
  date: 'date-picker',
  calendar: 'calendar',
  time: 'time-picker',
  diagram: 'diagram',
  editor: 'editor',
  input: 'field',
  'file-manager': 'file-manager',
  'file-upload': 'file-upload',
  gauge: 'gauge',
  otp: 'input-otp',
  'input-number': 'input-number',
  knob: 'knob',
  color: 'color-picker',
  list: 'list',
  listbox: 'listbox',
  galleria: 'galleria',
  menu: 'menu',
  'panel-menu': 'panel-menu',
  paginator: 'paginator',
  'query-builder': 'query-builder',
  ribbon: 'ribbon',
  'toggle-button': 'select-button',
  select: 'select',
  'signature-pad': 'signature-pad',
  slider: 'slider',
  stepper: 'stepper',
  table: 'table',
  tabs: 'tabs',
  tree: 'tree',
  'speed-dial': 'speed-dial',
  checkbox: 'checkbox',
  radio: 'radio',
  switch: 'toggle-switch',
  'order-list': 'order-list',
  'pick-list': 'pick-list',
  timer: 'timer',
};
for (const [control, page] of Object.entries(DISABLED)) {
  add(`${page}.page.ts`, {
    [`--star-${control}-disabled-opacity`]: ['var(--star-state-disabled-opacity, 0.5)'],
  });
}
add('../guides/theming.guide.ts', { '--star-state-disabled-opacity': ['0.5'] });

// States of the items of the selection controls (#216): `--star-<control>-<part>-<state>-<property>`,
// then the shared `--star-state-<state>-<property>` (not for the tabs and the menu bar color,
// which mark the state with a color only), then the value before.
add('listbox.page.ts', {
  '--star-listbox-option-hover-bg': ['var(--star-state-hover-bg, var(--star-surface-muted))'],
  '--star-listbox-option-selected-bg': ['var(--star-state-selected-bg, var(--star-primary-soft))'],
  '--star-listbox-option-selected-color': [
    'var(--star-state-selected-color, var(--star-primary-text))',
  ],
});
add('tree.page.ts', {
  '--star-tree-item-hover-bg': ['var(--star-state-hover-bg, var(--star-surface-muted))'],
  '--star-tree-item-selected-bg': ['var(--star-state-selected-bg, var(--star-primary-soft))'],
  '--star-tree-item-selected-color': ['var(--star-state-selected-color, var(--star-primary-text))'],
  '--star-tree-item-focus-ring': ['inset 0 0 0 2px var(--star-accent)'],
});
add('menu.page.ts', {
  '--star-menu-item-hover-bg': ['var(--star-state-hover-bg, var(--star-surface-muted))'],
  '--star-menu-item-focus-ring': ['inset 0 0 0 2px var(--star-accent)'],
});
add('menubar.page.ts', {
  '--star-menubar-item-hover-bg': ['var(--star-state-hover-bg, var(--star-surface-muted))'],
  '--star-menubar-item-selected-color': ['var(--star-primary-text)'],
  '--star-menubar-item-focus-ring': ['inset 0 0 0 2px var(--star-accent)'],
});
add('panel-menu.page.ts', {
  '--star-panel-menu-item-hover-bg': ['var(--star-state-hover-bg, var(--star-surface-muted))'],
  '--star-panel-menu-item-selected-bg': ['var(--star-state-selected-bg, var(--star-primary-soft))'],
  '--star-panel-menu-item-selected-color': [
    'var(--star-state-selected-color, var(--star-text-strong))',
  ],
});
add('table.page.ts', {
  '--star-table-row-hover-bg': ['var(--star-state-hover-bg, var(--star-surface-muted))'],
  '--star-table-row-selected-bg': ['var(--star-state-selected-bg, var(--star-primary-soft))'],
});
add('calendar.page.ts', {
  '--star-calendar-day-hover-bg': ['var(--star-state-hover-bg, var(--star-surface-muted))'],
  '--star-calendar-day-selected-bg': ['var(--star-state-selected-bg, var(--star-primary-fill))'],
  '--star-calendar-day-selected-color': ['var(--star-state-selected-color, var(--star-on-tone))'],
  '--star-calendar-day-focus-ring': ['var(--star-focus-ring)'],
});
add('paginator.page.ts', {
  '--star-paginator-button-hover-bg': ['var(--star-state-hover-bg, var(--star-surface-muted))'],
  '--star-paginator-button-selected-bg': [
    'var(--star-state-selected-bg, var(--star-primary-fill))',
  ],
  '--star-paginator-button-selected-color': [
    'var(--star-state-selected-color, var(--star-on-tone))',
  ],
  '--star-paginator-button-selected-hover-bg': ['var(--star-primary-hover)'],
  '--star-paginator-button-focus-ring': ['var(--star-focus-ring)'],
});
add('tabs.page.ts', {
  '--star-tabs-tab-hover-color': ['var(--star-text-strong)'],
  '--star-tabs-tab-selected-color': ['var(--star-primary-text)'],
  '--star-tabs-tab-selected-indicator': ['var(--star-primary)'],
  '--star-tabs-tab-selected-bg': ['var(--star-surface)'],
  '--star-tabs-tab-focus-color': ['var(--star-accent)'],
});
add('../guides/theming.guide.ts', {
  '--star-state-hover-bg': ['var(--star-surface-muted)'],
  '--star-state-selected-bg': ['var(--star-primary-soft)', 'var(--star-primary-fill)'],
  '--star-state-selected-color': [
    'var(--star-primary-text)',
    'var(--star-text-strong)',
    'var(--star-on-tone)',
  ],
});

// Pressed (#214): the `active` state over the shared `--star-state-active-*` tokens.
add('button.page.ts', { '--star-button-active-scale': ['var(--star-state-active-scale, 0.97)'] });
add('select-button.page.ts', {
  '--star-select-button-active-bg': ['var(--star-state-active-bg, var(--star-border))'],
});
add('select-button.page.ts', {
  '--star-select-button-pill-active-bg': ['var(--star-state-active-bg, var(--star-border))'],
});
add('select-button.page.ts', {
  '--star-toggle-button-active-bg': ['var(--star-state-active-bg, var(--star-surface-muted))'],
});
add('menu.page.ts', {
  '--star-menu-item-active-bg': ['var(--star-state-active-bg, var(--star-border))'],
});
add('menubar.page.ts', {
  '--star-menubar-item-active-bg': ['var(--star-state-active-bg, var(--star-border))'],
});
add('panel-menu.page.ts', {
  '--star-panel-menu-item-active-bg': ['var(--star-state-active-bg, var(--star-border))'],
});
add('listbox.page.ts', {
  '--star-listbox-option-active-bg': ['var(--star-state-active-bg, var(--star-border))'],
});
add('tree.page.ts', {
  '--star-tree-item-active-bg': ['var(--star-state-active-bg, var(--star-border))'],
});
add('paginator.page.ts', {
  '--star-paginator-button-active-bg': ['var(--star-state-active-bg, var(--star-border))'],
});
add('calendar.page.ts', {
  '--star-calendar-day-active-bg': ['var(--star-state-active-bg, var(--star-border))'],
});
add('tabs.page.ts', {
  '--star-tabs-tab-active-bg': ['var(--star-state-active-bg, var(--star-surface-muted))'],
});
add('chip.page.ts', {
  '--star-chip-active-bg': [
    'var(--star-state-active-bg, color-mix(in srgb, currentColor 12%, transparent))',
  ],
});
add('../guides/theming.guide.ts', {
  '--star-state-active-bg': [
    'var(--star-border)',
    'var(--star-surface-muted)',
    'color-mix(in srgb, currentColor 12%, transparent)',
  ],
  '--star-state-active-scale': ['0.97'],
});

// Carousel: the fade duration (a token), the cell of a slide in a fade carousel (set on each
// slide by the component; the fallback is the first cell), and the progress dashes (the fill is
// set on each dash by the component).
add('carousel.page.ts', {
  '--star-carousel-fade-duration': ['var(--star-duration-slow)'],
  '--star-carousel-slot': ['1'],
  '--star-carousel-dash-width': ['1.5rem'],
  '--star-carousel-dash-height': ['0.25rem'],
  '--star-carousel-dash-gap': ['0.375rem'],
  '--star-carousel-dash-radius': ['var(--star-radius-pill)'],
  '--star-carousel-dash-track': ['var(--star-border-strong)'],
  '--star-carousel-dash-color': ['var(--star-primary)'],
  '--star-carousel-dash-fill': ['0'],
});

/** Families: a token of these in the CSS must be listed above. */
const FAMILIES = [
  /^--star-button-(height|padding-block|padding-inline|gap|font-size|icon-)/,
  /^--star-(select|field|date|date-range|time|ac-input)-min-width$/,
  /^--star-select-button-/,
  /^--star-popover-(width|max-width|max-height|padding)$/,
  /^--star-(tooltip|toast|mention|command-palette|menu|mega-menu|dropdown|calendar|color-panel)-(min-|max-)?width$/,
  /^--star-calendar-day-size$/,
  /^--star-dialog-width-/,
  /^--star-drawer-size$/,
  /^--star-(checkbox|radio|switch|avatar|badge|speed-dial|progress-bar)-[a-z-]*(size|box|icon|border|track|thumb|height)/,
  /^--star-(slider|rating|paginator|stepper|otp|dock|scroll-top)-[a-z-]*(size|width|height)$/,
  /^--star-table-cell-/,
  /-disabled-opacity$/,
  /^--star-(button|toggle-button|chip)-active-/,
  /^--star-(listbox-option|tree-item|menu-item|menubar-item|panel-menu-item|table-row|calendar-day|paginator-button|tabs-tab)-(hover|selected|focus|active)/,
  /^--star-state-/,
  /^--star-carousel-/,
];

/** The text between the parentheses that start at `open` (the index of the `(`). */
function group(text, open) {
  let depth = 0;
  for (let i = open; i < text.length; i++) {
    if (text[i] === '(') depth++;
    if (text[i] === ')' && --depth === 0) return text.slice(open + 1, i);
  }
  throw new Error('unbalanced parentheses');
}

/** Every `var(--star-...)` read of the CSS: `{ name, fallback }`, `fallback` is `null` when none. */
function reads(text) {
  const found = [];
  for (const match of text.matchAll(/var(?=\(\s*--star-)/g)) {
    const inner = group(text, match.index + 3).trim();
    const comma = inner.indexOf(',');
    const name = (comma < 0 ? inner : inner.slice(0, comma)).trim();
    const fallback =
      comma < 0
        ? null
        : inner
            .slice(comma + 1)
            .trim()
            .replace(/\s+/g, ' ');
    found.push({ name, fallback });
  }
  return found;
}

const all = reads(css);

test('every read of a theming token has the fallback of the old look', () => {
  for (const [name, { fallbacks }] of Object.entries(TOKENS)) {
    const own = all.filter((item) => item.name === name);
    assert.ok(own.length > 0, `no rule reads ${name}`);
    for (const { fallback } of own) {
      assert.notEqual(fallback, null, `${name} is read without a fallback`);
      assert.ok(
        fallbacks.includes(fallback),
        `${name} has the fallback ${fallback}, expected one of ${fallbacks.join(' | ')}`,
      );
    }
  }
});

test('no stylesheet declares a theming token', () => {
  for (const name of Object.keys(TOKENS)) {
    assert.doesNotMatch(css, new RegExp(`${name}\\s*:`), `${name} is declared in a stylesheet`);
  }
});

test('no token of a theming family is read without being listed', () => {
  const unknown = [...new Set(all.map((item) => item.name))].filter(
    (name) => FAMILIES.some((family) => family.test(name)) && !(name in TOKENS),
  );
  assert.deepEqual(unknown, [], `unlisted tokens: ${unknown.join(', ')}`);
});

test('the docs page of each control lists every token', () => {
  for (const [name, { page }] of Object.entries(TOKENS)) {
    const source = readFileSync(join(controls, page), 'utf8');
    assert.match(source, new RegExp(`name: '${name}'`), `${name} is not on ${page}`);
  }
});

test('the select button has a pill token for every token of the segmented look', () => {
  const paired = [
    'track-gap',
    'item-height',
    'item-padding-block',
    'item-padding-inline',
    'item-radius',
    'item-color',
    'item-font',
    'hover-bg',
    'hover-color',
    'selected-bg',
    'selected-color',
    'selected-shadow',
    'selected-disabled-bg',
    'selected-disabled-color',
    'focus-ring',
    'active-bg',
  ];
  for (const name of paired) {
    assert.ok(`${SB}${name}` in TOKENS, `${SB}${name} is not a token`);
    assert.ok(`${SB}pill-${name}` in TOKENS, `${SB}pill-${name} is missing`);
  }
});

test('the select button tokens of an item are read only by the segmented bar and the pill look', () => {
  // The toggle button has the class of the item but not the bar, so a token that a page sets for
  // the select button must not restyle it.
  const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)];
  const own = /--star-select-button-(item-(?!gap)|hover-|selected-|focus-ring|pill-)/;
  let found = 0;
  for (const [, selector, body] of rules) {
    if (!own.test(body)) continue;
    found++;
    assert.match(
      selector,
      /star-select-button--pills|:where\(:not\(\.star-select-button--pills\)\)/,
      `a rule of ${selector.trim()} reads an item token and may reach the toggle button`,
    );
  }
  assert.ok(found >= 3, `only ${found} rules read the item tokens`);
});
