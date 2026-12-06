import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  model,
  signal,
  viewChild,
} from '@angular/core';
import { STAR_UI_TEXT, StarStyled, ɵSTAR_PART_HOST } from '@star-ng/ui/core';
import {
  localeUses12Hours,
  nearestOffered,
  offeredMinutes,
  periodNames,
  series,
  starTimeText,
  starTimeToSeconds,
  wholeStep,
} from './time-columns';

/** The part of the time that the dial sets. */
export type StarTimeClockView = 'hour' | 'minute' | 'second';

/** A number on the dial. */
interface DialMark {
  /** Hour 0–23, or minute / second 0–59. */
  readonly value: number;
  readonly label: string;
  /** Position from the centre, in % of the dial (for `left` and `top`). */
  readonly x: number;
  readonly y: number;
  readonly inner: boolean;
  readonly selected: boolean;
  readonly disabled: boolean;
}

const DAY_SECONDS = 24 * 60 * 60;
/** Radius of the outer and of the inner ring (24-hour clock), in % of the dial. */
const OUTER = 40;
const INNER = 26;
/** A pointer nearer to the centre than this (fraction of the dial radius) is on the inner ring. */
const INNER_LIMIT = (OUTER + INNER) / 100;

/**
 * Position of an angle (degrees, clockwise from 12 o'clock) on a ring, in % of the dial from its
 * centre. Rounded, so the style text stays short and the same on the server and in the browser.
 */
function onRing(angle: number, radius: number): { x: number; y: number } {
  const rad = (angle * Math.PI) / 180;
  const round = (n: number) => Math.round(n * 100) / 100;
  return { x: round(radius * Math.sin(rad)), y: round(-radius * Math.cos(rad)) };
}

/**
 * Clock face of a time panel: a header with the time (the hour, the minute and, with
 * `showSeconds`, the second are buttons that choose what the dial sets, and in the 12-hour clock
 * an am / pm choice) and a round dial. `star-time-picker` shows it with `panel="clock"`. The value
 * is 24-hour `HH:mm` text (`HH:mm:ss` with `showSeconds`), or `null`.
 *
 * Pick or drag on the dial: the hour first, then the dial moves on to the minutes (and the
 * seconds). In the 24-hour clock the hours 0–11 are on the outer ring and 12–23 on the inner one.
 * The dial is a slider for the keyboard: Arrow keys move to the next time that can be chosen,
 * Home and End to the first and last, Enter goes on to the next part. Times outside `min` … `max`
 * and off the steps are dimmed and cannot be chosen.
 */
@Component({
  selector: 'star-time-clock',
  hostDirectives: [{ directive: StarStyled, inputs: ['pt', 'unstyled'] }],
  viewProviders: [{ provide: ɵSTAR_PART_HOST, useExisting: StarStyled }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'star-time-clock', '[class.star-time-clock--disabled]': 'disabled()' },
  template: `
    <div data-star-part="clockHeader" class="star-time-clock__header" dir="ltr">
      <div data-star-part="valuePanel" class="star-time-clock__time">
        <button
          data-star-part="timeButton"
          type="button"
          class="star-time-clock__segment"
          data-part="hour"
          [attr.aria-label]="text.hour"
          [attr.aria-pressed]="view() === 'hour'"
          [disabled]="disabled()"
          (click)="show('hour')"
        >
          {{ hourText() }}
        </button>
        <span data-star-part="separator" class="star-time-clock__colon" aria-hidden="true">:</span>
        <button
          data-star-part="timeButton"
          type="button"
          class="star-time-clock__segment"
          data-part="minute"
          [attr.aria-label]="text.minute"
          [attr.aria-pressed]="view() === 'minute'"
          [disabled]="disabled()"
          (click)="show('minute')"
        >
          {{ minuteText() }}
        </button>
        @if (showSeconds()) {
          <span data-star-part="separator" class="star-time-clock__colon" aria-hidden="true"
            >:</span
          >
          <button
            data-star-part="timeButton"
            type="button"
            class="star-time-clock__segment"
            data-part="second"
            [attr.aria-label]="text.second"
            [attr.aria-pressed]="view() === 'second'"
            [disabled]="disabled()"
            (click)="show('second')"
          >
            {{ secondText() }}
          </button>
        }
      </div>
      @if (twelveHours()) {
        <div
          data-star-part="periodPanel"
          class="star-time-clock__periods"
          role="group"
          [attr.aria-label]="text.dayPeriod"
        >
          @for (period of periods(); track period.value) {
            <button
              data-star-part="periodButton"
              type="button"
              class="star-time-clock__period"
              [attr.data-value]="period.value"
              [attr.aria-pressed]="period.selected"
              [disabled]="disabled() || period.disabled"
              (click)="choosePeriod(period.value)"
            >
              {{ period.label }}
            </button>
          }
        </div>
      }
    </div>
    <div
      data-star-part="dialPanel"
      #dial
      class="star-time-clock__dial"
      dir="ltr"
      role="slider"
      [attr.tabindex]="disabled() ? -1 : 0"
      [attr.aria-label]="dialLabel()"
      [attr.aria-valuemin]="range().min"
      [attr.aria-valuemax]="range().max"
      [attr.aria-valuenow]="dialValue()"
      [attr.aria-valuetext]="dialValueText()"
      [attr.aria-disabled]="disabled() || null"
      [attr.data-view]="view()"
      (pointerdown)="onPointerDown($event)"
      (pointermove)="onPointerMove($event)"
      (pointerup)="onPointerUp()"
      (pointercancel)="dragging = false"
      (keydown)="onKeydown($event)"
    >
      @if (hand(); as hand) {
        <span
          data-star-part="handTrack"
          class="star-time-clock__hand"
          aria-hidden="true"
          [style.height.%]="hand.radius"
          [style.transform]="'translateX(-50%) rotate(' + hand.angle + 'deg)'"
        ></span>
        <span
          data-star-part="handThumb"
          class="star-time-clock__knob"
          aria-hidden="true"
          [class.star-time-clock__knob--inner]="hand.inner"
          [class.star-time-clock__knob--dot]="!hand.onMark"
          [style.left]="'calc(50% + ' + hand.x + '%)'"
          [style.top]="'calc(50% + ' + hand.y + '%)'"
        ></span>
      }
      <span data-star-part="pivotIcon" class="star-time-clock__center" aria-hidden="true"></span>
      @for (mark of marks(); track mark.value) {
        <span
          data-star-part="numberLabel"
          class="star-time-clock__number"
          aria-hidden="true"
          [class.star-time-clock__number--inner]="mark.inner"
          [class.star-time-clock__number--selected]="mark.selected"
          [class.star-time-clock__number--disabled]="mark.disabled"
          [attr.data-value]="mark.value"
          [style.left]="'calc(50% + ' + mark.x + '%)'"
          [style.top]="'calc(50% + ' + mark.y + '%)'"
          >{{ mark.label }}</span
        >
      }
    </div>
  `,
})
export class StarTimeClock {
  protected readonly text = inject(STAR_UI_TEXT);
  private readonly dial = viewChild.required<ElementRef<HTMLElement>>('dial');

  /** `HH:mm` (or `HH:mm:ss` with `showSeconds`) in the 24-hour clock, or `null`. */
  readonly value = model<string | null>(null);
  /** Earliest and latest time, `HH:mm` or `HH:mm:ss`. */
  readonly min = input<string | undefined>(undefined);
  readonly max = input<string | undefined>(undefined);
  /** Hours that can be chosen: 0, then every `stepHour` hours. */
  readonly stepHour = input(1);
  /** Minutes that can be chosen: 0, then every `stepMinute` minutes. */
  readonly stepMinute = input(1);
  /** Seconds that can be chosen: 0, then every `stepSecond` seconds. */
  readonly stepSecond = input(1);
  /** Adds the seconds; the value is `HH:mm:ss`. */
  readonly showSeconds = input(false, { transform: booleanAttribute });
  /**
   * `'24'` (two rings, 0–23) or `'12'` (1–12 and am / pm). Default: the clock of the browser
   * locale. The value is always 24-hour text.
   */
  readonly hourFormat = input<'12' | '24' | undefined>(undefined);
  /** Nothing can be chosen. */
  readonly disabled = input(false, { transform: booleanAttribute });

  /** The part that the dial sets. */
  readonly view = signal<StarTimeClockView>('hour');
  /** A pointer is down on the dial. */
  protected dragging = false;

  protected readonly twelveHours = computed(() => {
    const format = this.hourFormat();
    return format ? format === '12' : localeUses12Hours();
  });
  private readonly hourStep = computed(() => wholeStep(this.stepHour()));
  private readonly minuteStep = computed(() => wholeStep(this.stepMinute()));
  private readonly secondStep = computed(() =>
    this.showSeconds() ? wholeStep(this.stepSecond()) : 60,
  );
  private readonly lower = computed(() => starTimeToSeconds(this.min()) ?? 0);
  private readonly upper = computed(() => starTimeToSeconds(this.max()) ?? DAY_SECONDS - 1);
  private readonly offered = computed(() =>
    offeredMinutes(
      series(24, this.hourStep()),
      series(60, this.minuteStep()),
      series(60, this.secondStep()),
      this.lower(),
      this.upper(),
      this.secondStep(),
    ),
  );
  private readonly offeredHours = computed(
    () => new Set(this.offered().map((entry) => Math.floor(entry.minute / 60))),
  );
  private readonly offeredMinuteSet = computed(
    () => new Set(this.offered().map((entry) => entry.minute)),
  );

  /** The value in seconds after midnight, or `null`. */
  private readonly current = computed(() => starTimeToSeconds(this.value()));
  /** The time that the dial shows: the value, else the first time that can be chosen. */
  private readonly base = computed(() => {
    const current = this.current();
    if (current !== null) return current;
    const first = this.offered()[0];
    return first ? first.minute * 60 + first.first : 0;
  });
  private readonly baseHour = computed(() => Math.floor(this.base() / 3600));
  private readonly baseMinute = computed(() => Math.floor(this.base() / 60) % 60);
  private readonly baseSecond = computed(() => this.base() % 60);

  protected readonly hourText = computed(() => {
    if (this.current() === null) return '--';
    const hour = this.baseHour();
    return this.twelveHours() ? String(hour % 12 || 12) : String(hour).padStart(2, '0');
  });
  protected readonly minuteText = computed(() =>
    this.current() === null ? '--' : String(this.baseMinute()).padStart(2, '0'),
  );
  protected readonly secondText = computed(() =>
    this.current() === null ? '--' : String(this.baseSecond()).padStart(2, '0'),
  );

  protected readonly periods = computed(() => {
    const names = periodNames();
    const chosen = this.current() !== null;
    const pm = this.baseHour() >= 12 ? 1 : 0;
    const hours = [...this.offeredHours()];
    return [0, 1].map((value) => ({
      value,
      label: names[value],
      selected: chosen && value === pm,
      disabled: !hours.some((hour) => (hour >= 12 ? 1 : 0) === value),
    }));
  });

  /** The values that the dial offers in its view, in order (hours 0–23 for the whole day). */
  private readonly choices = computed<number[]>(() => {
    const view = this.view();
    if (view === 'hour') return [...this.offeredHours()].sort((a, b) => a - b);
    const hour = this.baseHour();
    if (view === 'minute')
      return series(60, this.minuteStep()).filter((minute) =>
        this.offeredMinuteSet().has(hour * 60 + minute),
      );
    const start = hour * 3600 + this.baseMinute() * 60;
    return series(60, this.secondStep()).filter((second) => this.inLimits(start + second));
  });

  protected readonly range = computed(() => {
    const choices = this.choices();
    return { min: choices[0] ?? 0, max: choices[choices.length - 1] ?? 0 };
  });

  protected readonly dialValue = computed(() => {
    const view = this.view();
    return view === 'hour'
      ? this.baseHour()
      : view === 'minute'
        ? this.baseMinute()
        : this.baseSecond();
  });

  protected readonly dialLabel = computed(() => {
    const view = this.view();
    return view === 'hour'
      ? this.text.hour
      : view === 'minute'
        ? this.text.minute
        : this.text.second;
  });

  protected readonly dialValueText = computed(() => {
    if (this.current() === null) return null;
    const view = this.view();
    if (view !== 'hour') return String(this.dialValue()).padStart(2, '0');
    const hour = this.baseHour();
    return this.twelveHours()
      ? `${hour % 12 || 12} ${periodNames()[hour >= 12 ? 1 : 0]}`
      : String(hour).padStart(2, '0');
  });

  protected readonly marks = computed<readonly DialMark[]>(() => {
    const chosen = this.current() !== null;
    const off = this.disabled();
    const view = this.view();
    const pad = (part: number) => String(part).padStart(2, '0');
    if (view === 'hour') {
      const hours = this.offeredHours();
      const selectedHour = this.baseHour();
      const mark = (hour: number, label: string, inner: boolean): DialMark => ({
        value: hour,
        label,
        ...onRing((hour % 12) * 30, inner ? INNER : OUTER),
        inner,
        selected: chosen && hour === selectedHour,
        disabled: off || !hours.has(hour),
      });
      if (this.twelveHours()) {
        const pm = selectedHour >= 12 ? 12 : 0;
        return Array.from({ length: 12 }, (_, i) => mark(i + pm, String(i || 12), false));
      }
      return [
        ...Array.from({ length: 12 }, (_, i) => mark(i, i ? String(i) : '00', false)),
        ...Array.from({ length: 12 }, (_, i) => mark(i + 12, String(i + 12), true)),
      ];
    }
    // Minutes and seconds: a number every 5; the values between them are on the dial too.
    const allowed = new Set(this.choices());
    const selected = this.dialValue();
    return Array.from({ length: 12 }, (_, i) => i * 5).map((value) => ({
      value,
      label: pad(value),
      ...onRing(value * 6, OUTER),
      inner: false,
      selected: chosen && value === selected,
      disabled: off || !allowed.has(value),
    }));
  });

  /** The hand from the centre to the chosen value, or `null` while there is no value. */
  protected readonly hand = computed(() => {
    if (this.current() === null) return null;
    const view = this.view();
    const value = this.dialValue();
    const inner = view === 'hour' && !this.twelveHours() && value >= 12;
    const angle = view === 'hour' ? (value % 12) * 30 : value * 6;
    const radius = inner ? INNER : OUTER;
    return {
      angle,
      radius,
      inner,
      onMark: view === 'hour' || value % 5 === 0,
      ...onRing(angle, radius),
    };
  });

  /** Focuses the dial. */
  focus(): void {
    this.dial().nativeElement.focus();
  }

  /** Shows a part of the time on the dial. */
  show(view: StarTimeClockView): void {
    this.view.set(view);
  }

  protected choosePeriod(period: number): void {
    if (this.disabled()) return;
    this.setTime(
      (this.baseHour() % 12) + period * 12,
      this.baseMinute(),
      this.baseSecond(),
      'hour',
    );
  }

  protected onPointerDown(event: PointerEvent): void {
    if (this.disabled() || event.button !== 0) return;
    event.preventDefault();
    this.dragging = true;
    const dial = this.dial().nativeElement;
    try {
      // The drag goes on outside the dial.
      dial.setPointerCapture?.(event.pointerId);
    } catch {
      // A synthetic pointer has no capture; the drag then stays on the dial.
    }
    dial.focus({ preventScroll: true });
    this.pickAt(event);
  }

  protected onPointerMove(event: PointerEvent): void {
    if (this.dragging) this.pickAt(event);
  }

  /** The pointer is lifted: the dial goes on to the next part. */
  protected onPointerUp(): void {
    if (!this.dragging) return;
    this.dragging = false;
    this.next();
  }

  /**
   * Arrow keys move to the next or the previous time that can be chosen in the view, Home and End
   * to the first and the last, Enter to the next part.
   */
  protected onKeydown(event: KeyboardEvent): void {
    if (this.disabled()) return;
    const choices = this.choices();
    if (!choices.length && event.key !== 'Enter') return;
    const now = this.dialValue();
    let target: number | null = null;
    if (event.key === 'ArrowUp' || event.key === 'ArrowRight')
      target = choices.find((value) => value > now) ?? choices[choices.length - 1];
    else if (event.key === 'ArrowDown' || event.key === 'ArrowLeft')
      target = [...choices].reverse().find((value) => value < now) ?? choices[0];
    else if (event.key === 'Home') target = choices[0];
    else if (event.key === 'End') target = choices[choices.length - 1];
    else if (event.key === 'Enter' && this.view() !== this.lastView()) {
      event.preventDefault();
      this.next();
      return;
    }
    if (target === null) return;
    event.preventDefault();
    // Without a value the first key chooses the time that the dial shows.
    this.choose(this.current() === null ? now : target);
  }

  private lastView(): StarTimeClockView {
    return this.showSeconds() ? 'second' : 'minute';
  }

  private next(): void {
    const view = this.view();
    if (view === 'hour') this.view.set('minute');
    else if (view === 'minute' && this.showSeconds()) this.view.set('second');
  }

  /** The value under the pointer, for the part that the dial shows. */
  private pickAt(event: PointerEvent): void {
    const box = this.dial().nativeElement.getBoundingClientRect();
    const dx = event.clientX - (box.left + box.width / 2);
    const dy = event.clientY - (box.top + box.height / 2);
    const angle = ((Math.atan2(dx, -dy) * 180) / Math.PI + 360) % 360;
    const view = this.view();
    if (view === 'hour') {
      const index = Math.round(angle / 30) % 12;
      let hour: number;
      if (this.twelveHours()) hour = index + (this.baseHour() >= 12 ? 12 : 0);
      else {
        const distance = Math.hypot(dx, dy) / (box.width / 2 || 1);
        hour = index + (distance < INNER_LIMIT ? 12 : 0);
      }
      if (this.offeredHours().has(hour)) this.choose(hour);
      return;
    }
    const step = view === 'minute' ? this.minuteStep() : this.secondStep();
    const value = (Math.round(angle / 6 / step) * step) % 60;
    if (this.choices().includes(value)) this.choose(value);
  }

  /** Sets the part of the view and keeps the others. */
  private choose(value: number): void {
    const view = this.view();
    const hour = view === 'hour' ? value : this.baseHour();
    const minute = view === 'minute' ? value : this.baseMinute();
    const second = view === 'second' ? value : this.baseSecond();
    this.setTime(hour, minute, second, view);
  }

  private setTime(hour: number, minute: number, second: number, part: StarTimeClockView): void {
    // A part that is not on its step (for example 23:59) moves down to the step.
    if (part !== 'hour') hour -= hour % this.hourStep();
    if (part !== 'minute') minute -= minute % this.minuteStep();
    if (part !== 'second') second -= second % this.secondStep();
    const time = nearestOffered(
      this.offered(),
      hour * 3600 + minute * 60 + second,
      this.secondStep(),
    );
    const text = starTimeText(time, this.showSeconds());
    if (text !== this.value()) this.value.set(text);
  }

  private inLimits(time: number): boolean {
    return time >= this.lower() && time <= this.upper();
  }
}
