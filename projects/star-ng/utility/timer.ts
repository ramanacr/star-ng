import { isPlatformBrowser } from '@angular/common';
import {
  afterNextRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  input,
  linkedSignal,
  NgZone,
  numberAttribute,
  output,
  PLATFORM_ID,
} from '@angular/core';
import {
  injectStarControlDefaults,
  STAR_UI_TEXT,
  StarAnnouncer,
  StarStyled,
  ɵSTAR_PART_HOST,
} from '@star-ng/ui/core';
import { formatStarDuration } from './duration';
import type { StarTimerState } from './stopwatch';

/**
 * Timer: counts down from a `duration` (seconds) with Start, Pause, Resume and Reset, and a
 * progress ring around the time. When it reaches zero it emits `completed` and announces the
 * `timerDone` UI text ("Time is up") to screen readers. PrimeNG: none; Material: none.
 *
 * `<star-timer label="Tea" [duration]="180" (completed)="ring()" />`
 *
 * The time is a `timer` (not announced on every tick). A new `duration` resets an idle or finished
 * timer. Methods `start()`, `pause()` and `reset()` drive it from code; `remaining` and `state`
 * are signals.
 */
@Component({
  selector: 'star-timer',
  hostDirectives: [{ directive: StarStyled, inputs: ['pt', 'unstyled'] }],
  viewProviders: [{ provide: ɵSTAR_PART_HOST, useExisting: StarStyled }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'star-timer star-timer-base',
    role: 'group',
    '[attr.aria-label]': 'accessibleName()',
    '[class.star-timer-base--sm]': "size() === 'sm'",
    '[class.star-timer-base--lg]': "size() === 'lg'",
    '[class.star-timer-base--running]': "state() === 'running'",
    '[class.star-timer--done]': "state() === 'done'",
    '[class.star-timer--hours]': 'totalMs() >= 3600000',
  },
  template: `
    @if (label()) {
      <span data-star-part="nameLabel" class="star-timer-base__label">{{ label() }}</span>
    }
    <span
      data-star-part="dialPanel"
      class="star-timer__dial"
      [class.star-timer__dial--ring]="showProgress()"
    >
      @if (showProgress()) {
        <svg
          data-star-part="graphic"
          class="star-timer__ring"
          viewBox="0 0 100 100"
          aria-hidden="true"
          focusable="false"
        >
          <circle data-star-part="ringTrack" class="star-timer__track" cx="50" cy="50" r="45" />
          <circle
            data-star-part="progressTrack"
            class="star-timer__progress"
            cx="50"
            cy="50"
            r="45"
            pathLength="100"
            transform="rotate(-90 50 50)"
            [attr.stroke-dashoffset]="dashOffset()"
          />
        </svg>
      }
      <span data-star-part="timeText" class="star-timer-base__time" role="timer">{{
        timeText()
      }}</span>
    </span>
    <span data-star-part="actionsPanel" class="star-timer-base__actions">
      <button
        data-star-part="startButton"
        type="button"
        class="star-timer-base__button star-timer-base__button--primary"
        [disabled]="totalMs() === 0 || state() === 'done'"
        (click)="toggle()"
      >
        {{ toggleText() }}
      </button>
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
  `,
})
export class StarTimer {
  private readonly defaults = injectStarControlDefaults(['sm', 'md', 'lg']);
  protected readonly text = inject(STAR_UI_TEXT);
  private readonly announcer = inject(StarAnnouncer);
  private readonly zone = inject(NgZone);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));

  /** Length of the countdown in seconds (default 60). */
  readonly duration = input(60, { transform: numberAttribute });
  /** Starts the countdown as soon as the timer is shown (in the browser). */
  readonly autoStart = input(false, { transform: booleanAttribute });
  /** Shows the progress ring around the time (default `true`). */
  readonly showProgress = input(true, { transform: booleanAttribute });
  /** Announces the `timerDone` UI text when time is up (default `true`). */
  readonly announceDone = input(true, { transform: booleanAttribute });
  /** A name above the timer. It is also the accessible name of the group. */
  readonly label = input<string | null>(null);
  /** Accessible name when there is no `label`. Default: the `timer` UI text. */
  readonly ariaLabel = input<string | null>(null);
  /** BCP 47 locale of the digits. Default: `locale` of `provideStarNg`. */
  readonly locale = input<string | undefined>(this.defaults.locale ?? undefined);
  /** Size. Default: `size` of `provideStarNg`, else `md`. */
  readonly size = input<'sm' | 'md' | 'lg'>(this.defaults.size ?? 'md');

  /** Emits the new state after Start, Pause, Resume, Reset and the end of the countdown. */
  readonly stateChange = output<StarTimerState>();
  /** Emits when the countdown reaches zero. */
  readonly completed = output<void>();

  protected readonly totalMs = computed(() => {
    const seconds = this.duration();
    return Number.isFinite(seconds) && seconds > 0 ? Math.round(seconds * 1000) : 0;
  });
  private readonly _remaining = linkedSignal(() => this.totalMs());
  private readonly _state = linkedSignal<number, StarTimerState>({
    source: this.totalMs,
    // A new duration resets an idle or finished timer; a running or paused one keeps going.
    computation: (_, previous) =>
      previous && (previous.value === 'running' || previous.value === 'paused')
        ? previous.value
        : 'idle',
  });
  /** `Date.now()` at which the running countdown reaches zero. */
  private deadline = 0;
  private interval: ReturnType<typeof setInterval> | undefined;

  /** `idle`, `running`, `paused` or `done`. */
  readonly state = this._state.asReadonly();
  /** Remaining time in milliseconds. */
  readonly remaining = this._remaining.asReadonly();

  protected readonly timeText = computed(() =>
    // Whole seconds round up, so the timer shows 0:00 only at the end.
    formatStarDuration(Math.ceil(this._remaining() / 1000) * 1000, {
      hours: this.totalMs() >= 3_600_000,
      locale: this.locale(),
    }),
  );
  /** Ring: 0 when full, 100 when empty (`pathLength` 100). */
  protected readonly dashOffset = computed(() => {
    const total = this.totalMs();
    return total ? Math.round((1 - this._remaining() / total) * 10_000) / 100 : 100;
  });
  protected readonly toggleText = computed(() => {
    const state = this._state();
    if (state === 'running') return this.text.timerPause;
    return state === 'paused' ? this.text.timerResume : this.text.timerStart;
  });
  protected readonly accessibleName = computed(
    () => this.label() || this.ariaLabel() || this.text.timer,
  );

  constructor() {
    inject(DestroyRef).onDestroy(() => this.stopTicking());
    // After the first render (browser only), so `autoStart` and `duration` hold their bound values.
    afterNextRender(() => {
      if (this.autoStart()) this.start();
    });
  }

  /** Starts, or resumes after a pause. A finished timer starts again from the full duration. */
  start(): void {
    const state = this._state();
    if (state === 'running' || this.totalMs() === 0) return;
    if (state === 'done') this._remaining.set(this.totalMs());
    this.deadline = Date.now() + this._remaining();
    this._state.set('running');
    this.startTicking();
    this.stateChange.emit('running');
  }

  /** Pauses; `start()` resumes. */
  pause(): void {
    if (this._state() !== 'running') return;
    this._remaining.set(Math.max(0, this.deadline - Date.now()));
    this.stopTicking();
    this._state.set('paused');
    this.stateChange.emit('paused');
  }

  /** Stops and sets the time back to the full duration. */
  reset(): void {
    this.stopTicking();
    this._remaining.set(this.totalMs());
    if (this._state() !== 'idle') {
      this._state.set('idle');
      this.stateChange.emit('idle');
    }
  }

  protected toggle(): void {
    if (this._state() === 'running') this.pause();
    else this.start();
  }

  private tick(): void {
    const left = Math.max(0, this.deadline - Date.now());
    this._remaining.set(left);
    if (left > 0) return;
    this.stopTicking();
    this.zone.run(() => {
      this._state.set('done');
      this.stateChange.emit('done');
      this.completed.emit();
      if (this.announceDone()) {
        void this.announcer.announce(this.text.timerDone, 'assertive', { source: 'starTimer' });
      }
    });
  }

  private startTicking(): void {
    if (!this.browser) return;
    this.stopTicking();
    // Outside the zone: a zone-based application does not run change detection on every tick.
    this.zone.runOutsideAngular(() => {
      this.interval = setInterval(() => this.tick(), 200);
    });
  }

  private stopTicking(): void {
    clearInterval(this.interval);
    this.interval = undefined;
  }
}
