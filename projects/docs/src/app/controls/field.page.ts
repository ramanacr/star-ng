import {
  ChangeDetectionStrategy,
  Component,
  resource,
  signal,
  ViewEncapsulation,
} from '@angular/core';
import { email, form, FormField, required, validateAsync } from '@angular/forms/signals';
import { StarAutoComplete } from '@star-ng/ui/autocomplete';
import { StarButton } from '@star-ng/ui/button';
import { StarCheckbox } from '@star-ng/ui/checkbox';
import type { StarPartialDate } from '@star-ng/ui/date-picker';
import { StarDatePicker, StarPartialDatePicker, StarTimePicker } from '@star-ng/ui/date-picker';
import { StarField, StarFieldLabelEnd, StarFieldLabelSuffix, StarInput } from '@star-ng/ui/field';
import { StarIconField } from '@star-ng/ui/input-group';
import { StarInputNumber } from '@star-ng/ui/input-number';
import { StarRadio, StarRadioGroup } from '@star-ng/ui/radio';
import { StarCascadeSelect, StarMultiSelect, StarSelect } from '@star-ng/ui/select';
import { DOCS, DocsRow } from '../shared/docs';

@Component({
  encapsulation: ViewEncapsulation.None,
  styleUrl: './field.page.scss',
  selector: 'docs-field-page',
  imports: [
    DOCS,
    StarAutoComplete,
    StarButton,
    StarCascadeSelect,
    StarCheckbox,
    StarDatePicker,
    StarField,
    StarFieldLabelEnd,
    StarFieldLabelSuffix,
    StarIconField,
    StarInput,
    StarInputNumber,
    StarMultiSelect,
    StarPartialDatePicker,
    StarRadio,
    StarRadioGroup,
    StarSelect,
    StarTimePicker,
    FormField,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <docs-page
      heading="Field and input"
      lead="star-field adds a label, a hint and an error message to a control. starInput styles a native input or textarea and links it to the field."
      importFrom="import { StarField, StarInput } from '@star-ng/ui/field';"
    >
      <docs-example heading="Label and hint" source="field/basic">
        <div class="docs-stack">
          <star-field label="Full name" hint="As shown on your account.">
            <input starInput placeholder="Avery Stone" />
          </star-field>
        </div>
      </docs-example>

      <docs-example
        heading="Content at the end of the label row"
        source="field/label-end"
        note="labelEnd puts plain text at the inline end of the label row, in muted text. For a link or other rich content, add an element with starFieldLabelEnd. The end content is outside the label: it is not part of the accessible name of the control, and it is not in its description. In RTL it moves to the left; on a narrow field it wraps to its own line."
      >
        <div class="docs-stack">
          <star-field label="Reason" required labelEnd="jdoe · 25 Nov 2026 09:26">
            <textarea starInput placeholder="Why is this item closed?"></textarea>
          </star-field>
          <star-field label="Password">
            <a starFieldLabelEnd href="#forgot-password">Forgot password?</a>
            <input starInput type="password" autocomplete="current-password" />
          </star-field>
        </div>
      </docs-example>

      <docs-example
        heading="Marker right after the label"
        source="field/label-suffix"
        note="labelSuffix puts a short marker right after the label text, after the required asterisk, in a warning tone (for example # for a value that is required to close or transmit the record). labelSuffixTooltip gives its meaning: a tooltip on hover of the marker and while the control has the focus, and the description of the control for screen readers. The marker itself is hidden from assistive technology, so the accessible name stays the label text. For an icon or other rich content, add an element with starFieldLabelSuffix."
      >
        <div class="docs-stack">
          <star-field
            label="Received Date"
            labelSuffix="#"
            labelSuffixTooltip="Required to close/transmit"
          >
            <input starInput type="date" />
          </star-field>
          <star-field
            label="Description"
            required
            labelSuffix="#"
            labelSuffixTooltip="Required to close/transmit"
          >
            <textarea starInput></textarea>
          </star-field>
          <star-field label="Approved by" labelSuffixTooltip="Locked after approval">
            <i starFieldLabelSuffix class="ph-bold ph-lock-simple"></i>
            <input starInput value="Avery Stone" readonly />
          </star-field>
        </div>
      </docs-example>

      <docs-example
        heading="Validation with Signal Forms"
        source="field/validation"
        [script]="validationScript"
        note="Pass the field state. The first error shows after the user leaves the control."
      >
        <div class="docs-stack">
          <star-field label="Email" [state]="contact.email()">
            <input starInput type="email" [formField]="contact.email" />
          </star-field>
        </div>
      </docs-example>

      <docs-example
        heading="Async validation"
        source="field/async"
        [script]="asyncScript"
        note="While an async validator runs, pending() of the field state is true: the field and its control are aria-busy and the hint row shows a busy icon (hidden from screen readers). Try admin, taken by another account."
      >
        <div class="docs-stack">
          <star-field label="User name" hint="Letters and digits." [state]="account.userName()">
            <input starInput [formField]="account.userName" autocomplete="off" />
          </star-field>
        </div>
      </docs-example>

      <docs-example
        heading="Groups of checkboxes and radios"
        source="field/groups"
        note="Every checkbox in a field is described by the hint and the error; the first one also takes the label. A radio group passes the hint and the error to each radio, because Windows Narrator does not read them from the group."
      >
        <div class="docs-stack">
          <star-field label="Toppings" hint="Pick one or more." [error]="groupError()">
            <star-checkbox>Cheese</star-checkbox>
            <star-checkbox>Olives</star-checkbox>
            <star-checkbox>Peppers</star-checkbox>
          </star-field>
          <star-field label="Plan" hint="You can change it later." [error]="groupError()">
            <star-radio-group>
              <star-radio value="free">Free</star-radio>
              <star-radio value="pro">Pro</star-radio>
            </star-radio-group>
          </star-field>
          <star-button variant="secondary" (pressed)="toggleGroupError()">
            {{ groupError() ? 'Clear the errors' : 'Show the errors' }}
          </star-button>
        </div>
      </docs-example>

      <docs-example heading="Sizes" source="field/sizes">
        <div class="docs-stack">
          <input starInput size="sm" aria-label="Small" placeholder="Small" />
          <input starInput aria-label="Medium" placeholder="Medium" />
          <input starInput size="lg" aria-label="Large" placeholder="Large" />
        </div>
      </docs-example>
      <p>
        <code>starInput</code> styles every text box type of a native input: text, email, password,
        search, tel, url, number, date, time, datetime-local, month, week and file, and a native
        <code>select</code> with the class <code>star-input</code>. Each one is as high as a text
        input of the same size: the browser's own padding of the date parts, the spin buttons of a
        number, the cancel button of a search and the margin of the file button are reset.
        <code>color</code> and <code>range</code> are not text boxes and are not supported: use the
        color picker and the slider.
      </p>

      <docs-example
        heading="Textarea"
        source="field/textarea"
        note="autoResize makes the textarea grow with its content."
      >
        <div class="docs-stack">
          <star-field label="Notes">
            <textarea starInput autoResize placeholder="Add a note"></textarea>
          </star-field>
        </div>
      </docs-example>

      <docs-example heading="Explicit error and disabled" source="field/states">
        <div class="docs-stack">
          <star-field label="Promo code" error="This code has expired.">
            <input starInput value="SPRING" />
          </star-field>
          <star-field label="Account number">
            <input starInput value="100-204" disabled />
          </star-field>
        </div>
      </docs-example>

      <docs-example
        heading="Compact fields"
        source="field/compact"
        note="A dense form needs fields of 32px, not the 40px of size sm. Set the --star-control-sm-* custom properties once, on :root, in the theme or on a wrapper as here, and every control with size sm follows: 5px of block padding, a 20px line, a 10px gutter and 13px text give 30px plus the two 1px borders. The date toggle, the clear button and the number step buttons shrink to 28px, the chips of a multi select fit inside, and the icon of star-icon-field and the gutter before the text follow. Set a line height: without it the field takes the line height of the page, and its height depends on the theme. Without the properties, size sm looks as before. The first row is a typical form row; the second one shows the other controls."
      >
        <div
          class="docs-form-grid docs-form-grid--wide"
          style="
            --star-control-sm-padding-block: 5px;
            --star-control-sm-padding-inline: 10px;
            --star-control-sm-font-size: 13px;
            --star-control-sm-line-height: 20px;
            --star-control-sm-toggle-size: 28px;
            --star-control-sm-icon-size: 14px;
            --star-control-sm-min-height: 32px;
          "
        >
          <div class="docs-form-row docs-form-row--dense">
            <star-partial-date-picker
              size="sm"
              locale="en-US"
              datePattern="dd-MMM-yyyy"
              [(value)]="birthDate"
              showClear
              ariaLabel="Date of birth"
            />
            <star-input-number size="sm" [(value)]="age" locale="en-US" ariaLabel="Age" />
            <star-select size="sm" [options]="regions" placeholder="Region" ariaLabel="Region" />
            <star-input-number
              size="sm"
              [(value)]="weight"
              suffix=" kg"
              showButtons
              locale="en-US"
              ariaLabel="Weight"
            />
            <star-autocomplete
              size="sm"
              [options]="countries"
              placeholder="Country"
              ariaLabel="Country"
              showClear
              dropdown
            />
            <star-time-picker size="sm" ariaLabel="Received time" />
          </div>
          <div class="docs-form-row docs-form-row--dense">
            <input starInput size="sm" placeholder="Reference" aria-label="Reference" />
            <textarea
              starInput
              size="sm"
              rows="1"
              placeholder="Notes"
              aria-label="Notes"
            ></textarea>
            <star-multi-select
              size="sm"
              [options]="departments"
              optionLabel="name"
              optionValue="id"
              display="chip"
              [(value)]="chosenDepartments"
              placeholder="Departments"
              ariaLabel="Departments"
            />
            <star-cascade-select
              size="sm"
              [options]="places"
              optionLabel="name"
              optionValue="code"
              placeholder="City"
              ariaLabel="City"
            />
            <star-date-picker size="sm" locale="en-GB" ariaLabel="Date" />
            <star-icon-field icon="ph-bold ph-magnifying-glass">
              <input starInput size="sm" placeholder="Search" aria-label="Search" />
            </star-icon-field>
          </div>
        </div>
      </docs-example>

      <docs-api
        [of]="['StarField', 'StarFieldLabelEnd', 'StarFieldLabelSuffix', 'StarInput']"
        [slots]="slots"
        [cssVars]="cssVars"
      />
    </docs-page>
  `,
})
export class FieldPage {
  protected readonly birthDate = signal<StarPartialDate | null>({
    year: 1981,
    month: 4,
    day: null,
  });
  protected readonly age = signal<number | null>(44);
  protected readonly weight = signal<number | null>(72);
  protected readonly regions = ['EMEA', 'APAC', 'Americas'];
  protected readonly countries = ['France', 'Germany', 'India', 'Japan', 'Spain'];
  protected readonly departments = [
    { id: 'fin', name: 'Finance' },
    { id: 'hr', name: 'People' },
    { id: 'eng', name: 'Engineering' },
  ];
  protected readonly chosenDepartments = signal<readonly string[]>(['fin']);
  protected readonly places = [
    {
      name: 'Germany',
      children: [{ name: 'Bavaria', children: [{ name: 'Munich', code: 'DE-MUC' }] }],
    },
    { name: 'Remote', code: 'REMOTE' },
  ];

  protected readonly groupError = signal<string | null>(null);
  protected toggleGroupError(): void {
    this.groupError.update((error) => (error ? null : 'Make a choice to continue.'));
  }

  protected readonly model = signal({ email: '' });
  protected readonly contact = form(this.model, (path) => {
    required(path.email, { message: 'Enter an email address.' });
    email(path.email, { message: 'Enter a valid email address.' });
  });

  protected readonly validationScript = `readonly model = signal({ email: '' });
readonly contact = form(this.model, (path) => {
  required(path.email, { message: 'Enter an email address.' });
  email(path.email, { message: 'Enter a valid email address.' });
});`;

  protected readonly accountModel = signal({ userName: '' });
  protected readonly account = form(this.accountModel, (path) => {
    validateAsync(path.userName, {
      params: ({ value }) => value() || undefined,
      factory: (name) =>
        resource({
          params: name,
          // A stand-in for a server call (an httpResource in an application).
          loader: ({ params }) =>
            new Promise<boolean>((resolve) => setTimeout(() => resolve(params === 'admin'), 800)),
        }),
      onSuccess: (taken) =>
        taken ? { kind: 'taken', message: 'This user name is taken.' } : undefined,
      onError: () => undefined,
    });
  });

  protected readonly asyncScript = `readonly model = signal({ userName: '' });
readonly account = form(this.model, (path) => {
  validateAsync(path.userName, {
    params: ({ value }) => value() || undefined,
    factory: (name) =>
      resource({
        params: name,
        loader: ({ params }) => this.users.isTaken(params), // Promise<boolean>
      }),
    onSuccess: (taken) =>
      taken ? { kind: 'taken', message: 'This user name is taken.' } : undefined,
    onError: () => undefined,
  });
});`;

  protected readonly slots: readonly DocsRow[] = [
    { name: '(default)', description: 'The control: an input with starInput or a StarNG control.' },
    {
      name: '[starFieldLabelEnd]',
      description:
        'Content at the inline end of the label row, outside the label (for example a "Forgot password?" link). Not part of the accessible name. Import StarFieldLabelEnd.',
    },
    {
      name: '[starFieldLabelSuffix]',
      description:
        'Rich marker right after the label text, after the required asterisk (for example an icon). Hidden from assistive technology; set labelSuffixTooltip for its meaning. Not interactive. Import StarFieldLabelSuffix.',
    },
  ];
  protected readonly cssVars: readonly DocsRow[] = [
    {
      name: '--star-input-radius',
      description:
        'Corner radius of the input, at every size (also of the select, date, time and partial date picker and number field). Default: --star-radius-md.',
    },
    { name: '--star-input-font-weight', description: 'Font weight of the typed text.' },
    { name: '--star-label-font-weight', description: 'Font weight of the label.' },
    { name: '--star-label-text-transform', description: 'For example uppercase.' },
    { name: '--star-label-letter-spacing', description: 'Letter spacing of the label.' },
    { name: '--star-accent', description: 'Border color on focus.' },
    { name: '--star-danger', description: 'Border and message color of an invalid field.' },
    {
      name: '--star-field-label-end-color',
      description: 'Color of the end content of the label row. Default: --star-text-muted.',
    },
    {
      name: '--star-field-label-suffix-color',
      description:
        'Color of the marker after the label text (labelSuffix). Default: --star-warning mixed with --star-text-strong (4.5:1 in both themes).',
    },
    {
      name: '--star-control-sm-padding-block',
      description:
        'Block padding of a control with size sm (input starInput, select, multi select, cascade select, autocomplete, date, time and partial date picker, number field). Default: 0.5rem.',
    },
    {
      name: '--star-control-sm-padding-inline',
      description:
        'Gutter before the text of a control with size sm (and after it, where the control has no button). Default: 0.75rem.',
    },
    {
      name: '--star-control-sm-font-size',
      description: 'Font size of the text of a control with size sm. Default: 0.8125rem.',
    },
    {
      name: '--star-control-sm-line-height',
      description:
        'Line height of the text of a control with size sm, as a length (20px). Default: the line height of the page (a native input, button or textarea keeps its own normal or 1.5), so the height depends on the theme until you set it.',
    },
    {
      name: '--star-control-sm-toggle-size',
      description:
        'Width and height of the square buttons at the end of a control with size sm: the date toggle (default 2.25rem), the number step buttons (2rem; stacked, each takes half) and the clear button (1.5rem).',
    },
    {
      name: '--star-control-sm-icon-size',
      description:
        'Size of the icon of star-icon-field around a control with size sm. The text starts after the gutter, the icon and 0.5rem. Default: 1rem.',
    },
    {
      name: '--star-control-sm-radius',
      description:
        'Corner radius of a control with size sm, for a compact field with its own radius. Default: --star-input-radius.',
    },
    {
      name: '--star-control-sm-min-height',
      description:
        'Minimum height of a select control and of a textarea with size sm, including the borders. Set it to the target height (32px) so that a multi select with chips, which is lower than one line of text, and a one-line textarea (rows="1") are as high as the other controls. Default: none for a select control, 5.5rem for a textarea.',
    },
    {
      name: '--star-field-pending-color',
      description: 'Color of the busy icon while an async validator runs. Default: --star-accent.',
    },
    {
      name: '--star-input-disabled-opacity',
      description:
        'Opacity of a disabled input starInput. Default --star-state-disabled-opacity, else 0.5.',
    },
  ];
}
