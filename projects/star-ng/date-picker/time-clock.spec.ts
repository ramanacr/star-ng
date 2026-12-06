import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { StarDatePicker, StarDateRangePicker } from './date-picker';
import { provideStarDatePickerDefaults } from './date-picker-defaults';
import type { StarDateRange } from './date-utils';
import { StarTimePicker } from './time-picker';

@Component({
  imports: [StarTimePicker],
  template: `
    <star-time-picker
      ariaLabel="Cut-off"
      timePanel="clock"
      [min]="min()"
      max="18:00"
      [stepMinute]="stepMinute()"
      [showSeconds]="showSeconds()"
      [hourFormat]="hourFormat()"
      [(value)]="cutOff"
    />
  `,
})
class Host {
  readonly cutOff = signal<string | null>('09:30');
  readonly hourFormat = signal<'12' | '24'>('24');
  readonly min = signal('08:00');
  readonly stepMinute = signal(15);
  readonly showSeconds = signal(false);
}

@Component({
  imports: [StarTimePicker],
  template: `<star-time-picker ariaLabel="Start" [(value)]="start" />`,
})
class DefaultHost {
  readonly start = signal<string | null>('10:00');
}

describe('time picker clock panel', () => {
  async function setup(change?: (host: Host) => void) {
    const fixture = TestBed.createComponent(Host);
    change?.(fixture.componentInstance);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    const open = async () => {
      el.querySelector<HTMLButtonElement>('.star-date__toggle')!.click();
      await fixture.whenStable();
      await new Promise((resolve) => setTimeout(resolve));
      await fixture.whenStable();
    };
    const settle = () => fixture.whenStable();
    return { fixture, host: fixture.componentInstance, open, settle };
  }

  const dial = () => document.querySelector<HTMLElement>('.star-time-clock__dial')!;
  const segment = (part: string) =>
    document.querySelector<HTMLButtonElement>(`.star-time-clock__segment[data-part="${part}"]`)!;
  const number = (value: number) =>
    dial().querySelector<HTMLElement>(`.star-time-clock__number[data-value="${value}"]`)!;
  const key = (name: string) =>
    dial().dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true }));
  /** A pointer at an angle (degrees from 12 o'clock) and a distance (fraction of the radius). */
  function pointerAt(type: string, angle: number, distance = 0.8): void {
    const element = dial();
    element.getBoundingClientRect = () =>
      ({ left: 0, top: 0, width: 200, height: 200, right: 200, bottom: 200 }) as DOMRect;
    const rad = (angle * Math.PI) / 180;
    const init = {
      bubbles: true,
      button: 0,
      clientX: 100 + 100 * distance * Math.sin(rad),
      clientY: 100 - 100 * distance * Math.cos(rad),
    };
    const event =
      typeof PointerEvent === 'function'
        ? new PointerEvent(type, { ...init, pointerId: 1 })
        : Object.assign(new MouseEvent(type, init), { pointerId: 1 });
    element.dispatchEvent(event);
  }

  afterEach(() => document.querySelectorAll('.star-time__panel').forEach((item) => item.remove()));

  it('shows a clock face instead of the columns, with the dial focused as a slider', async () => {
    const { open } = await setup();
    await open();
    expect(document.querySelector('.star-time__column')).toBeNull();
    expect(document.querySelector('.star-time__panel--clock')).not.toBeNull();
    expect(dial().getAttribute('role')).toBe('slider');
    expect(document.activeElement).toBe(dial());
    expect(dial().getAttribute('aria-label')).toBe('Hour');
    expect(dial().getAttribute('aria-valuenow')).toBe('9');
    expect(segment('hour').textContent!.trim()).toBe('09');
    expect(segment('minute').textContent!.trim()).toBe('30');
    expect(segment('hour').getAttribute('aria-pressed')).toBe('true');
  });

  it('24-hour clock: hours 0–11 outside, 12–23 on the inner ring; limits are dimmed', async () => {
    const { open } = await setup();
    await open();
    expect(dial().querySelectorAll('.star-time-clock__number')).toHaveLength(24);
    expect(number(0).textContent!.trim()).toBe('00');
    expect(number(15).classList).toContain('star-time-clock__number--inner');
    expect(number(3).classList).not.toContain('star-time-clock__number--inner');
    expect(number(7).classList).toContain('star-time-clock__number--disabled');
    expect(number(19).classList).toContain('star-time-clock__number--disabled');
    expect(number(9).classList).toContain('star-time-clock__number--selected');
  });

  it('a pick on the dial sets the hour, and lifting the pointer goes on to the minutes', async () => {
    const { host, open, settle } = await setup();
    await open();
    // 3 o'clock on the inner ring: 15.
    pointerAt('pointerdown', 90, 0.5);
    await settle();
    expect(host.cutOff()).toBe('15:30');
    // Dragging to 2 o'clock on the outer ring: 2 is outside the limits, so the hour stays.
    pointerAt('pointermove', 60, 0.8);
    await settle();
    expect(host.cutOff()).toBe('15:30');
    pointerAt('pointerup', 60, 0.8);
    await settle();
    expect(dial().getAttribute('aria-label')).toBe('Minute');
    expect(dial().getAttribute('data-view')).toBe('minute');
    // Minute 20 is off the 15-minute step: the pointer snaps to 15.
    pointerAt('pointerdown', 120);
    pointerAt('pointerup', 120);
    await settle();
    expect(host.cutOff()).toBe('15:15');
    // The last part: the dial stays on the minutes.
    expect(dial().getAttribute('data-view')).toBe('minute');
  });

  it('the arrow keys move to the next time that can be chosen; Enter goes to the minutes', async () => {
    const { host, open, settle } = await setup();
    await open();
    key('ArrowUp');
    await settle();
    expect(host.cutOff()).toBe('10:30');
    key('Home');
    await settle();
    expect(host.cutOff()).toBe('08:30');
    key('End');
    await settle();
    // 18:30 is after the latest time: the nearest time that can be chosen is 18:00.
    expect(host.cutOff()).toBe('18:00');
    key('Enter');
    await settle();
    expect(dial().getAttribute('aria-label')).toBe('Minute');
    expect(dial().getAttribute('aria-valuemax')).toBe('0');
    segment('hour').click();
    await settle();
    key('ArrowDown');
    await settle();
    expect(host.cutOff()).toBe('17:00');
    segment('minute').click();
    await settle();
    key('ArrowRight');
    await settle();
    expect(host.cutOff()).toBe('17:15');
    expect(dial().getAttribute('aria-valuetext')).toBe('15');
  });

  it('12-hour clock: one ring of 1–12 and an am / pm choice', async () => {
    const { host, open, settle } = await setup((h) => h.hourFormat.set('12'));
    await open();
    expect(dial().querySelectorAll('.star-time-clock__number')).toHaveLength(12);
    // The morning: 12 o'clock is hour 0, and the afternoon hours are not on the dial.
    expect(number(0).textContent!.trim()).toBe('12');
    expect(number(12)).toBeNull();
    expect(number(9).textContent!.trim()).toBe('9');
    expect(segment('hour').textContent!.trim()).toBe('9');
    const periods = [...document.querySelectorAll<HTMLButtonElement>('.star-time-clock__period')];
    expect(periods.map((item) => item.getAttribute('aria-pressed'))).toEqual(['true', 'false']);
    expect(dial().getAttribute('aria-valuetext')).toMatch(/^9 /);
    periods[1].click();
    await settle();
    expect(host.cutOff()).toBe('18:00');
    expect(number(18)).not.toBeNull();
    expect(number(18).textContent!.trim()).toBe('6');
  });

  it('minutes between the numbers show a dot on the knob; seconds get their own view', async () => {
    const { host, open, settle } = await setup((h) => {
      h.stepMinute.set(1);
      h.showSeconds.set(true);
      h.cutOff.set('09:07:00');
    });
    await open();
    segment('minute').click();
    await settle();
    expect(document.querySelector('.star-time-clock__knob--dot')).not.toBeNull();
    key('Enter');
    await settle();
    expect(dial().getAttribute('aria-label')).toBe('Second');
    key('ArrowUp');
    await settle();
    expect(host.cutOff()).toBe('09:07:01');
  });

  it('without a value the header shows dashes and the first key chooses the first time', async () => {
    const { host, open, settle } = await setup((h) => h.cutOff.set(null));
    await open();
    expect(segment('hour').textContent!.trim()).toBe('--');
    expect(document.querySelector('.star-time-clock__hand')).toBeNull();
    key('ArrowUp');
    await settle();
    expect(host.cutOff()).toBe('08:00');
  });

  it('the panel of every time picker follows timePanel of provideStarDatePickerDefaults', async () => {
    TestBed.configureTestingModule({
      providers: [provideStarDatePickerDefaults({ timePanel: 'clock' })],
    });
    const fixture = TestBed.createComponent(DefaultHost);
    await fixture.whenStable();
    (fixture.nativeElement as HTMLElement)
      .querySelector<HTMLButtonElement>('.star-date__toggle')!
      .click();
    await fixture.whenStable();
    expect(document.querySelector('.star-time-clock__dial')).not.toBeNull();
  });
});

@Component({
  imports: [StarDatePicker, StarDateRangePicker],
  template: `
    <star-date-picker
      locale="en-GB"
      showTime
      timePanel="clock"
      hourFormat="24"
      ariaLabel="Pickup"
      [stepMinute]="15"
      [(value)]="pickup"
    />
    <star-date-range-picker
      locale="en-GB"
      showTime
      timePanel="clock"
      ariaLabel="Stay"
      [(value)]="stay"
    />
  `,
})
class DateHost {
  readonly pickup = signal<Date | null>(null);
  readonly stay = signal<StarDateRange<Date> | null>({
    start: new Date(2026, 10, 20, 14, 0),
    end: new Date(2026, 10, 22, 11, 0),
  });
}

describe('date pickers with showTime and timePanel="clock"', () => {
  async function setup(index: number) {
    const fixture = TestBed.createComponent(DateHost);
    await fixture.whenStable();
    const input = (fixture.nativeElement as HTMLElement).querySelectorAll('input')[index];
    input.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowDown', altKey: true, bubbles: true }),
    );
    await fixture.whenStable();
    return { fixture, host: fixture.componentInstance };
  }
  const dialIn = (label: string) =>
    document.querySelector<HTMLElement>(
      `.star-date__time-field[aria-label="${label}"] .star-time-clock__dial`,
    )!;

  afterEach(() => document.querySelectorAll('.star-date__panel').forEach((item) => item.remove()));

  it('shows a clock instead of the columns; it waits for a date, then sets its time', async () => {
    const { fixture, host } = await setup(0);
    expect(document.querySelector('.star-date__panel--clock')).not.toBeNull();
    expect(document.querySelector('.star-date__time star-time-columns')).toBeNull();
    const dial = dialIn('Time');
    expect(dial.getAttribute('aria-disabled')).toBe('true');
    expect(dial.getAttribute('tabindex')).toBe('-1');

    host.pickup.set(new Date(2026, 10, 22, 9, 0));
    await fixture.whenStable();
    expect(dial.getAttribute('aria-disabled')).toBeNull();
    dial.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true }));
    await fixture.whenStable();
    expect(host.pickup()).toEqual(new Date(2026, 10, 22, 10, 0));
    dial.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    await fixture.whenStable();
    dial.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true }));
    await fixture.whenStable();
    // stepMinute 15.
    expect(host.pickup()).toEqual(new Date(2026, 10, 22, 10, 15));
  });

  it('a range has a start and an end clock', async () => {
    const { fixture, host } = await setup(1);
    expect(document.querySelectorAll('.star-date__time .star-time-clock')).toHaveLength(2);
    dialIn('End time').dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true }),
    );
    await fixture.whenStable();
    expect(host.stay()?.end).toEqual(new Date(2026, 10, 22, 12, 0));
    expect(host.stay()?.start).toEqual(new Date(2026, 10, 20, 14, 0));
  });
});
