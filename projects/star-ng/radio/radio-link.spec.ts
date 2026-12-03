import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { FormField, form, required } from '@angular/forms/signals';
import { StarField } from '@star-ng/ui/field';
import { StarRadio, StarRadioGroup, ɵStarRadioGroupRegistry } from './radio';

// Issue #222: radios that are not inside their `star-radio-group` (one radio per table row) join
// it with `group`. These tests guard the registry (lookup by id, in either creation order, and the
// clean-up), the one value of the column, document order, the tab stop, the arrow keys and the
// ARIA of the linked mode. The keyboard and the focus are also checked in a browser by
// `e2e/radio-link.spec.ts`.

interface Row {
  readonly id: string;
  readonly name: string;
  readonly locked?: boolean;
}

const ROWS: readonly Row[] = [
  { id: 'a', name: 'Contract' },
  { id: 'b', name: 'Invoice' },
  { id: 'c', name: 'Receipt' },
];

@Component({
  imports: [StarRadioGroup, StarRadio],
  template: `
    @if (showGroup()) {
      <star-radio-group
        id="primary"
        [(value)]="value"
        [disabled]="disabled()"
        [required]="required()"
        [invalid]="invalid()"
        [touched]="true"
        ariaLabelledBy="primary-col"
        (touch)="touches.set(touches() + 1)"
      />
    }
    <table [attr.dir]="dir()">
      <thead>
        <tr>
          <th scope="col">Name</th>
          <th scope="col" id="primary-col">Primary</th>
        </tr>
      </thead>
      <tbody>
        @for (row of rows(); track row.id) {
          <tr>
            <th scope="row" [id]="'name-' + row.id">{{ row.name }}</th>
            <td>
              <star-radio
                group="primary"
                [value]="row.id"
                [disabled]="!!row.locked"
                [ariaLabelledBy]="'name-' + row.id"
              />
            </td>
          </tr>
        }
      </tbody>
    </table>
  `,
})
class TableHost {
  readonly showGroup = signal(true);
  readonly rows = signal<readonly Row[]>(ROWS);
  readonly value = signal<string | null>(null);
  readonly disabled = signal(false);
  readonly required = signal(false);
  readonly invalid = signal(false);
  readonly dir = signal<'ltr' | 'rtl'>('ltr');
  readonly touches = signal(0);
}

async function setup() {
  const fixture = TestBed.createComponent(TableHost);
  await fixture.whenStable();
  const root = fixture.nativeElement as HTMLElement;
  const inputs = () => [...root.querySelectorAll<HTMLInputElement>('input[type=radio]')];
  const input = (id: string) =>
    root.querySelector<HTMLInputElement>(`input[aria-labelledby="name-${id}"]`)!;
  const group = () => root.querySelector<HTMLElement>('star-radio-group');
  const stable = () => fixture.whenStable();
  return { fixture, host: fixture.componentInstance, root, inputs, input, group, stable };
}

function key(target: HTMLElement, name: string): KeyboardEvent {
  const event = new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true });
  target.dispatchEvent(event);
  return event;
}

describe('linked radios (#222)', () => {
  it('share one value: a click selects one row and clears the others', async () => {
    const { host, inputs, input, stable } = await setup();
    expect(inputs().every((radio) => !radio.checked)).toBe(true);
    input('b').click();
    await stable();
    expect(host.value()).toBe('b');
    expect(inputs().map((radio) => radio.checked)).toEqual([false, true, false]);
    input('c').click();
    await stable();
    expect(host.value()).toBe('c');
    expect(inputs().map((radio) => radio.checked)).toEqual([false, false, true]);
    // A value set by the application checks its radio.
    host.value.set('a');
    await stable();
    expect(inputs().map((radio) => radio.checked)).toEqual([true, false, false]);
  });

  it('share one native name, so the browser keeps them mutually exclusive too', async () => {
    const { inputs } = await setup();
    const names = new Set(inputs().map((radio) => radio.name));
    expect(names.size).toBe(1);
    expect([...names][0]).not.toBe('');
  });

  it('link to a group that is created after them, and unlink when it is destroyed', async () => {
    const { host, inputs, input, stable } = await setup();
    host.showGroup.set(false);
    await stable();
    const registry = TestBed.inject(ɵStarRadioGroupRegistry);
    expect(registry.all()).toEqual([]);
    expect(inputs().every((radio) => radio.name === '' && radio.tabIndex !== -1)).toBe(true);

    host.value.set('b');
    host.showGroup.set(true);
    await stable();
    expect(registry.all().length).toBe(1);
    expect(input('b').checked).toBe(true);
    input('c').click();
    await stable();
    expect(host.value()).toBe('c');
  });

  it('take the group by reference as well as by id', async () => {
    @Component({
      imports: [StarRadioGroup, StarRadio],
      template: `
        <star-radio-group #primary [(value)]="value" />
        <ul>
          <li><star-radio [group]="primary" value="x" ariaLabel="X" /></li>
          <li><star-radio [group]="primary" value="y" ariaLabel="Y" /></li>
        </ul>
      `,
    })
    class RefHost {
      readonly value = signal<string | null>('y');
    }
    const fixture = TestBed.createComponent(RefHost);
    await fixture.whenStable();
    const radios = [...(fixture.nativeElement as HTMLElement).querySelectorAll('input')];
    expect(radios.map((radio) => radio.checked)).toEqual([false, true]);
    radios[0].click();
    await fixture.whenStable();
    expect(fixture.componentInstance.value()).toBe('x');
  });

  it('follow rows that are added and removed, in document order', async () => {
    const { fixture, host, input, stable } = await setup();
    const group = fixture.debugElement.children[0].injector.get(StarRadioGroup);
    const names = () => group.ordered().map((radio) => radio.value());
    expect(names()).toEqual(['a', 'b', 'c']);

    // A new row at the top comes last in registration order but first in document order.
    host.rows.set([{ id: 'z', name: 'Draft' }, ...ROWS]);
    await stable();
    expect(names()).toEqual(['z', 'a', 'b', 'c']);
    expect(input('z').tabIndex).toBe(0);
    expect(input('a').tabIndex).toBe(-1);

    // A removed row leaves the group.
    host.rows.set(ROWS.filter((row) => row.id !== 'b'));
    await stable();
    expect(names()).toEqual(['a', 'c']);
  });

  it('are one tab stop: the selected radio, else the first enabled one', async () => {
    const { host, inputs, input, stable } = await setup();
    const stops = () => inputs().map((radio) => radio.tabIndex);
    expect(stops()).toEqual([0, -1, -1]);
    host.value.set('c');
    await stable();
    expect(stops()).toEqual([-1, -1, 0]);
    // The first row is disabled and nothing is selected: the second row is the stop.
    host.value.set(null);
    host.rows.set([{ ...ROWS[0], locked: true }, ROWS[1], ROWS[2]]);
    await stable();
    expect(stops()).toEqual([-1, 0, -1]);
    expect(input('a').disabled).toBe(true);
  });

  it('move and select with the arrow keys in document order, skip disabled rows and wrap', async () => {
    const { host, input, stable } = await setup();
    host.rows.set([ROWS[0], { ...ROWS[1], locked: true }, ROWS[2]]);
    host.value.set('a');
    await stable();
    input('a').focus();
    const event = key(input('a'), 'ArrowDown');
    await stable();
    expect(event.defaultPrevented).toBe(true);
    expect(host.value()).toBe('c');
    expect(document.activeElement).toBe(input('c'));
    key(input('c'), 'ArrowDown');
    await stable();
    expect(host.value()).toBe('a');
    key(input('a'), 'ArrowUp');
    await stable();
    expect(host.value()).toBe('c');
    key(input('c'), 'ArrowLeft');
    await stable();
    expect(host.value()).toBe('a');
    key(input('a'), 'ArrowRight');
    await stable();
    expect(host.value()).toBe('c');
  });

  it('swap Left and Right in right-to-left, as a native radio group does', async () => {
    const { host, input, stable } = await setup();
    host.dir.set('rtl');
    host.value.set('a');
    await stable();
    key(input('a'), 'ArrowLeft');
    await stable();
    expect(host.value()).toBe('b');
    key(input('b'), 'ArrowRight');
    await stable();
    expect(host.value()).toBe('a');
  });

  it('focus(): the selected radio, else the first enabled one', async () => {
    const { fixture, host, input, stable } = await setup();
    const group = fixture.debugElement.children[0].injector.get(StarRadioGroup);
    host.rows.set([{ ...ROWS[0], locked: true }, ROWS[1], ROWS[2]]);
    await stable();
    group.focus();
    expect(document.activeElement).toBe(input('b'));
    host.value.set('c');
    await stable();
    group.focus();
    expect(document.activeElement).toBe(input('c'));
  });

  it('give the group state to every radio, and no radiogroup role to the empty group', async () => {
    const { host, inputs, group, stable } = await setup();
    expect(group()!.getAttribute('role')).toBeNull();
    expect(group()!.classList).toContain('star-radio-group--linked');
    for (const name of ['aria-labelledby', 'aria-required', 'aria-invalid', 'aria-disabled']) {
      expect(group()!.hasAttribute(name), name).toBe(false);
    }
    // The column header that would name the group describes each radio.
    expect(
      inputs().every((radio) => radio.getAttribute('aria-describedby') === 'primary-col'),
    ).toBe(true);
    host.disabled.set(true);
    host.required.set(true);
    host.invalid.set(true);
    await stable();
    for (const radio of inputs()) {
      expect(radio.disabled).toBe(true);
      expect(radio.required).toBe(true);
      expect(radio.getAttribute('aria-invalid')).toBe('true');
      // ARIA does not allow aria-required on a radio: the native required carries it.
      expect(radio.hasAttribute('aria-required')).toBe(false);
    }
  });

  it('report touch on blur to the group', async () => {
    const { host, input } = await setup();
    input('a').focus();
    input('a').blur();
    expect(host.touches()).toBe(1);
  });

  it('leave the registry when the group is destroyed with its view', async () => {
    const { fixture } = await setup();
    const registry = TestBed.inject(ɵStarRadioGroupRegistry);
    expect(registry.all().length).toBe(1);
    fixture.destroy();
    expect(registry.all()).toEqual([]);
  });

  it('a group without linked radios keeps the radiogroup role and the native keys', async () => {
    @Component({
      imports: [StarRadioGroup, StarRadio],
      template: `
        <star-radio-group ariaLabel="Plan" [(value)]="value">
          <star-radio value="a">A</star-radio>
          <star-radio value="b">B</star-radio>
        </star-radio-group>
      `,
    })
    class PlainHost {
      readonly value = signal<string | null>('a');
    }
    const fixture = TestBed.createComponent(PlainHost);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const group = root.querySelector('star-radio-group')!;
    expect(group.getAttribute('role')).toBe('radiogroup');
    expect(group.getAttribute('aria-label')).toBe('Plan');
    const radios = [...root.querySelectorAll('input')];
    expect(radios.every((radio) => !radio.hasAttribute('tabindex'))).toBe(true);
    // The browser moves the arrow keys of a native group: the radio does not cancel them.
    expect(key(radios[0], 'ArrowDown').defaultPrevented).toBe(false);
  });
});

describe('linked radios in forms (#222)', () => {
  it('bind with ngModel', async () => {
    @Component({
      imports: [FormsModule, StarRadioGroup, StarRadio],
      template: `
        <star-radio-group id="nm" [(ngModel)]="choice" />
        <star-radio group="nm" value="a" ariaLabel="A" />
        <star-radio group="nm" value="b" ariaLabel="B" />
      `,
    })
    class NgModelHost {
      choice: string | null = 'b';
    }
    const fixture = TestBed.createComponent(NgModelHost);
    await fixture.whenStable();
    await fixture.whenStable();
    const radios = [...(fixture.nativeElement as HTMLElement).querySelectorAll('input')];
    expect(radios.map((radio) => radio.checked)).toEqual([false, true]);
    radios[0].click();
    await fixture.whenStable();
    expect(fixture.componentInstance.choice).toBe('a');
  });

  it('bind with a reactive FormControl', async () => {
    @Component({
      imports: [ReactiveFormsModule, StarRadioGroup, StarRadio],
      template: `
        <star-radio-group id="rf" [formControl]="control" />
        <star-radio group="rf" value="a" ariaLabel="A" />
        <star-radio group="rf" value="b" ariaLabel="B" />
      `,
    })
    class ReactiveHost {
      readonly control = new FormControl<string | null>('a');
    }
    const fixture = TestBed.createComponent(ReactiveHost);
    await fixture.whenStable();
    const radios = [...(fixture.nativeElement as HTMLElement).querySelectorAll('input')];
    expect(radios.map((radio) => radio.checked)).toEqual([true, false]);
    radios[1].click();
    await fixture.whenStable();
    expect(fixture.componentInstance.control.value).toBe('b');
    fixture.componentInstance.control.disable();
    await fixture.whenStable();
    expect(radios.every((radio) => radio.disabled)).toBe(true);
  });

  it('bind with Signal Forms, and a star-field label click focuses the selected radio', async () => {
    @Component({
      imports: [FormField, StarField, StarRadioGroup, StarRadio],
      template: `
        <star-field label="Primary document">
          <star-radio-group id="sf" [formField]="f.primary" />
        </star-field>
        <star-radio group="sf" value="a" ariaLabel="A" />
        <star-radio group="sf" value="b" ariaLabel="B" />
      `,
    })
    class SignalFormHost {
      readonly model = signal({ primary: 'b' as string | null });
      readonly f = form(this.model, (p) => required(p.primary));
    }
    const fixture = TestBed.createComponent(SignalFormHost);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const radios = [...root.querySelectorAll('input')];
    expect(radios.map((radio) => radio.checked)).toEqual([false, true]);
    expect(radios.every((radio) => radio.required)).toBe(true);
    radios[0].click();
    await fixture.whenStable();
    expect(fixture.componentInstance.model().primary).toBe('a');
    // The label of the field describes each radio, since the group element has no role.
    const label = root.querySelector<HTMLLabelElement>('.star-field label, label')!;
    expect(radios[0].getAttribute('aria-describedby')).toContain(label.id);
    label.click();
    await fixture.whenStable();
    expect(document.activeElement).toBe(radios[0]);
  });
});
