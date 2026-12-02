import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { StarAutoComplete, StarMultiAutoComplete } from '@star-ng/ui/autocomplete';
import { provideStarNg } from '@star-ng/ui/core';
import {
  StarDatePicker,
  StarDateRangePicker,
  StarMultiDatePicker,
  StarPartialDatePicker,
  StarTimePicker,
} from '@star-ng/ui/date-picker';
import { StarInput } from '@star-ng/ui/field';
import { StarInputMask } from '@star-ng/ui/input-mask';
import { StarInputNumber } from '@star-ng/ui/input-number';
import { StarInputOtp } from '@star-ng/ui/input-otp';
import { StarInputTags } from '@star-ng/ui/input-tags';
import { StarMultiColumnCombobox } from '@star-ng/ui/multi-column-combobox';
import { StarPassword } from '@star-ng/ui/password';
import { StarCascadeSelect, StarMultiSelect, StarSelect } from '@star-ng/ui/select';
import { StarTreeSelect } from '@star-ng/ui/tree';

/**
 * Issue #208: `inputVariant: 'filled'` of `provideStarNg` gives every text-like control the filled
 * look, and the `variant` input of one control wins over it.
 */

const IMPORTS = [
  StarAutoComplete,
  StarCascadeSelect,
  StarDatePicker,
  StarDateRangePicker,
  StarInput,
  StarInputMask,
  StarInputNumber,
  StarInputOtp,
  StarInputTags,
  StarMultiAutoComplete,
  StarMultiColumnCombobox,
  StarMultiDatePicker,
  StarMultiSelect,
  StarPartialDatePicker,
  StarPassword,
  StarSelect,
  StarTimePicker,
  StarTreeSelect,
];

/** Selector of the control and the element and class of its filled look. */
const CONTROLS: readonly [string, string, string][] = [
  ['input[starInput]', 'input', 'star-input--filled'],
  ['star-input-mask', 'input', 'star-input--filled'],
  ['star-input-number', 'star-input-number', 'star-number--filled'],
  ['star-password', 'star-password', 'star-password--filled'],
  ['star-input-otp', 'star-input-otp', 'star-otp--filled'],
  ['star-select', 'star-select', 'star-select--filled'],
  ['star-multi-select', 'star-multi-select', 'star-select--filled'],
  ['star-cascade-select', 'star-cascade-select', 'star-select--filled'],
  ['star-tree-select', 'star-tree-select', 'star-select--filled'],
  ['star-autocomplete', 'star-autocomplete', 'star-select--filled'],
  ['star-multi-autocomplete', 'star-multi-autocomplete', 'star-select--filled'],
  ['star-multi-column-combobox', 'star-multi-column-combobox', 'star-select--filled'],
  ['star-input-tags', 'star-input-tags', 'star-select--filled'],
  ['star-date-picker', 'star-date-picker', 'star-date--filled'],
  ['star-date-range-picker', 'star-date-range-picker', 'star-date--filled'],
  ['star-multi-date-picker', 'star-multi-date-picker', 'star-date--filled'],
  ['star-partial-date-picker', 'star-partial-date-picker', 'star-date--filled'],
  ['star-time-picker', 'star-time-picker', 'star-date--filled'],
];

@Component({
  imports: IMPORTS,
  template: `
    <section id="plain">
      <input starInput aria-label="Text" />
      <star-input-mask mask="999" ariaLabel="Mask" />
      <star-input-number ariaLabel="Number" />
      <star-password ariaLabel="Password" />
      <star-input-otp [length]="4" />
      <star-select [options]="cities" ariaLabel="Select" />
      <star-multi-select [options]="cities" ariaLabel="Multi" />
      <star-cascade-select [options]="places" optionLabel="name" ariaLabel="Cascade" />
      <star-tree-select [nodes]="nodes" ariaLabel="Tree" />
      <star-autocomplete [suggestions]="cities" ariaLabel="Auto" />
      <star-multi-autocomplete [suggestions]="cities" ariaLabel="Multi auto" />
      <star-multi-column-combobox [options]="cities" ariaLabel="Columns" />
      <star-input-tags ariaLabel="Tags" />
      <star-date-picker ariaLabel="Date" />
      <star-date-range-picker ariaLabel="Range" />
      <star-multi-date-picker ariaLabel="Dates" />
      <star-partial-date-picker ariaLabel="Partial" />
      <star-time-picker ariaLabel="Time" />
    </section>
    <section id="outlined">
      <input starInput aria-label="Text" variant="outlined" />
      <star-input-mask mask="999" ariaLabel="Mask" variant="outlined" />
      <star-input-number ariaLabel="Number" variant="outlined" />
      <star-password ariaLabel="Password" variant="outlined" />
      <star-input-otp [length]="4" variant="outlined" />
      <star-select [options]="cities" ariaLabel="Select" variant="outlined" />
      <star-multi-select [options]="cities" ariaLabel="Multi" variant="outlined" />
      <star-cascade-select
        [options]="places"
        optionLabel="name"
        ariaLabel="Cascade"
        variant="outlined"
      />
      <star-tree-select [nodes]="nodes" ariaLabel="Tree" variant="outlined" />
      <star-autocomplete [suggestions]="cities" ariaLabel="Auto" variant="outlined" />
      <star-multi-autocomplete [suggestions]="cities" ariaLabel="Multi auto" variant="outlined" />
      <star-multi-column-combobox [options]="cities" ariaLabel="Columns" variant="outlined" />
      <star-input-tags ariaLabel="Tags" variant="outlined" />
      <star-date-picker ariaLabel="Date" variant="outlined" />
      <star-date-range-picker ariaLabel="Range" variant="outlined" />
      <star-multi-date-picker ariaLabel="Dates" variant="outlined" />
      <star-partial-date-picker ariaLabel="Partial" variant="outlined" />
      <star-time-picker ariaLabel="Time" variant="outlined" />
    </section>
    <section id="filled">
      <input starInput aria-label="Text" variant="filled" />
      <star-input-mask mask="999" ariaLabel="Mask" variant="filled" />
      <star-input-number ariaLabel="Number" variant="filled" />
      <star-password ariaLabel="Password" variant="filled" />
      <star-input-otp [length]="4" variant="filled" />
      <star-select [options]="cities" ariaLabel="Select" variant="filled" />
      <star-multi-select [options]="cities" ariaLabel="Multi" variant="filled" />
      <star-cascade-select
        [options]="places"
        optionLabel="name"
        ariaLabel="Cascade"
        variant="filled"
      />
      <star-tree-select [nodes]="nodes" ariaLabel="Tree" variant="filled" />
      <star-autocomplete [suggestions]="cities" ariaLabel="Auto" variant="filled" />
      <star-multi-autocomplete [suggestions]="cities" ariaLabel="Multi auto" variant="filled" />
      <star-multi-column-combobox [options]="cities" ariaLabel="Columns" variant="filled" />
      <star-input-tags ariaLabel="Tags" variant="filled" />
      <star-date-picker ariaLabel="Date" variant="filled" />
      <star-date-range-picker ariaLabel="Range" variant="filled" />
      <star-multi-date-picker ariaLabel="Dates" variant="filled" />
      <star-partial-date-picker ariaLabel="Partial" variant="filled" />
      <star-time-picker ariaLabel="Time" variant="filled" />
    </section>
  `,
})
class Host {
  readonly cities = ['Berlin', 'Madrid'];
  readonly places = [{ name: 'Germany', children: [{ name: 'Munich' }] }];
  readonly nodes = [{ key: 'a', label: 'Alpha' }];
}

async function render(section: 'plain' | 'outlined' | 'filled'): Promise<HTMLElement> {
  const fixture = TestBed.createComponent(Host);
  await fixture.whenStable();
  return (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>(`#${section}`)!;
}

/** The filled state of each control, in the order of `CONTROLS`. */
function filled(el: HTMLElement): Record<string, boolean> {
  const out: Record<string, boolean> = {};
  for (const [control, element, cls] of CONTROLS) {
    const host = el.querySelector(control)!;
    expect(host, control).not.toBeNull();
    const target = host.matches(element) ? host : host.querySelector(element)!;
    out[control] = target.classList.contains(cls);
  }
  return out;
}

const every = (value: boolean) => Object.fromEntries(CONTROLS.map(([control]) => [control, value]));

describe('inputVariant of every text-like control (#208)', () => {
  it('is outlined without a configuration', async () => {
    expect(filled(await render('plain'))).toEqual(every(false));
  });

  it('the variant input sets the filled look on every control', async () => {
    expect(filled(await render('filled'))).toEqual(every(true));
  });

  it("inputVariant: 'filled' of provideStarNg reaches every control", async () => {
    TestBed.configureTestingModule({ providers: [provideStarNg({ inputVariant: 'filled' })] });
    expect(filled(await render('plain'))).toEqual(every(true));
  });

  it('variant="outlined" on a control wins over the global filled default', async () => {
    TestBed.configureTestingModule({ providers: [provideStarNg({ inputVariant: 'filled' })] });
    expect(filled(await render('outlined'))).toEqual(every(false));
  });
});
