import { isPlatformBrowser } from '@angular/common';
import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  input,
  NgZone,
  PLATFORM_ID,
  signal,
  untracked,
} from '@angular/core';
import { injectStarControlDefaults, StarStyled, ɵSTAR_PART_HOST } from '@star-ng/ui/core';

/** Look of `star-clock`: the time as text, or a round face with hands. */
export type StarClockFace = 'digital' | 'analog';

/** A tick mark of the analog face, in the 0–100 box of the SVG. */
interface FaceTick {
  readonly x1: number;
  readonly y1: number;
  readonly x2: number;
  readonly y2: number;
  readonly major: boolean;
}

/** A number of the analog face. */
interface FaceNumber {
  readonly x: number;
  readonly y: number;
  readonly text: string;
}

const round = (n: number) => Math.round(n * 100) / 100;

/** Point at an angle (degrees, clockwise from 12 o'clock) and a radius from the centre (50, 50). */
function at(angle: number, radius: number): { x: number; y: number } {
  const rad = (angle * Math.PI) / 180;
  return { x: round(50 + radius * Math.sin(rad)), y: round(50 - radius * Math.cos(rad)) };
}

const TICKS: readonly FaceTick[] = Array.from({ length: 60 }, (_, i) => {
  const major = i % 5 === 0;
  const outer = at(i * 6, 46);
  const inner = at(i * 6, major ? 40 : 43);
  return { x1: inner.x, y1: inner.y, x2: outer.x, y2: outer.y, major };
});

/**
 * Clock: the current time as a small utility, live in the browser. A digital clock (the time as
 * text) or an analog face with hour, minute and second hands, in the local time or in any IANA
 * `timeZone`, so several clocks make a world clock. It can show the date, the name of the time zone
 * and a label (`London`). PrimeNG: none; Material: none.
 *
 * `<star-clock label="Tokyo" timeZone="Asia/Tokyo" face="analog" showDate />`
 *
 * The host is a `timer` (a live region that is not announced on every tick): a screen reader
 * reads the label and the full time when the user moves to it. On the server the clock shows the
 * time of the render; in the browser it moves on every second (every minute without
 * `showSeconds`). Set `time` to show a fixed time instead (the clock then does not tick).
 */
@Component({
  selector: 'star-clock',
  hostDirectives: [{ directive: StarStyled, inputs: ['pt', 'unstyled'] }],
  viewProviders: [{ provide: ɵSTAR_PART_HOST, useExisting: StarStyled }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'star-clock',
    role: 'timer',
    '[attr.aria-label]': 'accessibleName()',
    '[class.star-clock--analog]': "face() === 'analog'",
    '[class.star-clock--sm]': "size() === 'sm'",
    '[class.star-clock--lg]': "size() === 'lg'",
  },
  template: `
    @if (label()) {
      <span data-star-part="nameLabel" class="star-clock__label">{{ label() }}</span>
    }
    @if (face() === 'analog') {
      <svg
        data-star-part="graphic"
        class="star-clock__face"
        viewBox="0 0 100 100"
        aria-hidden="true"
        focusable="false"
      >
        <circle data-star-part="dialTrack" class="star-clock__dial" cx="50" cy="50" r="48" />
        @for (tick of ticks; track $index) {
          <line
            data-star-part="tickItem"
            class="star-clock__tick"
            [class.star-clock__tick--major]="tick.major"
            [attr.x1]="tick.x1"
            [attr.y1]="tick.y1"
            [attr.x2]="tick.x2"
            [attr.y2]="tick.y2"
          />
        }
        @if (showNumbers()) {
          @for (number of numbers(); track $index) {
            <text
              data-star-part="numberText"
              class="star-clock__number"
              [attr.x]="number.x"
              [attr.y]="number.y"
              text-anchor="middle"
              dominant-baseline="central"
              [textContent]="number.text"
            ></text>
          }
        }
        <line
          data-star-part="hourHandle"
          class="star-clock__hand star-clock__hour"
          x1="50"
          y1="54"
          x2="50"
          y2="27"
          [attr.transform]="'rotate(' + angles().hour + ' 50 50)'"
        />
        <line
          data-star-part="minuteHandle"
          class="star-clock__hand star-clock__minute"
          x1="50"
          y1="56"
          x2="50"
          y2="15"
          [attr.transform]="'rotate(' + angles().minute + ' 50 50)'"
        />
        @if (showSeconds()) {
          <line
            data-star-part="secondHandle"
            class="star-clock__hand star-clock__second"
            x1="50"
            y1="60"
            x2="50"
            y2="11"
            [attr.transform]="'rotate(' + angles().second + ' 50 50)'"
          />
        }
        <circle data-star-part="pivotIcon" class="star-clock__pivot" cx="50" cy="50" r="2.5" />
      </svg>
    }
    <time
      data-star-part="timeText"
      class="star-clock__time"
      [class.star-clock__time--hidden]="face() === 'analog'"
      [attr.datetime]="isoTime()"
      >{{ timeText() }}</time
    >
    @if (showDate() || showTimeZone()) {
      <span data-star-part="detailText" class="star-clock__detail">
        @if (showDate()) {
          <span data-star-part="dateText" class="star-clock__date">{{ dateText() }}</span>
        }
        @if (showTimeZone()) {
          <span data-star-part="zoneText" class="star-clock__zone">{{ zoneText() }}</span>
        }
      </span>
    }
  `,
})
export class StarClockDisplay {
  private readonly defaults = injectStarControlDefaults(['sm', 'md', 'lg']);

  /** `digital` (the time as text, the default) or `analog` (a face with hands). */
  readonly face = input<StarClockFace>('digital');
  /** IANA time zone, for example `Europe/London`. Default: the time zone of the browser. */
  readonly timeZone = input<string | undefined>(undefined);
  /** `'24'` (14:30) or `'12'` (2:30 PM). Default: the clock of the locale. */
  readonly hourFormat = input<'12' | '24' | undefined>(undefined);
  /** Shows the seconds (and the second hand). With it off, the clock moves once a minute. */
  readonly showSeconds = input(true, { transform: booleanAttribute });
  /** Shows the date under the time, for example `Monday 16 November`. */
  readonly showDate = input(false, { transform: booleanAttribute });
  /** Shows the name of the time zone, for example `GMT+1` or `PST`. */
  readonly showTimeZone = input(false, { transform: booleanAttribute });
  /** Shows the numbers 1–12 on the analog face. */
  readonly showNumbers = input(true, { transform: booleanAttribute });
  /** A name above the clock, for example a city. It is also the accessible name. */
  readonly label = input<string | null>(null);
  /** Accessible name when there is no `label`. Default: the time zone, else none. */
  readonly ariaLabel = input<string | null>(null);
  /** BCP 47 locale of the text. Default: `locale` of `provideStarNg`, else the browser locale. */
  readonly locale = input<string | undefined>(this.defaults.locale ?? undefined);
  /** Size. Default: `size` of `provideStarNg`, else `md`. */
  readonly size = input<'sm' | 'md' | 'lg'>(this.defaults.size ?? 'md');
  /**
   * A fixed time to show (a `Date`, milliseconds, or ISO text) instead of the current time. While
   * it is set, the clock does not tick.
   */
  readonly time = input<Date | number | string | null>(null);

  protected readonly ticks = TICKS;
  private readonly current = signal(Date.now());

  /** The shown instant in milliseconds. */
  private readonly instant = computed(() => {
    const fixed = this.time();
    if (fixed === null || fixed === undefined) return this.current();
    const value = fixed instanceof Date ? fixed.getTime() : new Date(fixed).getTime();
    return Number.isNaN(value) ? this.current() : value;
  });

  private readonly twelveHours = computed(() => {
    const format = this.hourFormat();
    if (format) return format === '12';
    const parts = new Intl.DateTimeFormat(this.locale(), { hour: 'numeric' }).formatToParts(
      new Date(2000, 0, 1, 13),
    );
    return parts.some((part) => part.type === 'dayPeriod');
  });

  /** Hour (0–23), minute and second of the shown instant in the time zone. */
  private readonly parts = computed(() => {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: this.timeZone(),
      hour: 'numeric',
      minute: 'numeric',
      second: 'numeric',
      hourCycle: 'h23',
    }).formatToParts(this.instant());
    const part = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0);
    return { hour: part('hour') % 24, minute: part('minute'), second: part('second') };
  });

  protected readonly angles = computed(() => {
    const { hour, minute, second } = this.parts();
    return {
      hour: round(((hour % 12) + minute / 60) * 30),
      minute: round((minute + second / 60) * 6),
      second: second * 6,
    };
  });

  protected readonly numbers = computed<readonly FaceNumber[]>(() => {
    const format = new Intl.NumberFormat(this.locale());
    return Array.from({ length: 12 }, (_, i) => {
      const point = at((i + 1) * 30, 33);
      return { ...point, text: format.format(i + 1) };
    });
  });

  protected readonly timeText = computed(() =>
    new Intl.DateTimeFormat(this.locale(), {
      timeZone: this.timeZone(),
      hour: this.twelveHours() ? 'numeric' : '2-digit',
      minute: '2-digit',
      second: this.showSeconds() ? '2-digit' : undefined,
      hourCycle: this.twelveHours() ? 'h12' : 'h23',
    }).format(this.instant()),
  );

  protected readonly dateText = computed(() =>
    new Intl.DateTimeFormat(this.locale(), {
      timeZone: this.timeZone(),
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    }).format(this.instant()),
  );

  protected readonly zoneText = computed(
    () =>
      new Intl.DateTimeFormat(this.locale(), {
        timeZone: this.timeZone(),
        timeZoneName: 'short',
      })
        .formatToParts(this.instant())
        .find((part) => part.type === 'timeZoneName')?.value ?? '',
  );

  /** `datetime` of the `time` element: the instant in UTC (ISO 8601). */
  protected readonly isoTime = computed(() => new Date(this.instant()).toISOString());

  protected readonly accessibleName = computed(
    () => this.label() || this.ariaLabel() || this.timeZone() || null,
  );

  constructor() {
    if (!isPlatformBrowser(inject(PLATFORM_ID))) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const zone = inject(NgZone);
    // The next tick lands on the next whole second (or minute), so the clock does not drift.
    const schedule = () => {
      const now = Date.now();
      const step = untracked(() => (this.showSeconds() ? 1000 : 60_000));
      timer = setTimeout(
        () => {
          if (untracked(() => this.time()) === null) this.current.set(Date.now());
          schedule();
        },
        step - (now % step) + 5,
      );
    };
    // Outside the zone: a zone-based application does not run change detection on every tick.
    zone.runOutsideAngular(schedule);
    inject(DestroyRef).onDestroy(() => clearTimeout(timer));
  }
}
