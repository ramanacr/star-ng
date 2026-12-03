import { ChangeDetectionStrategy, Component, signal, ViewEncapsulation } from '@angular/core';
import { StarField } from '@star-ng/ui/field';
import { StarRadio, StarRadioGroup } from '@star-ng/ui/radio';
import { DOCS, DocsRow } from '../shared/docs';

@Component({
  encapsulation: ViewEncapsulation.None,
  styleUrl: './radio.page.scss',
  selector: 'docs-radio-page',
  imports: [DOCS, StarField, StarRadioGroup, StarRadio],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <docs-page
      heading="Radio"
      lead="star-radio-group owns the value. Each star-radio is a native radio input, so the arrow keys move and select."
      importFrom="import { StarRadio, StarRadioGroup } from '@star-ng/ui/radio';"
    >
      <docs-example heading="Group" source="radio/basic" [script]="basicScript">
        <star-radio-group [(value)]="plan" ariaLabel="Plan">
          <star-radio value="starter">Starter</star-radio>
          <star-radio value="team">Team</star-radio>
          <star-radio value="business">Business</star-radio>
        </star-radio-group>
        <p class="docs-output" role="status">Plan: {{ plan() }}</p>
      </docs-example>

      <docs-example heading="Horizontal" source="radio/horizontal">
        <star-radio-group [(value)]="size" orientation="horizontal" ariaLabel="Size">
          <star-radio value="s">Small</star-radio>
          <star-radio value="m">Medium</star-radio>
          <star-radio value="l">Large</star-radio>
        </star-radio-group>
      </docs-example>

      <docs-example
        heading="Small"
        source="radio/size"
        note="size sm on the group draws circles of 16px instead of 20px, for dense tables and compact form rows. A star-radio with its own size keeps it."
      >
        <star-radio-group
          [(value)]="density"
          size="sm"
          orientation="horizontal"
          ariaLabel="Density"
        >
          <star-radio value="compact">Compact</star-radio>
          <star-radio value="comfortable">Comfortable</star-radio>
        </star-radio-group>
      </docs-example>

      <docs-example heading="Disabled option" source="radio/disabled">
        <star-radio-group [(value)]="delivery" ariaLabel="Delivery">
          <star-radio value="standard">Standard</star-radio>
          <star-radio value="express">Express</star-radio>
          <star-radio value="pickup" disabled>Pick-up (not available)</star-radio>
        </star-radio-group>
      </docs-example>

      <docs-example
        heading="Linked radios in a table"
        source="radio/table"
        [script]="tableScript"
        note="One radio per row, all in one group: the radios are not inside star-radio-group, so each joins it with group, the id of the group. The group keeps one value for the column, the arrow keys move between the rows, and a click on the field label focuses the selected radio."
      >
        <star-field label="Primary document">
          <star-radio-group id="primary-doc" [(value)]="primary" />
          <div class="docs-table-wrap">
            <table class="docs-table">
              <caption>
                Documents
              </caption>
              <thead>
                <tr>
                  <th scope="col">Name</th>
                  <th scope="col">Type</th>
                  <th scope="col">Primary</th>
                </tr>
              </thead>
              <tbody>
                @for (doc of documents; track doc.id) {
                  <tr>
                    <th scope="row" [id]="'doc-name-' + doc.id">{{ doc.name }}</th>
                    <td>{{ doc.type }}</td>
                    <td>
                      <star-radio
                        group="primary-doc"
                        [value]="doc.id"
                        [ariaLabelledBy]="'doc-name-' + doc.id"
                      />
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </star-field>
        <p class="docs-output" role="status">Primary: {{ primary() }}</p>
      </docs-example>

      <docs-api
        [of]="['StarRadioGroup', 'StarRadio']"
        [slots]="slots"
        [cssVars]="cssVars"
        [keyboard]="keyboard"
      />

      <h2>Technical notes</h2>
      <p>
        Linked radios (the input group of star-radio, with the id of a star-radio-group or the group
        itself) are for a set of radios that cannot share a parent element, such as one radio per
        row of a table. The group finds its radios through a registry of the application, by the id
        of the group, also when the group comes after the radios or the rows change (a for loop,
        virtual scroll, pages). The order of the radios is their order in the document, not the
        order in which they were created. The group keeps the value, [(value)], ngModel, reactive
        forms and Signal Forms, focus() and the click on the label of a star-field, and gives its
        disabled, required and invalid state to every radio.
      </p>
      <p>
        A group with linked radios has no radiogroup role: its element holds no radio, and a role
        there would name an empty group. Each radio stays a native radio input with the shared name
        of the group, so the browser keeps the radios exclusive. The row header names each radio
        (ariaLabelledBy), the label of the group (the star-field label, or ariaLabelledBy of the
        group, for example the id of the column header) describes it, and the table gives the column
        header, so a screen reader announces the row, the column and the selected state, and the
        table keeps its rows and cells. The group moves the arrow keys itself, in document order,
        skipping disabled radios and wrapping at the ends; left and right are swapped in
        right-to-left, as in a native radio group. The column is one tab stop: the selected radio,
        else the first enabled one.
      </p>
    </docs-page>
  `,
})
export class RadioPage {
  protected readonly plan = signal<string | null>('team');
  protected readonly size = signal<string | null>('m');
  protected readonly delivery = signal<string | null>('standard');
  protected readonly density = signal<string | null>('compact');

  protected readonly primary = signal<string | null>('d2');
  protected readonly documents = [
    { id: 'd1', name: 'Contract', type: 'PDF' },
    { id: 'd2', name: 'Invoice', type: 'PDF' },
    { id: 'd3', name: 'Floor plan', type: 'Image' },
  ];

  protected readonly basicScript = `readonly plan = signal<string | null>('team');`;
  protected readonly tableScript = `readonly primary = signal<string | null>('d2');
readonly documents = [
  { id: 'd1', name: 'Contract', type: 'PDF' },
  { id: 'd2', name: 'Invoice', type: 'PDF' },
  { id: 'd3', name: 'Floor plan', type: 'Image' },
];`;

  protected readonly slots: readonly DocsRow[] = [
    {
      name: 'star-radio-group (default)',
      description: 'The star-radio elements. Empty when every radio joins the group with group.',
    },
    { name: 'star-radio (default)', description: 'The label of the option.' },
  ];
  protected readonly cssVars: readonly DocsRow[] = [
    {
      name: '--star-radio-box-md',
      description: 'Width and height of the circle. Default 1.25rem (20px).',
    },
    {
      name: '--star-radio-box-sm',
      description: 'Width and height of the circle at size sm. Default 1rem (16px).',
    },
    {
      name: '--star-radio-checked-border-md',
      description: 'Width of the ring of the selected option. Default 6px.',
    },
    {
      name: '--star-radio-checked-border-sm',
      description: 'Width of the ring of the selected option at size sm. Default 5px.',
    },
    { name: '--star-primary', description: 'Ring color of the selected option.' },
    { name: '--star-border-strong', description: 'Border of an unselected option.' },
    { name: '--star-focus-ring-primary', description: 'Focus ring (box-shadow).' },
    {
      name: '--star-radio-disabled-opacity',
      description: 'Opacity of a disabled radio. Default --star-state-disabled-opacity, else 0.5.',
    },
  ];
  protected readonly keyboard: readonly DocsRow[] = [
    { name: 'Tab', description: 'Moves focus into and out of the group.' },
    { name: 'Arrow keys', description: 'Move to and select the next or previous option.' },
    { name: 'Space', description: 'Selects the focused option.' },
    {
      name: 'Arrow keys (linked radios)',
      description:
        'Move to and select the previous or next enabled radio of the group in document order, around the ends. Left and right are swapped in right-to-left.',
    },
  ];
}
