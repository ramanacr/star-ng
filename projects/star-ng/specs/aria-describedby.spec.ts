import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { StarAutoComplete, StarMultiAutoComplete } from '@star-ng/ui/autocomplete';
import { StarButton } from '@star-ng/ui/button';
import { StarCheckbox } from '@star-ng/ui/checkbox';
import {
  StarCalendar,
  StarDatePicker,
  StarDateRangePicker,
  StarMultiDatePicker,
  StarPartialDatePicker,
  StarTimePicker,
} from '@star-ng/ui/date-picker';
import { StarDropdown, StarDropdownItem } from '@star-ng/ui/dropdown';
import { StarEditor } from '@star-ng/ui/editor';
import { StarField, StarInput, starJoinIds } from '@star-ng/ui/field';
import { StarFileUpload } from '@star-ng/ui/file-upload';
import { StarLinearGauge, StarRadialGauge } from '@star-ng/ui/gauge';
import { StarInputMask } from '@star-ng/ui/input-mask';
import { StarInputNumber } from '@star-ng/ui/input-number';
import { StarInputOtp } from '@star-ng/ui/input-otp';
import { StarInputTags } from '@star-ng/ui/input-tags';
import { StarColorPicker, StarKnob } from '@star-ng/ui/knob';
import { StarListbox } from '@star-ng/ui/listbox';
import { StarMultiColumnCombobox } from '@star-ng/ui/multi-column-combobox';
import { StarPassword } from '@star-ng/ui/password';
import { StarPopover } from '@star-ng/ui/popover';
import { StarRadio, StarRadioGroup } from '@star-ng/ui/radio';
import { StarRating } from '@star-ng/ui/rating';
import { StarCascadeSelect, StarMultiSelect, StarSelect } from '@star-ng/ui/select';
import { StarSelectButton } from '@star-ng/ui/select-button';
import { StarSignaturePad } from '@star-ng/ui/signature-pad';
import { StarRangeSlider, StarSlider } from '@star-ng/ui/slider';
import { StarToggleSwitch } from '@star-ng/ui/toggle-switch';
import { StarTooltip } from '@star-ng/ui/tooltip';
import { StarTree, StarTreeNode, StarTreeSelect } from '@star-ng/ui/tree';

/**
 * Issue #200: the ids of `aria-describedby` are merged, never replaced. Every control linked to a
 * `star-field` takes the ids of the application (`ariaDescribedBy`), then the hint or the error of
 * the field, in one order; a tooltip adds its id at the end of the element that takes the focus
 * and removes only that id.
 */

const CITIES = ['Berlin', 'Madrid', 'Paris'];
const NODES: StarTreeNode[] = [{ key: 'a', label: 'Alpha' }];
const PLACES = [{ name: 'Germany', children: [{ name: 'Munich' }] }];

@Component({
  imports: [
    StarAutoComplete,
    StarCalendar,
    StarCascadeSelect,
    StarCheckbox,
    StarColorPicker,
    StarDatePicker,
    StarDateRangePicker,
    StarEditor,
    StarField,
    StarFileUpload,
    StarInput,
    StarInputMask,
    StarInputNumber,
    StarInputOtp,
    StarInputTags,
    StarKnob,
    StarLinearGauge,
    StarListbox,
    StarMultiAutoComplete,
    StarMultiColumnCombobox,
    StarMultiDatePicker,
    StarMultiSelect,
    StarPartialDatePicker,
    StarPassword,
    StarRadialGauge,
    StarRadio,
    StarRadioGroup,
    StarRangeSlider,
    StarRating,
    StarSelect,
    StarSelectButton,
    StarSignaturePad,
    StarSlider,
    StarTimePicker,
    StarToggleSwitch,
    StarTooltip,
    StarTree,
    StarTreeSelect,
  ],
  template: `
    <span id="app-note">Note of the application</span>
    <star-field id="f-select" label="A" hint="Hint" [error]="error()">
      <star-select [options]="cities" ariaDescribedBy="app-note" starTooltip="Tip" />
    </star-field>
    <star-field id="f-multi" label="A" hint="Hint" [error]="error()">
      <star-multi-select [options]="cities" ariaDescribedBy="app-note" starTooltip="Tip" />
    </star-field>
    <star-field id="f-cascade" label="A" hint="Hint" [error]="error()">
      <star-cascade-select
        [options]="places"
        optionLabel="name"
        ariaDescribedBy="app-note"
        starTooltip="Tip"
      />
    </star-field>
    <star-field id="f-ac" label="A" hint="Hint" [error]="error()">
      <star-autocomplete [suggestions]="cities" ariaDescribedBy="app-note" starTooltip="Tip" />
    </star-field>
    <star-field id="f-mac" label="A" hint="Hint" [error]="error()">
      <star-multi-autocomplete
        [suggestions]="cities"
        ariaDescribedBy="app-note"
        starTooltip="Tip"
      />
    </star-field>
    <star-field id="f-mcc" label="A" hint="Hint" [error]="error()">
      <star-multi-column-combobox [options]="cities" ariaDescribedBy="app-note" starTooltip="Tip" />
    </star-field>
    <star-field id="f-date" label="A" hint="Hint" [error]="error()">
      <star-date-picker ariaDescribedBy="app-note" starTooltip="Tip" />
    </star-field>
    <star-field id="f-range" label="A" hint="Hint" [error]="error()">
      <star-date-range-picker ariaDescribedBy="app-note" starTooltip="Tip" />
    </star-field>
    <star-field id="f-dates" label="A" hint="Hint" [error]="error()">
      <star-multi-date-picker ariaDescribedBy="app-note" starTooltip="Tip" />
    </star-field>
    <star-field id="f-partial" label="A" hint="Hint" [error]="error()">
      <star-partial-date-picker ariaDescribedBy="app-note" starTooltip="Tip" />
    </star-field>
    <star-field id="f-time" label="A" hint="Hint" [error]="error()">
      <star-time-picker ariaDescribedBy="app-note" starTooltip="Tip" />
    </star-field>
    <star-field id="f-tree" label="A" hint="Hint" [error]="error()">
      <star-tree-select [nodes]="nodes" ariaDescribedBy="app-note" starTooltip="Tip" />
    </star-field>
    <star-field id="f-treeview" label="A" hint="Hint" [error]="error()">
      <star-tree [nodes]="nodes" ariaDescribedBy="app-note" starTooltip="Tip" />
    </star-field>
    <star-field id="f-slider" label="A" hint="Hint" [error]="error()">
      <star-slider ariaDescribedBy="app-note" starTooltip="Tip" />
    </star-field>
    <star-field id="f-range-slider" label="A" hint="Hint" [error]="error()">
      <star-range-slider ariaDescribedBy="app-note" starTooltip="Tip" />
    </star-field>
    <star-field id="f-knob" label="A" hint="Hint" [error]="error()">
      <star-knob ariaDescribedBy="app-note" starTooltip="Tip" />
    </star-field>
    <star-field id="f-color" label="A" hint="Hint" [error]="error()">
      <star-color-picker
        [swatches]="['#112233', '#445566']"
        ariaDescribedBy="app-note"
        starTooltip="Tip"
      />
    </star-field>
    <star-field id="f-rating" label="A" hint="Hint" [error]="error()">
      <star-rating ariaDescribedBy="app-note" starTooltip="Tip" />
    </star-field>
    <star-field id="f-segment" label="A" hint="Hint" [error]="error()">
      <star-select-button [options]="['S', 'M']" ariaDescribedBy="app-note" starTooltip="Tip" />
    </star-field>
    <star-field id="f-radio" label="A" hint="Hint" [error]="error()">
      <star-radio-group ariaDescribedBy="app-note" starTooltip="Tip">
        <star-radio value="free">Free</star-radio>
        <star-radio value="pro">Pro</star-radio>
      </star-radio-group>
    </star-field>
    <star-field id="f-otp" label="A" hint="Hint" [error]="error()">
      <star-input-otp [length]="4" ariaDescribedBy="app-note" starTooltip="Tip" />
    </star-field>
    <star-field id="f-listbox" label="A" hint="Hint" [error]="error()">
      <star-listbox [options]="cities" ariaDescribedBy="app-note" starTooltip="Tip" />
    </star-field>
    <star-field id="f-editor" label="A" hint="Hint" [error]="error()">
      <star-editor ariaDescribedBy="app-note" starTooltip="Tip" />
    </star-field>
    <star-field id="f-calendar" label="A" hint="Hint" [error]="error()">
      <star-calendar ariaDescribedBy="app-note" starTooltip="Tip" />
    </star-field>
    <star-field id="f-check" label="A" hint="Hint" [error]="error()">
      <star-checkbox ariaDescribedBy="app-note" starTooltip="Tip">I agree</star-checkbox>
    </star-field>
    <star-field id="f-switch" label="A" hint="Hint" [error]="error()">
      <star-toggle-switch [hasLabel]="false" ariaDescribedBy="app-note" starTooltip="Tip" />
    </star-field>
    <star-field id="f-upload" label="A" hint="Hint" [error]="error()">
      <star-file-upload ariaDescribedBy="app-note" starTooltip="Tip" />
    </star-field>
    <star-field id="f-linear" label="A" hint="Hint" [error]="error()">
      <star-linear-gauge interactive ariaDescribedBy="app-note" starTooltip="Tip" />
    </star-field>
    <star-field id="f-radial" label="A" hint="Hint" [error]="error()">
      <star-radial-gauge interactive ariaDescribedBy="app-note" starTooltip="Tip" />
    </star-field>
    <star-field id="f-sign" label="A" hint="Hint" [error]="error()">
      <star-signature-pad ariaDescribedBy="app-note" starTooltip="Tip" />
    </star-field>
    <star-field id="f-password" label="A" hint="Hint" [error]="error()">
      <star-password ariaDescribedBy="app-note" starTooltip="Tip" />
    </star-field>
    <star-field id="f-number" label="A" hint="Hint" [error]="error()">
      <star-input-number ariaDescribedBy="app-note" starTooltip="Tip" />
    </star-field>
    <star-field id="f-mask" label="A" hint="Hint" [error]="error()">
      <star-input-mask mask="999-9999" ariaDescribedBy="app-note" starTooltip="Tip" />
    </star-field>
    <star-field id="f-tags" label="A" hint="Hint" [error]="error()">
      <star-input-tags ariaDescribedBy="app-note" starTooltip="Tip" />
    </star-field>
    <star-field id="f-text" label="A" hint="Hint" [error]="error()">
      <input starInput ariaDescribedBy="app-note" starTooltip="Tip" />
    </star-field>
    <star-field id="f-text-attr" label="A" hint="Hint" [error]="error()">
      <input starInput aria-describedby="app-note" starTooltip="Tip" />
    </star-field>
  `,
})
class Host {
  readonly cities = CITIES;
  readonly nodes = NODES;
  readonly places = PLACES;
  readonly error = signal<string | null>(null);
}

/** Field id and the selector of the element that carries the description of the control. */
const DESCRIBED: readonly [string, string][] = [
  ['f-select', '[role=combobox]'],
  ['f-multi', '[role=combobox]'],
  ['f-cascade', 'button.star-cascade__trigger'],
  ['f-ac', 'input[role=combobox]'],
  ['f-mac', 'input[role=combobox]'],
  ['f-mcc', '[role=combobox]'],
  ['f-date', 'input.star-date__input'],
  ['f-range', 'input.star-date__input'],
  ['f-dates', 'input.star-date__input'],
  ['f-partial', 'input.star-date__input'],
  ['f-time', 'input.star-time__input'],
  ['f-tree', 'button.star-tree-select__trigger'],
  ['f-treeview', '[role=tree]'],
  ['f-slider', 'input[type=range]'],
  ['f-range-slider', 'input[type=range]'],
  ['f-knob', '[role=slider]'],
  ['f-color', '[role=radiogroup]'],
  ['f-rating', 'star-rating'],
  ['f-segment', 'star-select-button'],
  ['f-radio', 'star-radio-group'],
  ['f-otp', 'star-input-otp'],
  ['f-listbox', '[role=listbox]'],
  ['f-editor', '[role=textbox]'],
  ['f-calendar', 'star-calendar'],
  ['f-check', 'input[type=checkbox]'],
  ['f-switch', 'input[role=switch]'],
  ['f-upload', 'input[type=file]'],
  ['f-linear', 'star-linear-gauge'],
  ['f-radial', 'star-radial-gauge'],
  ['f-sign', 'star-signature-pad'],
  ['f-password', 'input'],
  ['f-number', 'input'],
  ['f-mask', 'input'],
  ['f-tags', 'input'],
  ['f-text', 'input'],
  ['f-text-attr', 'input'],
];

afterEach(() => document.querySelectorAll('.cdk-overlay-container').forEach((n) => n.remove()));

async function setup() {
  const fixture = TestBed.createComponent(Host);
  document.body.appendChild(fixture.nativeElement);
  await fixture.whenStable();
  const el = fixture.nativeElement as HTMLElement;
  const ids = (element: Element | null) =>
    (element?.getAttribute('aria-describedby') ?? '').split(/\s+/).filter(Boolean);
  const described = (field: string, selector: string) =>
    el.querySelector(`#${field}`)!.querySelector(selector)!;
  const tooltips = fixture.debugElement
    .queryAll(By.directive(StarTooltip))
    .map((node) => [node.nativeElement as HTMLElement, node.injector.get(StarTooltip)] as const);
  return { fixture, el, ids, described, tooltips };
}

/** A microtask: the merge helper puts its ids back after a binding writes the attribute. */
const settle = () => new Promise<void>((resolve) => setTimeout(resolve));

describe('aria-describedby of the field-linked controls (#200)', () => {
  it.each(DESCRIBED)(
    '%s: the ids of the application come first, then the hint or the error',
    async (field, selector) => {
      const { fixture, el, ids, described } = await setup();
      const element = described(field, selector);
      expect(element, `${field} ${selector}`).not.toBeNull();
      const hint = el.querySelector(`#${field} .star-field__hint`)!.id;
      const list = ids(element);
      expect(list.slice(0, 2), field).toEqual(['app-note', hint]);
      fixture.componentInstance.error.set('Wrong');
      await fixture.whenStable();
      const error = el.querySelector(`#${field} .star-field__error`)!.id;
      const after = ids(element);
      expect(after.slice(0, 2), field).toEqual(['app-note', error]);
      expect(after).not.toContain(hint);
      // Unique, and every id names an element of the page.
      expect(new Set(after).size).toBe(after.length);
      for (const id of after) expect(document.getElementById(id), `${field} ${id}`).not.toBeNull();
    },
  );

  it('a tooltip adds its id at the end of the focusable element and removes only it', async () => {
    const { fixture, el, ids, tooltips } = await setup();
    for (const [host, tooltip] of tooltips) {
      tooltip.show();
      await fixture.whenStable();
      const panel = document.querySelector<HTMLElement>('.star-tooltip:last-of-type')!;
      const target = document.querySelector(`[aria-describedby~="${panel.id}"]`);
      const name = host.closest('star-field')!.id;
      expect(target, name).not.toBeNull();
      expect(host === target || host.contains(target), name).toBe(true);
      const list = ids(target);
      expect(list.at(-1), name).toBe(panel.id);
      // The description that the control had stays, in its order.
      if (target!.matches(DESCRIBED.find(([id]) => id === name)![1])) {
        expect(list.slice(0, 2), name).toEqual([
          'app-note',
          el.querySelector(`#${name} .star-field__hint`)!.id,
        ]);
      }
      tooltip.hide();
      expect(ids(target), name).not.toContain(panel.id);
    }
    // While a tooltip shows, a control that writes its list again keeps the id of the tooltip.
    const [host, tooltip] = tooltips.find(([node]) => node.matches('input[starInput]'))!;
    tooltip.show();
    const panelId = ids(host).at(-1)!;
    fixture.componentInstance.error.set('Wrong');
    await fixture.whenStable();
    await settle();
    expect(ids(host)[0]).toBe('app-note');
    expect(ids(host)).toContain(el.querySelector('#f-text .star-field__error')!.id);
    expect(ids(host).at(-1)).toBe(panelId);
    tooltip.hide();
    expect(ids(host)).not.toContain(panelId);
  });
});

describe('tooltip and popup ids on shared elements (#200)', () => {
  @Component({
    imports: [StarButton, StarDropdown, StarDropdownItem, StarPopover, StarTooltip],
    template: `
      <span id="own">Own description</span>
      <button id="plain" type="button" aria-describedby="own" starTooltip="Tip">Plain</button>
      <star-button id="wrapped" starTooltip="Save the draft">Save</star-button>
      <button id="anchor" type="button" aria-controls="own" (click)="popover.toggle($event)">
        Open
      </button>
      <star-popover #popover><p>Body</p></star-popover>
      <star-dropdown #dropdown>
        <star-dropdown-item value="a">A</star-dropdown-item>
      </star-dropdown>
      <button id="menu" type="button" aria-controls="own" (click)="dropdown.toggle(menu)" #menu>
        Menu
      </button>
    `,
  })
  class Shared {}

  async function render() {
    const fixture = TestBed.createComponent(Shared);
    document.body.appendChild(fixture.nativeElement);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    const tooltip = (selector: string) =>
      fixture.debugElement.query(By.css(selector)).injector.get(StarTooltip);
    return { fixture, el, tooltip };
  }

  it('keeps the aria-describedby of the application on show and on hide', async () => {
    const { fixture, el, tooltip } = await render();
    const button = el.querySelector('#plain')!;
    tooltip('#plain').show();
    await fixture.whenStable();
    const id = document.querySelector('.star-tooltip')!.id;
    expect(button.getAttribute('aria-describedby')).toBe(`own ${id}`);
    tooltip('#plain').hide();
    expect(button.getAttribute('aria-describedby')).toBe('own');
  });

  it('describes the native button of star-button, not its host', async () => {
    const { fixture, el, tooltip } = await render();
    const host = el.querySelector('#wrapped')!;
    tooltip('#wrapped').show();
    await fixture.whenStable();
    const id = document.querySelector('.star-tooltip')!.id;
    expect(host.querySelector('button')!.getAttribute('aria-describedby')).toBe(id);
    expect(host.hasAttribute('aria-describedby')).toBe(false);
    tooltip('#wrapped').hide();
    expect(host.querySelector('button')!.hasAttribute('aria-describedby')).toBe(false);
  });

  it('a popover and a drop-down merge aria-controls of their trigger', async () => {
    const { fixture, el } = await render();
    for (const selector of ['#anchor', '#menu']) {
      const trigger = el.querySelector<HTMLButtonElement>(selector)!;
      trigger.click();
      await fixture.whenStable();
      const list = trigger.getAttribute('aria-controls')!.split(' ');
      expect(list[0], selector).toBe('own');
      expect(list.length, selector).toBe(2);
      expect(document.getElementById(list[1]), selector).not.toBeNull();
      trigger.click();
      await fixture.whenStable();
      expect(trigger.getAttribute('aria-controls'), selector).toBe('own');
    }
  });

  it('starJoinIds keeps the order and drops repeated ids', () => {
    expect(starJoinIds('a b', null, 'b c', undefined, '', 'a')).toBe('a b c');
    expect(starJoinIds(null, '')).toBeNull();
  });
});
