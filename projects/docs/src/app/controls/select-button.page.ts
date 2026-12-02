import { ChangeDetectionStrategy, Component, signal, ViewEncapsulation } from '@angular/core';
import { StarIconTemplate } from '@star-ng/ui/core';
import {
  StarSelectButton,
  StarToggleButton,
  StarToggleButtonContentTemplate,
} from '@star-ng/ui/select-button';
import { DOCS, DocsRow } from '../shared/docs';

interface ThemingToken {
  readonly name: string;
  readonly default: string;
  readonly description: string;
}

interface Filter {
  readonly label: string;
  readonly value: string;
  readonly count?: number;
}

interface View {
  readonly id: string;
  readonly label: string;
  readonly icon: string;
}

@Component({
  encapsulation: ViewEncapsulation.None,
  styleUrl: './select-button.page.scss',
  selector: 'docs-select-button-page',
  imports: [
    DOCS,
    StarSelectButton,
    StarToggleButton,
    StarToggleButtonContentTemplate,
    StarIconTemplate,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <docs-page
      heading="Select button and toggle button"
      lead="star-select-button is a segmented choice: a radio group in single mode, a group of toggles in multiple mode. star-toggle-button is one pressed / not pressed button."
      importFrom="import { StarSelectButton, StarToggleButton } from '@star-ng/ui/select-button';"
    >
      <docs-example heading="Single choice" source="select-button/single">
        <star-select-button
          [options]="['Day', 'Week', 'Month']"
          [(value)]="period"
          ariaLabel="Period"
        />
        <p class="docs-output" role="status">Period: {{ period() }}</p>
      </docs-example>

      <docs-example
        heading="Objects with icons"
        source="select-button/objects"
        [script]="objectsScript"
        note="optionLabel, optionValue and optionIcon take a property name or a function."
      >
        <star-select-button
          [options]="views"
          optionLabel="label"
          optionValue="id"
          optionIcon="icon"
          [(value)]="view"
          [allowEmpty]="false"
          ariaLabel="View"
        />
      </docs-example>

      <docs-example heading="Multiple and small" source="select-button/multiple">
        <star-select-button
          [options]="['Bold', 'Italic', 'Underline']"
          [(value)]="styles"
          multiple
          size="sm"
          ariaLabel="Text style"
        />
        <p class="docs-output" role="status">{{ stylesText() }}</p>
      </docs-example>

      <docs-example
        heading="Pills with counts"
        source="select-button/pills"
        [script]="pillsScript"
        note="look pills shows the options as separate filter chips; the selected one takes the primary fill. optionCount names the count of each option: it comes after the label and is part of its accessible name (Open, 3). A missing count shows nothing; 0 is shown. optionCount works with the segmented look too."
      >
        <star-select-button
          look="pills"
          [options]="filters"
          optionLabel="label"
          optionValue="value"
          optionCount="count"
          [(value)]="filter"
          [allowEmpty]="false"
          ariaLabel="Order status"
        />
        <p class="docs-output" role="status">Status: {{ filter() || 'All' }}</p>
      </docs-example>

      <docs-example
        heading="Pills that wrap"
        source="select-button/pills-wrap"
        note="In a narrow container the pills wrap onto more lines. size sm makes them smaller."
      >
        <div style="max-width: 15rem">
          <star-select-button
            look="pills"
            [options]="filters"
            optionLabel="label"
            optionValue="value"
            optionCount="count"
            [(value)]="narrowFilter"
            [allowEmpty]="false"
            ariaLabel="Order status, narrow"
          />
        </div>
        <star-select-button
          look="pills"
          size="sm"
          [options]="['Day', 'Week', 'Month', 'Quarter', 'Year']"
          [(value)]="range"
          ariaLabel="Range"
        />
      </docs-example>

      <docs-example heading="Toggle button" source="select-button/toggle">
        <star-toggle-button
          [(checked)]="pinned"
          onLabel="Pinned"
          offLabel="Pin"
          onIcon="ph-fill ph-push-pin"
          offIcon="ph-bold ph-push-pin"
        />
        <star-toggle-button [checked]="true" disabled onLabel="Locked" offLabel="Lock" />
      </docs-example>

      <h2>Theming tokens</h2>
      <p>
        The segmented look and the pill look have a matching set of tokens: a track (the segmented
        look only), an item, hover, selected, selected and disabled, focus and disabled. The names
        of the pill look have the prefix <code>pill-</code> (the first names <code>pill-gap</code>,
        <code>pill-radius</code>, <code>pill-selected-bg</code> and
        <code>pill-selected-color</code> are kept). The library declares none of them: every rule
        carries the value in the table as the fallback, so a page that sets nothing looks as before.
        Set them on <code>star-select-button</code>, on a wrapper or on <code>:root</code>. The
        hover fill is never applied to the selected item, and in forced colors the selected item has
        the system highlight and a frame, so it does not depend on color alone.
      </p>
      <docs-example
        heading="Filled selected item"
        source="select-button/filled"
        note="A white track with a strong border, 28px items and a chosen item in the inverse color. Hover tints only the items that are not chosen. allowEmpty lets a click on the chosen item clear the answer."
      >
        <star-select-button
          size="sm"
          [options]="['Yes', 'No', 'Unknown']"
          [(value)]="answer"
          allowEmpty
          ariaLabel="Answer"
          style="
            --star-select-button-track-bg: var(--star-surface);
            --star-select-button-track-border: 1px solid var(--star-border-strong);
            --star-select-button-track-padding: 2px;
            --star-select-button-item-height: 28px;
            --star-select-button-item-padding-inline: 14px;
            --star-select-button-item-font: 600 12.5px/1 var(--star-font-sans);
            --star-select-button-selected-bg: var(--star-text-strong);
            --star-select-button-selected-color: var(--star-surface);
            --star-select-button-selected-shadow: none;
            --star-select-button-hover-bg: var(--star-surface-muted);
          "
        />
        <p class="docs-output" role="status">Answer: {{ answer() ?? 'none' }}</p>
      </docs-example>
      <div class="docs-table-wrap">
        <table class="docs-table">
          <caption>
            Select button theming tokens
          </caption>
          <thead>
            <tr>
              <th scope="col">Token</th>
              <th scope="col">Default</th>
              <th scope="col">Description</th>
            </tr>
          </thead>
          <tbody>
            @for (row of themingTokens; track row.name) {
              <tr>
                <th scope="row">
                  <code>{{ row.name }}</code>
                </th>
                <td>{{ row.default }}</td>
                <td>{{ row.description }}</td>
              </tr>
            }
          </tbody>
        </table>
      </div>

      <h2>Right-to-left</h2>
      <p>
        With <code>dir="rtl"</code> the first option is on the right. Arrow left selects the next
        option and Arrow right the previous one. See the Right-to-left guide.
      </p>

      <docs-example
        heading="Toggle button icons and content"
        source="select-button/toggle-icons"
        note="starIcon on and off replace the icons of the toggle button, and iconPos end puts them after the label. starToggleButtonContent replaces the whole content; its context is the pressed state."
      >
        <div class="docs-row">
          <star-toggle-button [(checked)]="pinToggle" onLabel="Pinned" offLabel="Pin" iconPos="end">
            <ng-template starIcon="on"><i class="ph-fill ph-push-pin"></i></ng-template>
            <ng-template starIcon="off"><i class="ph-bold ph-push-pin"></i></ng-template>
          </star-toggle-button>
          <star-toggle-button [(checked)]="muted">
            <ng-template starToggleButtonContent let-checked>
              <i [class]="checked ? 'ph-bold ph-speaker-x' : 'ph-bold ph-speaker-high'"></i>
              {{ checked ? 'Muted' : 'Sound on' }}
            </ng-template>
          </star-toggle-button>
        </div>
      </docs-example>

      <docs-api
        [of]="['StarSelectButton', 'StarToggleButton']"
        [cssVars]="cssVars"
        [keyboard]="keyboard"
      />
    </docs-page>
  `,
})
export class SelectButtonPage {
  protected readonly pinToggle = signal(false);
  protected readonly muted = signal(false);
  protected readonly period = signal<string | readonly string[] | null>('Week');
  protected readonly views: readonly View[] = [
    { id: 'list', label: 'List', icon: 'ph-bold ph-list' },
    { id: 'grid', label: 'Grid', icon: 'ph-bold ph-squares-four' },
    { id: 'map', label: 'Map', icon: 'ph-bold ph-map-trifold' },
  ];
  protected readonly view = signal<string | readonly string[] | null>('grid');
  protected readonly filters: readonly Filter[] = [
    { label: 'All', value: '' },
    { label: 'Open', value: 'open', count: 3 },
    { label: 'Shipped', value: 'shipped', count: 12 },
    { label: 'Returned', value: 'returned', count: 0 },
    { label: 'Archived', value: 'archived' },
  ];
  protected readonly filter = signal<string | readonly string[] | null>('');
  protected readonly narrowFilter = signal<string | readonly string[] | null>('open');
  protected readonly range = signal<string | readonly string[] | null>('Week');
  protected readonly styles = signal<string | readonly string[] | null>(['Bold']);
  protected readonly pinned = signal(false);
  protected readonly answer = signal<string | readonly string[] | null>('Yes');

  protected stylesText(): string {
    const value = this.styles();
    return Array.isArray(value) && value.length ? value.join(', ') : '(none)';
  }

  protected readonly objectsScript = `readonly views = [
  { id: 'list', label: 'List', icon: 'ph-bold ph-list' },
  { id: 'grid', label: 'Grid', icon: 'ph-bold ph-squares-four' },
  { id: 'map', label: 'Map', icon: 'ph-bold ph-map-trifold' },
];
readonly view = signal<string | readonly string[] | null>('grid');`;

  protected readonly pillsScript = `readonly filters = [
  { label: 'All', value: '' },
  { label: 'Open', value: 'open', count: 3 },
  { label: 'Shipped', value: 'shipped', count: 12 },
  { label: 'Returned', value: 'returned', count: 0 },
  { label: 'Archived', value: 'archived' },
];
readonly filter = signal<string | readonly string[] | null>('');`;

  protected readonly themingTokens: readonly ThemingToken[] = [
    {
      name: '--star-select-button-track-bg',
      default: '--star-surface-muted',
      description: 'Segmented look: fill of the track.',
    },
    {
      name: '--star-select-button-track-border',
      default: '1px solid --star-border',
      description:
        'Segmented look: border of the track (a border value; an invalid control still draws --star-danger).',
    },
    {
      name: '--star-select-button-track-padding',
      default: '0.25rem',
      description: 'Segmented look: space between the track and the items.',
    },
    {
      name: '--star-select-button-track-gap',
      default: '0.25rem',
      description: 'Segmented look: space between the items.',
    },
    {
      name: '--star-select-button-track-radius',
      default: '--star-radius-pill',
      description: 'Segmented look: corner radius of the track.',
    },
    {
      name: '--star-select-button-item-height',
      default: 'auto (from the text)',
      description: 'Segmented look: height of an item. The text stays centred.',
    },
    {
      name: '--star-select-button-item-padding-block',
      default: '0.5rem (small 0.3rem)',
      description: 'Segmented look: block padding of an item.',
    },
    {
      name: '--star-select-button-item-padding-inline',
      default: '1rem (small 0.75rem)',
      description: 'Segmented look: inline padding of an item.',
    },
    {
      name: '--star-select-button-item-radius',
      default: '--star-radius-pill',
      description: 'Segmented look: corner radius of an item.',
    },
    {
      name: '--star-select-button-item-color',
      default: '--star-text-muted',
      description: 'Segmented look: text of an item.',
    },
    {
      name: '--star-select-button-item-font',
      default: '600 14px/22px --star-font-sans (small 12px)',
      description:
        'Segmented look: font of an item, one font value that has the weight, size, line height and family. Unstyled mode: the weight of 600 is no longer applied when the font is unset.',
    },
    {
      name: '--star-select-button-hover-bg',
      default: 'transparent',
      description:
        'Segmented look: fill of an item under the pointer. Not applied to the selected item.',
    },
    {
      name: '--star-select-button-hover-color',
      default: '--star-text-strong',
      description:
        'Segmented look: text of an item under the pointer. Not applied to the selected item.',
    },
    {
      name: '--star-select-button-selected-bg',
      default: '--star-surface',
      description: 'Segmented look: fill of the selected item.',
    },
    {
      name: '--star-select-button-selected-color',
      default: '--star-primary-text',
      description: 'Segmented look: text of the selected item.',
    },
    {
      name: '--star-select-button-selected-shadow',
      default: '--star-shadow-sm',
      description: 'Segmented look: shadow of the selected item.',
    },
    {
      name: '--star-select-button-selected-disabled-bg',
      default: 'selected-bg',
      description: 'Segmented look: fill of a selected item that is disabled.',
    },
    {
      name: '--star-select-button-selected-disabled-color',
      default: 'selected-color',
      description: 'Segmented look: text of a selected item that is disabled.',
    },
    {
      name: '--star-select-button-focus-ring',
      default: '--star-focus-ring',
      description: 'Segmented look: shadow of the item that has the keyboard focus.',
    },
    {
      name: '--star-select-button-pill-track-gap',
      default: 'pill-gap, else 0.5rem',
      description:
        'Pill look: space between the pills (the name in the scheme of the segmented look).',
    },
    {
      name: '--star-select-button-pill-gap',
      default: '0.5rem',
      description: 'Pill look: space between the pills (the first name, kept).',
    },
    {
      name: '--star-select-button-pill-item-height',
      default: 'auto (from the text)',
      description: 'Pill look: height of a pill. The text stays centred.',
    },
    {
      name: '--star-select-button-pill-item-padding-block',
      default: '0.375rem (small 0.25rem)',
      description: 'Pill look: block padding of a pill.',
    },
    {
      name: '--star-select-button-pill-item-padding-inline',
      default: '0.75rem (small 0.625rem)',
      description: 'Pill look: inline padding of a pill.',
    },
    {
      name: '--star-select-button-pill-item-radius',
      default: 'pill-radius, else --star-radius-pill',
      description:
        'Pill look: corner radius of a pill (the name in the scheme of the segmented look).',
    },
    {
      name: '--star-select-button-pill-radius',
      default: '--star-radius-pill',
      description: 'Pill look: corner radius of a pill (the first name, kept).',
    },
    {
      name: '--star-select-button-pill-item-bg',
      default: '--star-surface',
      description: 'Pill look: fill of a pill that is not selected.',
    },
    {
      name: '--star-select-button-pill-item-border',
      default: '1px solid --star-border',
      description: 'Pill look: border of a pill that is not selected (a border value).',
    },
    {
      name: '--star-select-button-pill-item-color',
      default: '--star-text',
      description: 'Pill look: text of a pill that is not selected.',
    },
    {
      name: '--star-select-button-pill-item-font',
      default: '600 12.5px/16px --star-font-sans (small 12px/14px)',
      description: 'Pill look: font of a pill, one font value.',
    },
    {
      name: '--star-select-button-pill-hover-bg',
      default: '--star-surface-muted',
      description: 'Pill look: fill of a pill under the pointer.',
    },
    {
      name: '--star-select-button-pill-hover-color',
      default: '--star-text-strong',
      description: 'Pill look: text of a pill under the pointer.',
    },
    {
      name: '--star-select-button-pill-selected-bg',
      default: '--star-primary-fill',
      description: 'Pill look: fill and border of the selected pill.',
    },
    {
      name: '--star-select-button-pill-selected-color',
      default: '--star-on-tone',
      description: 'Pill look: text of the selected pill.',
    },
    {
      name: '--star-select-button-pill-selected-shadow',
      default: 'none',
      description: 'Pill look: shadow of the selected pill.',
    },
    {
      name: '--star-select-button-pill-selected-disabled-bg',
      default: 'pill-selected-bg',
      description: 'Pill look: fill and border of a selected pill that is disabled.',
    },
    {
      name: '--star-select-button-pill-selected-disabled-color',
      default: 'pill-selected-color',
      description: 'Pill look: text of a selected pill that is disabled.',
    },
    {
      name: '--star-select-button-pill-focus-ring',
      default: '--star-focus-ring-primary',
      description: 'Pill look: shadow of the pill that has the keyboard focus.',
    },
    {
      name: '--star-select-button-item-gap',
      default: '0.375rem',
      description: 'Both looks: space between the icon, the text and the count of an item.',
    },
    {
      name: '--star-select-button-disabled-opacity',
      default: '--star-state-disabled-opacity, else 0.5',
      description: 'Both looks: opacity of a disabled item.',
    },
    {
      name: '--star-select-button-count-color',
      default: '--star-text-muted',
      description: 'Both looks: color of the count (optionCount).',
    },
    {
      name: '--star-select-button-count-selected-color',
      default: '85% of the selected text color over the fill',
      description: 'Both looks: color of the count on the selected pill.',
    },
  ];
  protected readonly cssVars: readonly DocsRow[] = [
    { name: '--star-surface-muted', description: 'Ground of the segmented control.' },
    { name: '--star-surface', description: 'Fill of a selected segment.' },
    { name: '--star-primary', description: 'Text color of a selected segment.' },
    { name: '--star-primary-soft', description: 'Fill of a pressed toggle button.' },
    {
      name: '--star-toggle-button-disabled-opacity',
      description:
        'Opacity of a disabled toggle button (star-toggle-button). Default --star-state-disabled-opacity, else 0.5.',
    },
    {
      name: '--star-select-button-active-bg',
      description:
        'Segmented look: fill of a pressed item (not the selected one). Default --star-state-active-bg, else --star-border.',
    },
    {
      name: '--star-select-button-pill-active-bg',
      description:
        'Pill look: fill of a pressed pill (not the selected one). Default --star-state-active-bg, else --star-border.',
    },
    {
      name: '--star-toggle-button-active-bg',
      description:
        'Fill of a pressed toggle button (not one that is on). Default --star-state-active-bg, else --star-surface-muted.',
    },
  ];
  protected readonly keyboard: readonly DocsRow[] = [
    {
      name: 'Arrow keys',
      description:
        'Single mode (both looks): move to and select the next or previous option, wrapping at the ends. Disabled options are skipped.',
    },
    { name: 'Tab', description: 'Multiple mode: moves between the options.' },
    { name: 'Enter / Space', description: 'Toggles the focused option or toggle button.' },
  ];
}
