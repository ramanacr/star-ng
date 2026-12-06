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
  output,
  PLATFORM_ID,
  signal,
} from '@angular/core';
import {
  injectStarControlDefaults,
  STAR_UI_TEXT,
  StarStyled,
  ɵSTAR_PART_HOST,
} from '@star-ng/ui/core';
import { formatStarDuration } from './duration';

/** State of `star-stopwatch` and `star-timer`. `done` is only reached by a timer. */
export type StarTimerState = 'idle' | 'running' | 'paused' | 'done';

/** A lap of `star-stopwatch`. Times in milliseconds. */
export interface StarStopwatchLap {
  /** 1 for the first lap. */
  readonly index: number;
  /** Time of this lap alone. */
  readonly time: number;
  /** Time from the start to the end of this lap. */
  readonly total: number;
}

/**
 * Stopwatch: counts up from zero with Start, Pause, Resume, Lap and Reset. The laps are an ordered
 * list under the time (newest first), each with its own time and the total. PrimeNG: none;
 * Material: none.
 *
 * `<star-stopwatch label="Run" (lapRecorded)="save($event)" />`
 *
 * The time is a `timer` (not announced on every tick); the buttons are real buttons, so the
 * stopwatch works with the keyboard and a screen reader. Methods `start()`, `pause()`, `lap()` and
 * `reset()` drive it from code; `elapsed`, `state` and `laps` are signals.
 */
@Component({
  selector: 'star-stopwatch',
  hostDirectives: [{ directive: StarStyled, inputs: ['pt', 'unstyled'] }],
  viewProviders: [{ provide: ɵSTAR_PART_HOST, useExisting: StarStyled }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'star-stopwatch star-timer-base',
    role: 'group',
    '[attr.aria-label]': 'accessibleName()',
    '[class.star-timer-base--sm]': "size() === 'sm'",
    '[class.star-timer-base--lg]': "size() === 'lg'",
    '[class.star-timer-base--running]': "state() === 'running'",
  },
  template: `
    @if (label()) {
      <span data-star-part="nameLabel" class="star-timer-base__label">{{ label() }}</span>
    }
    <span data-star-part="timeText" class="star-timer-base__time" role="timer">{{
      timeText()
    }}</span>
    <span data-star-part="actionsPanel" class="star-timer-base__actions">
      <button
        data-star-part="startButton"
        type="button"
        class="star-timer-base__button star-timer-base__button--primary"
        (click)="toggle()"
      >
        {{ toggleText() }}
      </button>
      @if (showLaps()) {
        <button
          data-star-part="lapButton"
          type="button"
          class="star-timer-base__button"
          [disabled]="state() !== 'running'"
          (click)="lap()"
        >
          {{ text.stopwatchLap }}
        </button>
      }
      <button
        data-star-part="resetButton"
        type="button"
        class="star-timer-base__button"
        [disabled]="state() === 'idle'"
        (click)="reset()"
      >
        {{ text.timerReset }}
      </button>
    </span>
    @if (showLaps() && laps().length) {
      <ol
        data-star-part="lapList"
        class="star-stopwatch__laps"
        [attr.aria-label]="text.stopwatchLaps"
        reversed
      >
        @for (item of lapsNewestFirst(); track item.index) {
          <li
            data-star-part="lapItem"
            class="star-stopwatch__lap"
            [attr.aria-label]="lapLabel(item)"
          >
            <span data-star-part="lapLabel" class="star-stopwatch__lap-name"
              >{{ text.stopwatchLap }} {{ item.index }}</span
            >
            <span data-star-part="lapText" class="star-stopwatch__lap-time">{{
              format(item.time)
            }}</span>
            <span data-star-part="totalText" class="star-stopwatch__lap-total">{{
              format(item.total)
            }}</span>
          </li>
        }
      </ol>
    }
  `,
})
export class StarStopwatch {
  private readonly defaults = injectStarControlDefaults(['sm', 'md', 'lg']);
  protected readonly text = inject(STAR_UI_TEXT);
  private readonly zone = inject(NgZone);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));

  /** A name above the time. It is also the accessible name of the group. */
  readonly label = input<string | null>(null);
  /** Accessible name when there is no `label`. Default: the `stopwatch` UI text. */
  readonly ariaLabel = input<string | null>(null);
  /** Shows hundredths of a second (default `true`). */
  readonly showHundredths = input(true, { transform: booleanAttribute });
  /** Shows the Lap button and the list of laps (default `true`). */
  readonly showLaps = input(true, { transform: booleanAttribute });
  /** BCP 47 locale of the digits. Default: `locale` of `provideStarNg`. */
  readonly locale = input<string | undefined>(this.defaults.locale ?? undefined);
  /** Size. Default: `size` of `provideStarNg`, else `md`. */
  readonly size = input<'sm' | 'md' | 'lg'>(this.defaults.size ?? 'md');

  /** Emits the new state after Start, Pause, Resume and Reset. */
  readonly stateChange = output<StarTimerState>();
  /** Emits each new lap. */
  readonly lapRecorded = output<StarStopwatchLap>();

  private readonly _state = signal<StarTimerState>('idle');
  private readonly _elapsed = signal(0);
  private readonly _laps = signal<readonly StarStopwatchLap[]>([]);
  /** `Date.now()` when the current run started, and the time before it. */
  private runStart = 0;
  private before = 0;
  private interval: ReturnType<typeof setInterval> | undefined;

  /** `idle`, `running` or `paused`. */
  readonly state = this._state.asReadonly();
  /** Elapsed time in milliseconds. */
  readonly elapsed = this._elapsed.asReadonly();
  /** The laps, oldest first. */
  readonly laps = this._laps.asReadonly();

  protected readonly lapsNewestFirst = computed(() => [...this._laps()].reverse());
  protected readonly timeText = computed(() => this.format(this._elapsed()));
  protected readonly toggleText = computed(() => {
    const state = this._state();
    if (state === 'running') return this.text.timerPause;
    return state === 'paused' ? this.text.timerResume : this.text.timerStart;
  });
  protected readonly accessibleName = computed(
    () => this.label() || this.ariaLabel() || this.text.stopwatch,
  );

  constructor() {
    inject(DestroyRef).onDestroy(() => this.stopTicking());
  }

  /** Starts, or resumes after a pause. */
  start(): void {
    if (this._state() === 'running') return;
    this.runStart = Date.now();
    this.before = this._elapsed();
    this._state.set('running');
    this.startTicking();
    this.stateChange.emit('running');
  }

  /** Pauses; `start()` resumes. */
  pause(): void {
    if (this._state() !== 'running') return;
    this._elapsed.set(this.now());
    this.stopTicking();
    this._state.set('paused');
    this.stateChange.emit('paused');
  }

  /** Records a lap while running. */
  lap(): void {
    if (this._state() !== 'running') return;
    const total = this.now();
    const laps = this._laps();
    const last = laps.at(-1)?.total ?? 0;
    const lap: StarStopwatchLap = { index: laps.length + 1, time: total - last, total };
    this._elapsed.set(total);
    this._laps.set([...laps, lap]);
    this.lapRecorded.emit(lap);
  }

  /** Stops and clears the time and the laps. */
  reset(): void {
    this.stopTicking();
    this._elapsed.set(0);
    this._laps.set([]);
    if (this._state() !== 'idle') {
      this._state.set('idle');
      this.stateChange.emit('idle');
    }
  }

  protected toggle(): void {
    if (this._state() === 'running') this.pause();
    else this.start();
  }

  protected format(ms: number): string {
    return formatStarDuration(ms, { hundredths: this.showHundredths(), locale: this.locale() });
  }

  protected lapLabel(lap: StarStopwatchLap): string {
    return this.text.stopwatchLapLabel(lap.index, this.format(lap.time), this.format(lap.total));
  }

  private now(): number {
    return this.before + (Date.now() - this.runStart);
  }

  private startTicking(): void {
    if (!this.browser) return;
    this.stopTicking();
    const step = this.showHundredths() ? 31 : 250;
    // Outside the zone: a zone-based application does not run change detection on every tick.
    this.zone.runOutsideAngular(() => {
      this.interval = setInterval(() => this._elapsed.set(this.now()), step);
    });
  }

  private stopTicking(): void {
    clearInterval(this.interval);
    this.interval = undefined;
  }
}
