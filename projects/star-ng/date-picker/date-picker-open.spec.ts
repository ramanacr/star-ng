import { Component, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { StarDatePicker, StarDateRangePicker, StarMultiDatePicker } from './date-picker';
import { provideStarDatePickerDefaults } from './date-picker-defaults';
import { StarDateRange } from './date-utils';
import { StarPartialDate } from './partial-date';
import { StarPartialDatePicker } from './partial-date-picker';

@Component({
  imports: [StarDatePicker, StarDateRangePicker, StarMultiDatePicker, StarPartialDatePicker],
  template: `
    <star-date-picker
      #single
      locale="en-GB"
      ariaLabel="Date"
      [(value)]="date"
      [showButton]="showButton()"
      [openOnClick]="openOnClick()"
      [defaultDate]="defaultDate()"
      [minDate]="min()"
      [maxDate]="max()"
      (valueChange)="emitted = emitted + 1"
    />
    <star-date-range-picker
      locale="en-GB"
      ariaLabel="Range"
      [(value)]="range"
      [showButton]="showButton()"
      [defaultDate]="defaultDate()"
    />
    <star-multi-date-picker
      locale="en-GB"
      ariaLabel="Dates"
      [(value)]="dates"
      [showButton]="showButton()"
      [defaultDate]="defaultDate()"
    />
    <star-partial-date-picker
      locale="en-GB"
      ariaLabel="Partial"
      [(value)]="partial"
      [showButton]="showButton()"
    />
  `,
})
class Host {
  readonly single = viewChild.required<StarDatePicker>('single');
  readonly date = signal<Date | null>(null);
  readonly range = signal<StarDateRange | null>(null);
  readonly dates = signal<readonly Date[]>([]);
  readonly partial = signal<StarPartialDate | null>(null);
  readonly showButton = signal(true);
  readonly openOnClick = signal(false);
  readonly defaultDate = signal<Date | null>(null);
  readonly min = signal<Date | null>(null);
  readonly max = signal<Date | null>(null);
  emitted = 0;
}

@Component({
  imports: [StarDatePicker],
  template: `<star-date-picker locale="en-GB" ariaLabel="Date" />`,
})
class PlainHost {}

function inputs(el: HTMLElement): HTMLInputElement[] {
  return [...el.querySelectorAll<HTMLInputElement>('.star-date__input')];
}

function panel(): HTMLElement | null {
  return document.querySelector<HTMLElement>('.star-date__panel');
}

function shows(day: string): boolean {
  return document.querySelector(`.star-date__panel [data-date="${day}"]`) !== null;
}

function key(target: Element, key: string, init: KeyboardEventInit = {}): void {
  target.dispatchEvent(
    new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init }),
  );
}

async function setup(change?: (host: Host) => void) {
  const fixture = TestBed.createComponent(Host);
  change?.(fixture.componentInstance);
  await fixture.whenStable();
  return { fixture, host: fixture.componentInstance, el: fixture.nativeElement as HTMLElement };
}

describe('date picker showButton and openOnClick', () => {
  it('shows the calendar button by default', async () => {
    const { el } = await setup();
    expect(el.querySelectorAll('[data-star-part=toggleButton]').length).toBe(4);
    expect(el.querySelector('.star-date--no-button')).toBeNull();
  });

  it('with showButton false, renders no button on the single, range, multi and partial pickers', async () => {
    const { el } = await setup((host) => host.showButton.set(false));
    expect(el.querySelectorAll('.star-date').length).toBe(4);
    expect(el.querySelectorAll('[data-star-part=toggleButton]').length).toBe(0);
    expect(el.querySelectorAll('.star-date--no-button').length).toBe(4);
  });

  it('still opens with Down arrow, Alt+Down arrow and openPanel()', async () => {
    const { fixture, host, el } = await setup((h) => h.showButton.set(false));
    const [single, range, multi, partial] = inputs(el);

    key(single, 'ArrowDown');
    await fixture.whenStable();
    expect(panel()).not.toBeNull();
    key(panel()!, 'Escape');
    await fixture.whenStable();
    expect(panel()).toBeNull();

    for (const input of [range, multi, partial]) {
      key(input, 'ArrowDown', { altKey: true });
      await fixture.whenStable();
      expect(panel()).not.toBeNull();
      key(panel()!, 'Escape');
      await fixture.whenStable();
      expect(panel()).toBeNull();
    }

    host.single().openPanel();
    await fixture.whenStable();
    expect(panel()).not.toBeNull();
  });

  it('a click in the field does not open the popup without openOnClick', async () => {
    const { fixture, el } = await setup((h) => h.showButton.set(false));
    inputs(el)[0].click();
    await fixture.whenStable();
    expect(panel()).toBeNull();
  });

  it('with openOnClick, a click in the field opens the popup and a second click closes it', async () => {
    const { fixture, el } = await setup((h) => {
      h.showButton.set(false);
      h.openOnClick.set(true);
    });
    const single = inputs(el)[0];
    single.click();
    await fixture.whenStable();
    expect(panel()).not.toBeNull();
    single.click();
    await fixture.whenStable();
    expect(panel()).toBeNull();
  });

  it('takes showButton and openOnClick from provideStarDatePickerDefaults', async () => {
    TestBed.configureTestingModule({
      providers: [provideStarDatePickerDefaults({ showButton: false, openOnClick: true })],
    });
    const fixture = TestBed.createComponent(PlainHost);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('[data-star-part=toggleButton]')).toBeNull();
    inputs(el)[0].click();
    await fixture.whenStable();
    expect(panel()).not.toBeNull();
  });
});

describe('date picker defaultDate', () => {
  it('opens on the month of defaultDate when the value is empty, and emits no value', async () => {
    const { fixture, host, el } = await setup((h) => h.defaultDate.set(new Date(2031, 2, 10)));
    host.single().openPanel();
    await fixture.whenStable();
    expect(shows('2031-03-10')).toBe(true);
    expect(document.querySelector('.star-calendar__title')?.textContent).toContain('March');
    expect(document.querySelector('.star-date__panel [aria-selected=true]')).toBeNull();
    expect(host.date()).toBeNull();
    expect(host.emitted).toBe(0);
    expect(inputs(el)[0].value).toBe('');
  });

  it('opens on the month of the value when there is one', async () => {
    const { fixture, host } = await setup((h) => {
      h.defaultDate.set(new Date(2031, 2, 10));
      h.date.set(new Date(2026, 6, 4));
    });
    host.single().openPanel();
    await fixture.whenStable();
    expect(shows('2026-07-04')).toBe(true);
    expect(shows('2031-03-10')).toBe(false);
  });

  it('opens on the nearest allowed month when defaultDate is outside minDate and maxDate', async () => {
    const { fixture, host } = await setup((h) => {
      h.defaultDate.set(new Date(2020, 0, 1));
      h.min.set(new Date(2027, 4, 20));
    });
    host.single().openPanel();
    await fixture.whenStable();
    expect(document.querySelector('.star-calendar__title')?.textContent).toContain('May');
    expect(shows('2027-05-20')).toBe(true);
    host.single().closePanel();
    host.min.set(null);
    host.defaultDate.set(new Date(2040, 0, 1));
    host.max.set(new Date(2028, 8, 3));
    await fixture.whenStable();
    host.single().openPanel();
    await fixture.whenStable();
    expect(document.querySelector('.star-calendar__title')?.textContent).toContain('September');
    expect(shows('2028-09-03')).toBe(true);
    expect(host.date()).toBeNull();
  });

  it('applies to the range and the multiple-date picker', async () => {
    const { fixture, host, el } = await setup((h) => h.defaultDate.set(new Date(2032, 10, 5)));
    const [, range, multi] = inputs(el);
    key(range, 'ArrowDown');
    await fixture.whenStable();
    expect(shows('2032-11-05')).toBe(true);
    key(panel()!, 'Escape');
    await fixture.whenStable();
    key(multi, 'ArrowDown');
    await fixture.whenStable();
    expect(shows('2032-11-05')).toBe(true);
    expect(host.range()).toBeNull();
    expect(host.dates()).toEqual([]);
  });
});
