import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { form, FormField, required } from '@angular/forms/signals';
import { provideStarUiText, StarAnnouncer } from '@star-ng/ui/core';
import { StarDatePicker, StarDateRangePicker, StarMultiDatePicker } from './date-picker';
import { provideStarDatePickerDefaults } from './date-picker-defaults';
import {
  STAR_DATE_SHORTCUTS,
  StarDateShortcuts,
  starShortcutDate,
  starShortcutKeys,
} from './date-shortcuts';
import { StarDateRange } from './date-utils';
import { StarPartialDate } from './partial-date';
import { StarPartialDatePicker } from './partial-date-picker';

/** Today in these tests: Monday 16 November 2026, 14:37. */
const NOW = new Date(2026, 10, 16, 14, 37, 21);

@Component({
  imports: [StarDatePicker],
  template: `<star-date-picker
    locale="en-GB"
    ariaLabel="Date"
    [(value)]="value"
    [minDate]="minDate()"
    [maxDate]="maxDate()"
    [disabledDays]="disabledDays()"
    [dateDisabled]="dateDisabled()"
    [shortcuts]="shortcuts()"
    [view]="view()"
    [showTime]="showTime()"
    [stepMinute]="5"
    [minTime]="minTime()"
    [readonlyInput]="readonlyInput()"
    [dataType]="dataType()"
    (dateSelect)="selected.push($event)"
    (touch)="touches.set(touches() + 1)"
  />`,
})
class DateHost {
  readonly value = signal<Date | string | null>(null);
  readonly minDate = signal<Date | null>(null);
  readonly maxDate = signal<Date | null>(null);
  readonly disabledDays = signal<readonly number[]>([]);
  readonly dateDisabled = signal<((date: Date) => boolean) | null>(null);
  readonly shortcuts = signal<StarDateShortcuts | false>(STAR_DATE_SHORTCUTS);
  readonly view = signal<'day' | 'month' | 'year'>('day');
  readonly showTime = signal(false);
  readonly minTime = signal<string | null>(null);
  readonly readonlyInput = signal(false);
  readonly dataType = signal<'date' | 'string'>('date');
  readonly selected: Date[] = [];
  readonly touches = signal(0);
}

@Component({
  imports: [StarPartialDatePicker],
  template: `<star-partial-date-picker
    locale="en-US"
    datePattern="dd-MMM-yyyy"
    ariaLabel="Start"
    [(value)]="value"
    [precisions]="precisions()"
    [minDate]="minDate()"
    [maxDate]="maxDate()"
    [shortcuts]="shortcuts()"
    (dateSelect)="selected.push($event)"
  />`,
})
class PartialHost {
  readonly value = signal<StarPartialDate | null>(null);
  readonly precisions = signal<readonly ('day' | 'month' | 'year')[]>(['day', 'month', 'year']);
  readonly minDate = signal<Date | null>(null);
  readonly maxDate = signal<Date | null>(null);
  readonly shortcuts = signal<StarDateShortcuts | false>(STAR_DATE_SHORTCUTS);
  readonly selected: StarPartialDate[] = [];
}

@Component({
  imports: [StarDateRangePicker, StarMultiDatePicker],
  template: `
    <star-date-range-picker locale="en-GB" ariaLabel="Range" [(value)]="range" />
    <star-multi-date-picker locale="en-GB" ariaLabel="Several" [(value)]="several" />
  `,
})
class OtherHost {
  readonly range = signal<StarDateRange | null>(null);
  readonly several = signal<readonly Date[]>([]);
}

@Component({
  imports: [StarDatePicker, FormField],
  template: `<star-date-picker locale="en-GB" ariaLabel="Date" [formField]="model.day" />`,
})
class FormHost {
  readonly data = signal<{ day: Date | null }>({ day: null });
  readonly model = form(this.data, (path) => {
    required(path.day);
  });
}

/** Fires a keydown on `input`; returns the event, to read `defaultPrevented`. */
function press(input: Element, key: string, init: KeyboardEventInit = {}): KeyboardEvent {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init });
  input.dispatchEvent(event);
  return event;
}

function type(input: HTMLInputElement, text: string): void {
  input.value = text;
  input.dispatchEvent(new Event('input'));
}

function inputOf(fixture: { nativeElement: HTMLElement }, index = 0): HTMLInputElement {
  return fixture.nativeElement.querySelectorAll<HTMLInputElement>('input.star-date__input')[index];
}

/** The messages that `StarAnnouncer` was asked to announce. */
function said(): string[] {
  const messages: string[] = [];
  const announcer = TestBed.inject(StarAnnouncer);
  announcer.announce = ((message: string) => {
    messages.push(message);
    return Promise.resolve();
  }) as typeof announcer.announce;
  return messages;
}

async function setup() {
  const fixture = TestBed.createComponent(DateHost);
  await fixture.whenStable();
  return { fixture, host: fixture.componentInstance, input: inputOf(fixture), said: said() };
}

describe('date shortcuts', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(NOW);
  });
  afterEach(() => vi.useRealTimers());

  describe('helpers', () => {
    it('lower-cases the keys, ignores unusable ones and gives null when none is left', () => {
      expect([...starShortcutKeys({ P: 'yesterday', Y: 'tomorrow' })!]).toEqual([
        ['p', 'yesterday'],
        ['y', 'tomorrow'],
      ]);
      expect(starShortcutKeys({ ab: 'today', x: 'next' as never })).toBeNull();
      expect(starShortcutKeys({})).toBeNull();
      expect(starShortcutKeys(false)).toBeNull();
    });

    it('gives the local calendar day relative to the date of today', () => {
      expect(starShortcutDate('yesterday')).toEqual(new Date(2026, 10, 15));
      expect(starShortcutDate('today')).toEqual(new Date(2026, 10, 16));
      expect(starShortcutDate('tomorrow')).toEqual(new Date(2026, 10, 17));
      // The end of a month and a year.
      expect(starShortcutDate('tomorrow', new Date(2026, 11, 31, 23, 59))).toEqual(
        new Date(2027, 0, 1),
      );
      expect(starShortcutDate('yesterday', new Date(2026, 2, 1, 0, 0))).toEqual(
        new Date(2026, 1, 28),
      );
    });
  });

  describe('star-date-picker', () => {
    it.each([
      ['p', new Date(2026, 10, 15)],
      ['P', new Date(2026, 10, 15)],
      ['t', new Date(2026, 10, 16)],
      ['T', new Date(2026, 10, 16)],
      ['n', new Date(2026, 10, 17)],
      ['N', new Date(2026, 10, 17)],
    ])('%s sets %s on an empty field and is not typed', async (key, expected) => {
      const { fixture, host, input } = await setup();
      const event = press(input, key);
      expect(event.defaultPrevented).toBe(true);
      await fixture.whenStable();
      expect(host.value()).toEqual(expected);
      expect(input.value).toBe(`${String(expected.getDate()).padStart(2, '0')}/11/2026`);
      expect(host.selected).toEqual([expected]);
    });

    it('counts Shift alone as the capital letter', async () => {
      const { fixture, host, input } = await setup();
      expect(press(input, 'T', { shiftKey: true }).defaultPrevented).toBe(true);
      await fixture.whenStable();
      expect(host.value()).toEqual(new Date(2026, 10, 16));
    });

    it('is relative to today: a key does nothing new, and the letter is typed in a field with text', async () => {
      const { fixture, host, input } = await setup();
      press(input, 'n');
      await fixture.whenStable();
      expect(input.value).toBe('17/11/2026');
      // The field now has text: the key behaves as before and the value stays.
      const again = press(input, 'p');
      expect(again.defaultPrevented).toBe(false);
      await fixture.whenStable();
      expect(host.value()).toEqual(new Date(2026, 10, 17));
      // Clearing the text and pressing a key sets the day relative to today, not to the value.
      type(input, '');
      press(input, 't');
      await fixture.whenStable();
      expect(host.value()).toEqual(new Date(2026, 10, 16));
    });

    it('leaves a field with text, and typed text of any kind, as before', async () => {
      const { fixture, host, input } = await setup();
      type(input, '1');
      const event = press(input, 't');
      expect(event.defaultPrevented).toBe(false);
      await fixture.whenStable();
      expect(host.value()).toBeNull();
      expect(input.value).toBe('1');
    });

    it.each([
      ['Control', { ctrlKey: true }],
      ['Alt', { altKey: true }],
      ['Meta', { metaKey: true }],
      ['Control and Shift', { ctrlKey: true, shiftKey: true }],
      ['AltGr (Control and Alt)', { ctrlKey: true, altKey: true }],
    ])('passes %s combinations through', async (_name, init) => {
      const { fixture, host, input } = await setup();
      for (const key of ['t', 'p', 'n', 'T']) {
        expect(press(input, key, init).defaultPrevented).toBe(false);
      }
      await fixture.whenStable();
      expect(host.value()).toBeNull();
    });

    it('does not act while the text is being composed', async () => {
      const { host, input } = await setup();
      expect(press(input, 't', { isComposing: true }).defaultPrevented).toBe(false);
      expect(host.value()).toBeNull();
    });

    it('ignores other keys and does not open the popup', async () => {
      const { fixture, host, input } = await setup();
      for (const key of ['x', '1', 'Tab', 'Enter', 'Shift']) press(input, key);
      press(input, 't');
      await fixture.whenStable();
      expect(host.value()).toEqual(new Date(2026, 10, 16));
      expect(document.querySelector('.star-date__panel')).toBeNull();
      expect(fixture.nativeElement.querySelector('.star-date--open')).toBeNull();
    });

    it('does not act in the open popup', async () => {
      const { fixture, host, input } = await setup();
      press(input, 'ArrowDown');
      await fixture.whenStable();
      expect(document.querySelector('.star-date__panel')).not.toBeNull();
      // From the input while the popup is open.
      expect(press(input, 't').defaultPrevented).toBe(false);
      // From the calendar: the key reaches no handler of the field.
      const day = document.querySelector<HTMLElement>('.star-calendar__day[tabindex="0"]')!;
      expect(press(day, 't').defaultPrevented).toBe(false);
      await fixture.whenStable();
      expect(host.value()).toBeNull();
    });

    it('does not act in a read-only picker or a picker that only picks', async () => {
      const { fixture, host, input } = await setup();
      host.readonlyInput.set(true);
      await fixture.whenStable();
      expect(press(input, 't').defaultPrevented).toBe(false);
      expect(host.value()).toBeNull();
    });

    it('commits as a pick does: model, value text, change event, validity and touched', async () => {
      const fixture = TestBed.createComponent(FormHost);
      await fixture.whenStable();
      const input = inputOf(fixture);
      expect(fixture.componentInstance.model().valid()).toBe(false);
      press(input, 't');
      await fixture.whenStable();
      expect(fixture.componentInstance.data().day).toEqual(new Date(2026, 10, 16));
      expect(fixture.componentInstance.model().valid()).toBe(true);
      expect(input.value).toBe('16/11/2026');
      // Touched fires as it does after a pick: when the field loses the focus.
      expect(fixture.componentInstance.model.day().touched()).toBe(false);
      input.dispatchEvent(new Event('blur'));
      await fixture.whenStable();
      expect(fixture.componentInstance.model.day().touched()).toBe(true);
    });

    it('emits dateSelect and then touch on blur, like a pick in the calendar', async () => {
      const { fixture, host, input } = await setup();
      press(input, 'n');
      await fixture.whenStable();
      expect(host.selected).toEqual([new Date(2026, 10, 17)]);
      expect(host.touches()).toBe(0);
      input.dispatchEvent(new Event('blur'));
      expect(host.touches()).toBe(1);
    });

    it('writes ISO text with dataType string', async () => {
      const { fixture, host, input } = await setup();
      host.dataType.set('string');
      await fixture.whenStable();
      press(input, 'p');
      await fixture.whenStable();
      expect(host.value()).toBe('2026-11-15');
    });

    describe('days that are not allowed', () => {
      it.each([
        ['yesterday', 'p', 'Yesterday is not available'],
        ['today', 't', 'Today is not available'],
        ['tomorrow', 'n', 'Tomorrow is not available'],
      ])(
        '%s: nothing is set, the key is not typed and it is announced',
        async (_day, key, text) => {
          const { fixture, host, input, said } = await setup();
          // Only the 1st to the 3rd of the month are allowed.
          host.minDate.set(new Date(2026, 10, 1));
          host.maxDate.set(new Date(2026, 10, 3));
          await fixture.whenStable();
          const event = press(input, key);
          await fixture.whenStable();
          expect(event.defaultPrevented).toBe(true);
          expect(host.value()).toBeNull();
          expect(input.value).toBe('');
          expect(said).toEqual([text]);
        },
      );

      it('respects minDate: today is allowed, yesterday is not', async () => {
        const { fixture, host, input, said } = await setup();
        host.minDate.set(new Date(2026, 10, 16));
        await fixture.whenStable();
        press(input, 'p');
        expect(host.value()).toBeNull();
        expect(said).toEqual(['Yesterday is not available']);
        press(input, 't');
        await fixture.whenStable();
        expect(host.value()).toEqual(new Date(2026, 10, 16));
        expect(said).toHaveLength(1);
      });

      it('respects maxDate: today is allowed, tomorrow is not', async () => {
        const { fixture, host, input, said } = await setup();
        host.maxDate.set(new Date(2026, 10, 16));
        await fixture.whenStable();
        press(input, 'n');
        expect(host.value()).toBeNull();
        expect(said).toEqual(['Tomorrow is not available']);
      });

      it('respects disabledDays and the dateDisabled filter', async () => {
        const { fixture, host, input, said } = await setup();
        // 16 November 2026 is a Monday; 15 is a Sunday.
        host.disabledDays.set([0]);
        host.dateDisabled.set((date) => date.getDate() === 17);
        await fixture.whenStable();
        press(input, 'p');
        press(input, 'n');
        expect(host.value()).toBeNull();
        expect(said).toEqual(['Yesterday is not available', 'Tomorrow is not available']);
        press(input, 't');
        await fixture.whenStable();
        expect(host.value()).toEqual(new Date(2026, 10, 16));
      });

      it('announces every press, so a repeated try is read again', async () => {
        const { fixture, host, input, said } = await setup();
        host.maxDate.set(new Date(2026, 10, 1));
        await fixture.whenStable();
        press(input, 't');
        press(input, 't');
        expect(said).toEqual(['Today is not available', 'Today is not available']);
      });

      it('announces in the language of the UI texts', async () => {
        TestBed.configureTestingModule({
          providers: [provideStarUiText({ dateTomorrowUnavailable: 'Morgen ist nicht verfügbar' })],
        });
        const { fixture, host, input, said } = await setup();
        host.maxDate.set(new Date(2026, 10, 16));
        await fixture.whenStable();
        press(input, 'n');
        expect(said).toEqual(['Morgen ist nicht verfügbar']);
      });
    });

    describe('with a time', () => {
      it('takes the time of a click on a day: the current time rounded to the steps', async () => {
        const { fixture, host, input } = await setup();
        host.showTime.set(true);
        await fixture.whenStable();
        press(input, 'n');
        await fixture.whenStable();
        // 14:37:21 now, stepMinute 5: 14:35, no seconds.
        expect(host.value()).toEqual(new Date(2026, 10, 17, 14, 35, 0));
        expect(input.value).toContain('17/11/2026');
        expect(input.value).toContain('14:35');
      });

      it('keeps the time of a value when only the text was cleared, as a click does', async () => {
        const { fixture, host, input } = await setup();
        host.showTime.set(true);
        host.value.set(new Date(2026, 10, 20, 9, 5, 0));
        await fixture.whenStable();
        type(input, '');
        press(input, 'p');
        await fixture.whenStable();
        expect(host.value()).toEqual(new Date(2026, 10, 15, 9, 5, 0));
      });

      it('moves the time into minTime, as a click does', async () => {
        const { fixture, host, input } = await setup();
        host.showTime.set(true);
        host.minTime.set('16:00');
        await fixture.whenStable();
        press(input, 't');
        await fixture.whenStable();
        expect(host.value()).toEqual(new Date(2026, 10, 16, 16, 0, 0));
      });

      it('writes ISO date and time with dataType string', async () => {
        const { fixture, host, input } = await setup();
        host.showTime.set(true);
        host.dataType.set('string');
        await fixture.whenStable();
        press(input, 't');
        await fixture.whenStable();
        expect(host.value()).toBe('2026-11-16T14:35');
      });
    });

    describe('settings', () => {
      it('takes custom keys, matched without regard to case', async () => {
        const { fixture, host, input } = await setup();
        host.shortcuts.set({ Y: 'yesterday', '+': 'tomorrow', '.': 'today' });
        await fixture.whenStable();
        // The default keys are no longer shortcuts.
        expect(press(input, 't').defaultPrevented).toBe(false);
        expect(press(input, 'n').defaultPrevented).toBe(false);
        expect(press(input, 'y').defaultPrevented).toBe(true);
        await fixture.whenStable();
        expect(host.value()).toEqual(new Date(2026, 10, 15));
        type(input, '');
        expect(press(input, 'Y', { shiftKey: true }).defaultPrevented).toBe(true);
        type(input, '');
        press(input, '+');
        await fixture.whenStable();
        expect(host.value()).toEqual(new Date(2026, 10, 17));
        type(input, '');
        press(input, '.');
        await fixture.whenStable();
        expect(host.value()).toEqual(new Date(2026, 10, 16));
      });

      it('lets two keys name the same day', async () => {
        const { fixture, host, input } = await setup();
        host.shortcuts.set({ ...STAR_DATE_SHORTCUTS, y: 'yesterday' });
        await fixture.whenStable();
        press(input, 'y');
        await fixture.whenStable();
        expect(host.value()).toEqual(new Date(2026, 10, 15));
        expect(input.getAttribute('aria-describedby')).toBeTruthy();
        expect(describedBy(input)).toBe(
          'Shortcuts in an empty field: P/Y yesterday, T today, N tomorrow',
        );
      });

      it('false turns the shortcuts off: the keys behave as before and nothing describes them', async () => {
        const { fixture, host, input } = await setup();
        host.shortcuts.set(false);
        await fixture.whenStable();
        for (const key of ['p', 't', 'n']) expect(press(input, key).defaultPrevented).toBe(false);
        expect(host.value()).toBeNull();
        expect(input.getAttribute('aria-describedby')).toBeNull();
        expect(
          fixture.nativeElement.querySelector('.star-sr-only[id^="star-date-shortcuts-"]'),
        ).toBeNull();
      });

      it('an empty map turns the shortcuts off too', async () => {
        const { fixture, host, input } = await setup();
        host.shortcuts.set({});
        await fixture.whenStable();
        expect(press(input, 't').defaultPrevented).toBe(false);
        expect(input.getAttribute('aria-describedby')).toBeNull();
      });

      it('has no shortcuts in the month and the year view', async () => {
        const { fixture, host, input } = await setup();
        for (const view of ['month', 'year'] as const) {
          host.view.set(view);
          await fixture.whenStable();
          expect(press(input, 't').defaultPrevented).toBe(false);
          expect(input.getAttribute('aria-describedby')).toBeNull();
        }
        expect(host.value()).toBeNull();
      });
    });

    describe('accessible description', () => {
      it('lists the keys in a hidden text that the input points at', async () => {
        const { fixture, input } = await setup();
        expect(describedBy(input)).toBe(
          'Shortcuts in an empty field: P yesterday, T today, N tomorrow',
        );
        const hint = fixture.nativeElement.querySelector(
          '.star-sr-only[id^="star-date-shortcuts-"]',
        );
        expect(hint.classList.contains('star-sr-only')).toBe(true);
        // The visible hint (placeholder) is not changed.
        expect(input.placeholder).toBe('dd/mm/yyyy');
      });

      it('follows the language of the UI texts', async () => {
        TestBed.configureTestingModule({
          providers: [
            provideStarUiText({
              dateShortcutsHint: (keys) => `Kurzbefehle im leeren Feld: ${keys}`,
              dateShortcutYesterday: 'gestern',
              dateShortcutToday: 'heute',
              dateShortcutTomorrow: 'morgen',
            }),
          ],
        });
        const { input } = await setup();
        expect(describedBy(input)).toBe('Kurzbefehle im leeren Feld: P gestern, T heute, N morgen');
      });
    });
  });

  describe('global defaults', () => {
    it('use the keys of provideStarDatePickerDefaults, and an input wins', async () => {
      TestBed.configureTestingModule({
        providers: [provideStarDatePickerDefaults({ shortcuts: { h: 'today' } })],
      });
      const fixture = TestBed.createComponent(StarDatePicker);
      fixture.componentRef.setInput('locale', 'en-GB');
      await fixture.whenStable();
      const input = fixture.nativeElement.querySelector('input') as HTMLInputElement;
      expect(press(input, 't').defaultPrevented).toBe(false);
      expect(press(input, 'h').defaultPrevented).toBe(true);
      await fixture.whenStable();
      expect(fixture.componentInstance.value()).toEqual(new Date(2026, 10, 16));
      fixture.componentRef.setInput('shortcuts', { t: 'today' });
      type(input, '');
      await fixture.whenStable();
      expect(press(input, 'h').defaultPrevented).toBe(false);
      expect(press(input, 't').defaultPrevented).toBe(true);
    });

    it('can turn the shortcuts off for the whole app', async () => {
      TestBed.configureTestingModule({
        providers: [provideStarDatePickerDefaults({ shortcuts: false })],
      });
      const fixture = TestBed.createComponent(StarDatePicker);
      await fixture.whenStable();
      const input = fixture.nativeElement.querySelector('input') as HTMLInputElement;
      expect(press(input, 't').defaultPrevented).toBe(false);
      expect(input.getAttribute('aria-describedby')).toBeNull();
    });
  });

  describe('star-date-range-picker and star-multi-date-picker', () => {
    it('are untouched: no shortcut, no description', async () => {
      const fixture = TestBed.createComponent(OtherHost);
      await fixture.whenStable();
      for (const index of [0, 1]) {
        const input = inputOf(fixture, index);
        for (const key of ['p', 't', 'n']) expect(press(input, key).defaultPrevented).toBe(false);
        expect(input.getAttribute('aria-describedby')).toBeNull();
      }
      expect(fixture.componentInstance.range()).toBeNull();
      expect(fixture.componentInstance.several()).toEqual([]);
      expect(
        fixture.nativeElement.querySelector('.star-sr-only[id^="star-date-shortcuts-"]'),
      ).toBeNull();
    });
  });

  describe('star-partial-date-picker', () => {
    async function setupPartial() {
      const fixture = TestBed.createComponent(PartialHost);
      await fixture.whenStable();
      return { fixture, host: fixture.componentInstance, input: inputOf(fixture), said: said() };
    }

    it.each([
      ['p', 15],
      ['T', 16],
      ['n', 17],
    ])('%s fills the day, the month and the year of an empty field', async (key, day) => {
      const { fixture, host, input } = await setupPartial();
      expect(press(input, key).defaultPrevented).toBe(true);
      await fixture.whenStable();
      expect(host.value()).toEqual({ year: 2026, month: 11, day });
      expect(input.value).toBe(`${day}-Nov-2026`);
      expect(host.selected).toEqual([{ year: 2026, month: 11, day }]);
    });

    it('fills the day at the end of a month and a year', async () => {
      vi.setSystemTime(new Date(2026, 11, 31, 23, 59));
      const { fixture, host, input } = await setupPartial();
      press(input, 'n');
      await fixture.whenStable();
      expect(host.value()).toEqual({ year: 2027, month: 1, day: 1 });
    });

    it('does nothing when the field has text or a modifier key is held', async () => {
      const { fixture, host, input } = await setupPartial();
      expect(press(input, 't', { ctrlKey: true }).defaultPrevented).toBe(false);
      expect(press(input, 't', { altKey: true }).defaultPrevented).toBe(false);
      expect(press(input, 't', { metaKey: true }).defaultPrevented).toBe(false);
      type(input, '2026');
      expect(press(input, 't').defaultPrevented).toBe(false);
      await fixture.whenStable();
      expect(host.value()).toBeNull();
    });

    it('does not open the popup', async () => {
      const { fixture, input } = await setupPartial();
      press(input, 't');
      await fixture.whenStable();
      expect(document.querySelector('.star-date__panel')).toBeNull();
    });

    it('does not act in the open popup', async () => {
      const { fixture, host, input } = await setupPartial();
      press(input, 'ArrowDown');
      await fixture.whenStable();
      expect(press(input, 't').defaultPrevented).toBe(false);
      expect(host.value()).toBeNull();
    });

    it('does nothing and announces a day that is outside the limits', async () => {
      const { fixture, host, input, said } = await setupPartial();
      host.minDate.set(new Date(2026, 10, 16));
      host.maxDate.set(new Date(2026, 10, 16));
      await fixture.whenStable();
      press(input, 'p');
      press(input, 'n');
      expect(host.value()).toBeNull();
      expect(input.value).toBe('');
      expect(said).toEqual(['Yesterday is not available', 'Tomorrow is not available']);
      press(input, 't');
      await fixture.whenStable();
      expect(host.value()).toEqual({ year: 2026, month: 11, day: 16 });
    });

    it('does nothing and announces when the picker does not take a full date', async () => {
      const { fixture, host, input, said } = await setupPartial();
      host.precisions.set(['month', 'year']);
      await fixture.whenStable();
      expect(press(input, 't').defaultPrevented).toBe(true);
      expect(host.value()).toBeNull();
      expect(said).toEqual(['Today is not available']);
    });

    it('takes custom keys and turns off with false', async () => {
      const { fixture, host, input } = await setupPartial();
      host.shortcuts.set({ g: 'yesterday' });
      await fixture.whenStable();
      expect(press(input, 't').defaultPrevented).toBe(false);
      expect(press(input, 'G').defaultPrevented).toBe(true);
      await fixture.whenStable();
      expect(host.value()).toEqual({ year: 2026, month: 11, day: 15 });
      expect(describedBy(input)).toBe('Shortcuts in an empty field: G yesterday');

      host.value.set(null);
      host.shortcuts.set(false);
      await fixture.whenStable();
      expect(press(input, 'g').defaultPrevented).toBe(false);
      expect(input.getAttribute('aria-describedby')).toBeNull();
    });

    it('describes the keys for screen readers', async () => {
      const { input } = await setupPartial();
      expect(describedBy(input)).toBe(
        'Shortcuts in an empty field: P yesterday, T today, N tomorrow',
      );
    });
  });

  describe('styling hooks', () => {
    it('keep working: the pass-through and unstyled mode apply, and the description stays hidden', async () => {
      const fixture = TestBed.createComponent(StarDatePicker);
      fixture.componentRef.setInput('pt', { input: { attrs: { 'data-test': 'field' } } });
      fixture.componentRef.setInput('unstyled', true);
      await fixture.whenStable();
      const input = fixture.nativeElement.querySelector('input') as HTMLInputElement;
      expect(input.getAttribute('data-test')).toBe('field');
      expect(input.hasAttribute('data-star-unstyled')).toBe(true);
      expect(describedBy(input)).toContain('Shortcuts in an empty field');
      const hint = fixture.nativeElement.querySelector('.star-sr-only[id^="star-date-shortcuts-"]');
      expect(hint.classList.contains('star-sr-only')).toBe(true);
      press(input, 't');
      await fixture.whenStable();
      expect(fixture.componentInstance.value()).toEqual(new Date(2026, 10, 16));
    });

    it('keep working with a right-to-left page', async () => {
      document.documentElement.dir = 'rtl';
      try {
        const { fixture, host, input } = await setup();
        press(input, 'n');
        await fixture.whenStable();
        expect(host.value()).toEqual(new Date(2026, 10, 17));
      } finally {
        document.documentElement.removeAttribute('dir');
      }
    });
  });
});

/** The text of the elements that `aria-describedby` of the input points at. */
function describedBy(input: HTMLInputElement): string {
  return (input.getAttribute('aria-describedby') ?? '')
    .split(' ')
    .map((id) => document.getElementById(id)?.textContent?.trim() ?? '')
    .join(' ')
    .trim();
}
