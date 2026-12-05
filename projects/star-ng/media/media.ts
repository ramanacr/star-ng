import { isPlatformBrowser, NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
  afterRenderEffect,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  contentChildren,
  DestroyRef,
  Directive,
  DOCUMENT,
  effect,
  ElementRef,
  forwardRef,
  inject,
  input,
  model,
  PLATFORM_ID,
  signal,
  TemplateRef,
  untracked,
  viewChild,
} from '@angular/core';
import {
  STAR_SLOT_HOST,
  STAR_UI_TEXT,
  StarIconContext,
  starIsRtl,
  starPrefersReducedMotion,
  StarSlot,
  starSlot,
  starSlotMap,
  StarStyled,
  ɵSTAR_PART_HOST,
} from '@star-ng/ui/core';

// ---------------------------------------------------------------- Carousel

/** Slide template: `<ng-template starCarouselItem let-item>`. */
@Directive({ selector: 'ng-template[starCarouselItem]' })
export class StarCarouselItem<T = unknown> {
  readonly starCarouselItemOf = input<readonly T[] | null>(null);
  readonly template = inject<TemplateRef<{ $implicit: T; index: number }>>(TemplateRef);
  static ngTemplateContextGuard<T>(
    _dir: StarCarouselItem<T>,
    _ctx: unknown,
  ): _ctx is { $implicit: T; index: number } {
    return true;
  }
}

/** Context of the `starCarouselIndicator` slot. */
export interface StarCarouselIndicatorContext {
  /** The page of this indicator, from `0`. */
  readonly $implicit: number;
  /** The page is the current one. */
  readonly active: boolean;
  /**
   * The part of the autoplay interval that has passed on the current page, from `0` to `1`, for a
   * progress dash. `0` on the other pages and without autoplay; it stays where it is while the
   * carousel is paused. It is updated once per frame only while the carousel turns.
   */
  readonly progress: number;
}

/** How `star-carousel` goes from one page to the next: scroll sideways, or fade in place. */
export type StarCarouselTransition = 'slide' | 'fade';

/**
 * How `star-carousel` draws its page indicators: `'dots'` (default), or `'progress'`: one dash per
 * page that fills over the autoplay interval of the current page.
 */
export type StarCarouselIndicators = 'dots' | 'progress';

/** Accessible name of a page indicator of `star-carousel`: `page` from 1, of `total` pages. */
export type StarCarouselIndicatorLabel = (page: number, total: number) => string;

/**
 * Content of each page indicator (dot) of `star-carousel`: the button, its name and
 * `aria-current` stay. PrimeNG indicator template. The content is decorative (`aria-hidden`).
 */
@Directive({
  selector: 'ng-template[starCarouselIndicator]',
  providers: [{ provide: StarSlot, useExisting: StarCarouselIndicator }],
})
export class StarCarouselIndicator extends StarSlot<StarCarouselIndicatorContext> {
  readonly name = 'carouselIndicator';

  static ngTemplateContextGuard(
    _dir: StarCarouselIndicator,
    _ctx: unknown,
  ): _ctx is StarCarouselIndicatorContext {
    return true;
  }
}

/**
 * One responsive option of `star-carousel`: below or at `breakpoint` (a pixel width, for example
 * `'768px'`), the carousel shows `numVisible` slides and moves `numScroll` per page.
 */
export interface StarCarouselResponsiveOption {
  readonly breakpoint: string;
  readonly numVisible: number;
  readonly numScroll?: number;
}

/**
 * Carousel (PrimeNG `p-carousel`) on CSS scroll snap: swipe and trackpad work natively,
 * previous / next buttons, page dots, `numVisible` items per page, optional autoplay with a
 * pause button (WCAG 2.2.2) that also pauses on hover and focus. `transition="fade"` cross-fades
 * the pages in place instead of scrolling. The public methods (`next()`, `previous()`, `goTo()`,
 * `play()`, `pause()`) and signals (`page`, `playing`) drive it from controls of the application.
 *
 * `<star-carousel [items]="news" [numVisible]="3" ariaLabel="News"><ng-template starCarouselItem let-n>…</ng-template></star-carousel>`
 *
 * Slots (content children): `starCarouselItem` (each slide, PrimeNG `#item`), `starHeader` and
 * `starFooter` (above and below, `#header`, `#footer`), `starIcon` with `previous` and `next`
 * (`#previousicon`, `#nexticon`), `starCarouselIndicator` (the content of each dot).
 *
 * PrimeNG names that star-ng covers in another way: `value` = `items`, `autoplayInterval` =
 * `autoplay`, `onPage` = `pageChange` (of the `page` model), `contentClass`,
 * `indicatorsContentClass`, `indicatorStyleClass`, `prevButtonProps` and `nextButtonProps` = `pt`.
 */
@Component({
  selector: 'star-carousel',
  hostDirectives: [{ directive: StarStyled, inputs: ['pt', 'unstyled'] }],
  viewProviders: [{ provide: ɵSTAR_PART_HOST, useExisting: StarStyled }],
  imports: [NgTemplateOutlet],
  providers: [{ provide: STAR_SLOT_HOST, useExisting: forwardRef(() => StarCarousel) }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'star-carousel',
    role: 'region',
    'aria-roledescription': 'carousel',
    '[attr.aria-label]': 'ariaLabel()',
    '[class.star-carousel--vertical]': "orientation() === 'vertical'",
    '[class.star-carousel--fade]': 'fade()',
    '[style.--star-visible]': 'visible()',
    '(mouseenter)': 'hovered.set(true)',
    '(mouseleave)': 'hovered.set(false)',
    '(focusin)': 'focused.set(true)',
    '(focusout)': 'onFocusOut($event)',
  },
  template: `
    @if (headerSlot(); as custom) {
      <div data-star-part="headerPanel" class="star-carousel__header">
        <ng-container *ngTemplateOutlet="custom" />
      </div>
    }
    @if (showNavigators() || playButton()) {
      <div data-star-part="controlsPanel" class="star-carousel__controls">
        @if (playButton()) {
          <button
            data-star-part="controlButton"
            type="button"
            class="star-select__icon-btn"
            [attr.aria-label]="playing() ? text.pauseSlides : text.playSlides"
            (click)="playing() ? pause() : play()"
          >
            <i
              data-star-part="controlIcon"
              class="ph-bold"
              [class.ph-pause]="playing()"
              [class.ph-play]="!playing()"
              aria-hidden="true"
            ></i>
          </button>
        }
        @if (showNavigators()) {
          <button
            data-star-part="controlButton"
            type="button"
            class="star-select__icon-btn"
            [attr.aria-label]="text.previousSlides"
            [disabled]="!circular() && page() === 0"
            (click)="previous()"
          >
            @if (icons().get('previous'); as custom) {
              <span data-star-part="previousIcon" aria-hidden="true">
                <ng-container *ngTemplateOutlet="custom; context: iconContext" />
              </span>
            } @else {
              <i
                data-star-part="previousIcon"
                class="ph-bold star-icon-mirror"
                [class.ph-caret-left]="orientation() !== 'vertical'"
                [class.ph-caret-up]="orientation() === 'vertical'"
                aria-hidden="true"
              ></i>
            }
          </button>
          <button
            data-star-part="controlButton"
            type="button"
            class="star-select__icon-btn"
            [attr.aria-label]="text.nextSlides"
            [disabled]="!circular() && page() >= pages() - 1"
            (click)="next()"
          >
            @if (icons().get('next'); as custom) {
              <span data-star-part="nextIcon" aria-hidden="true">
                <ng-container *ngTemplateOutlet="custom; context: iconContext" />
              </span>
            } @else {
              <i
                data-star-part="nextIcon"
                class="ph-bold star-icon-mirror"
                [class.ph-caret-right]="orientation() !== 'vertical'"
                [class.ph-caret-down]="orientation() === 'vertical'"
                aria-hidden="true"
              ></i>
            }
          </button>
        }
      </div>
    }
    <div
      data-star-part="track"
      #track
      class="star-carousel__track"
      role="group"
      [attr.tabindex]="fade() ? null : 0"
      [style.height]="orientation() === 'vertical' ? verticalViewPortHeight() : null"
      [attr.aria-label]="ariaLabel()"
      [attr.aria-live]="live()"
      (scrollend)="syncPage()"
    >
      @for (item of items(); track $index; let i = $index) {
        <div
          data-star-part="slidePanel"
          class="star-carousel__slide"
          [class.star-carousel__slide--on]="fade() && shows(i)"
          [style.--star-carousel-slot]="fade() ? slot(i) : null"
          role="group"
          aria-roledescription="slide"
          [attr.aria-label]="text.ofTotal(i + 1, items().length)"
        >
          @if (itemTemplate(); as custom) {
            <ng-container
              *ngTemplateOutlet="custom.template; context: { $implicit: item, index: i }"
            />
          }
        </div>
      }
    </div>
    @if (showIndicators() && pages() > 1) {
      <div data-star-part="indicatorList" class="star-carousel__dots">
        @for (dot of dots(); track dot) {
          <button
            data-star-part="indicatorButton"
            type="button"
            class="star-carousel__dot"
            [class.star-carousel__dot--on]="dot === page()"
            [class.star-carousel__dot--custom]="!!indicatorSlot()"
            [class.star-carousel__dot--dash]="dashes()"
            [attr.aria-label]="dotLabel(dot)"
            [attr.aria-current]="dot === page() || null"
            (click)="goTo(dot)"
          >
            @if (indicatorSlot(); as custom) {
              <span data-star-part="indicatorText" aria-hidden="true">
                <ng-container
                  *ngTemplateOutlet="
                    custom;
                    context: {
                      $implicit: dot,
                      active: dot === page(),
                      progress: dot === page() ? progress() : 0,
                    }
                  "
                />
              </span>
            } @else if (dashes()) {
              <span data-star-part="indicatorTrack" class="star-carousel__dash" aria-hidden="true">
                <span
                  data-star-part="indicatorFillText"
                  class="star-carousel__dash-fill"
                  [style.--star-carousel-dash-fill]="fill(dot)"
                ></span>
              </span>
            }
          </button>
        }
      </div>
    }
    @if (footerSlot(); as custom) {
      <div data-star-part="footerPanel" class="star-carousel__footer">
        <ng-container *ngTemplateOutlet="custom" />
      </div>
    }
  `,
})
export class StarCarousel<T = unknown> {
  protected readonly text = inject(STAR_UI_TEXT);
  private readonly doc = inject(DOCUMENT);
  /** The slides: one item per slide. The `starCarouselItem` template draws each item. */
  readonly items = input<readonly T[]>([]);
  /** Number of slides in one page. */
  readonly numVisible = input(1);
  /**
   * Number of slides that one step moves. Default: `numVisible` (a full page). PrimeNG
   * `numScroll`.
   */
  readonly numScroll = input<number | null>(null);
  /**
   * `numVisible` and `numScroll` per screen width: the option with the smallest `breakpoint` that
   * is not below the window width wins. `breakpoint` is a pixel width (`'768px'`); other units
   * are not converted. The width is read after the first render. PrimeNG `responsiveOptions`.
   */
  readonly responsiveOptions = input<readonly StarCarouselResponsiveOption[]>([]);
  /** `'horizontal'` (default) or `'vertical'` (set `verticalViewPortHeight`). PrimeNG `orientation`. */
  readonly orientation = input<'horizontal' | 'vertical'>('horizontal');
  /** CSS height of the track in the vertical orientation (default `'300px'`). */
  readonly verticalViewPortHeight = input('300px');
  /** Next on the last page goes to the first, previous on the first to the last. PrimeNG `circular`. */
  readonly circular = input(false, { transform: booleanAttribute });
  /** Shows the page dots (default `true`). PrimeNG `showIndicators`. */
  readonly showIndicators = input(true, { transform: booleanAttribute });
  /**
   * `'dots'` (default) or `'progress'`: one dash per page. With autoplay the dash of the current
   * page fills over the interval and the page turns when it is full; it stops while autoplay waits
   * (Pause, hover, focus) and goes on from there. The dashes of the pages before stay full. Under
   * reduced motion the current dash is full at once, without an animation. A `starCarouselIndicator`
   * template replaces the drawn dot or dash. The tokens are `--star-carousel-dash-*`.
   */
  readonly indicators = input<StarCarouselIndicators>('dots');
  /**
   * Accessible name of each indicator button, from the page (from 1) and the number of pages, for
   * example `(n, total) => 'Show announcement ' + n + ' of ' + total`. Default: the UI text `page`
   * ("Page 2").
   */
  readonly indicatorLabel = input<StarCarouselIndicatorLabel | null>(null);
  /** Shows the previous and next buttons (default `true`). PrimeNG `showNavigators`. */
  readonly showNavigators = input(true, { transform: booleanAttribute });
  /**
   * Autoplay interval in milliseconds (0 = off). PrimeNG `autoplayInterval`. While motion is
   * reduced (system setting or `reducedMotion: 'always'`) autoplay starts paused, unless
   * `autoplayReducedMotion` is set; the Play button (or `play()`) still starts it.
   */
  readonly autoplay = input(0);
  /** Autoplay also starts while motion is reduced. Default `false` (WCAG 2.2.2, 2.3.3). */
  readonly autoplayReducedMotion = input(false, { transform: booleanAttribute });
  /** Autoplay waits while the pointer is over the carousel. Default `true` (WCAG 2.2.2). */
  readonly pauseOnHover = input(true, { transform: booleanAttribute });
  /**
   * Autoplay waits while the keyboard focus is inside the carousel (its own controls, the slides,
   * the header and footer). Default `true` (WCAG 2.2.2).
   */
  readonly pauseOnFocus = input(true, { transform: booleanAttribute });
  /**
   * Shows the built-in Pause / Play button with autoplay (default `true`). WCAG 2.2.2: with
   * `false`, the application must show its own pause control that calls `pause()` and `play()`
   * and reads `playing()`.
   */
  readonly showAutoplayButton = input(true, { transform: booleanAttribute });
  /**
   * `'slide'` (default) scrolls the track sideways (or down). `'fade'` stacks the slides in place
   * and cross-fades the pages (no motion under reduced motion: the page changes at once); a fade
   * carousel has no swipe, so keep the navigators or provide controls. The duration is the token
   * `--star-carousel-fade-duration`.
   */
  readonly transition = input<StarCarouselTransition>('slide');
  /** Accessible name of the carousel region. */
  readonly ariaLabel = input<string | null>(null);
  /** The current page, from `0`. Two-way. PrimeNG `page` and `onPage`. */
  readonly page = model(0);
  protected readonly itemTemplate = contentChild(StarCarouselItem);
  private readonly track = viewChild.required<ElementRef<HTMLElement>>('track');
  private readonly slots = contentChildren(StarSlot, { descendants: true });
  protected readonly headerSlot = starSlot<object>(this.slots, this, 'header');
  protected readonly footerSlot = starSlot<object>(this.slots, this, 'footer');
  protected readonly indicatorSlot = starSlot<StarCarouselIndicatorContext>(
    this.slots,
    this,
    'carouselIndicator',
  );
  protected readonly icons = starSlotMap<StarIconContext>(this.slots, this, 'icon');
  protected readonly iconContext: StarIconContext = {};

  /** `play()` (true) or `pause()` (false); `null` until either is called: the default state. */
  private readonly playRequest = signal<boolean | null>(null);
  /** Motion is reduced now (system setting or `reducedMotion: 'always'`). */
  private readonly reducedMotion = signal(starPrefersReducedMotion(this.doc));
  /**
   * Autoplay is on: an interval is set and it is not paused with `pause()` or the Pause button.
   * It is `false` at first while motion is reduced (unless `autoplayReducedMotion`). It stays
   * `true` while the carousel only waits for the pointer or the focus to leave.
   */
  readonly playing = computed(
    () =>
      this.autoplay() > 0 &&
      (this.playRequest() ?? (this.autoplayReducedMotion() || !this.reducedMotion())),
  );
  /** The built-in Pause / Play button shows. */
  protected readonly playButton = computed(() => this.autoplay() > 0 && this.showAutoplayButton());
  protected readonly fade = computed(() => this.transition() === 'fade');
  /** The built-in progress dashes draw (no indicator template). */
  protected readonly dashes = computed(
    () => this.indicators() === 'progress' && !this.indicatorSlot(),
  );
  /**
   * Share of the interval that has passed on this page (0 to 1), for the indicator template. It
   * is written once per frame only while the carousel turns and has an indicator template.
   */
  protected readonly progress = signal(0);
  private readonly hostElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  protected readonly hovered = signal(false);
  protected readonly focused = signal(false);
  /** Autoplay waits while the pointer is over the carousel or the focus is inside it. */
  protected readonly paused = computed(
    () => (this.pauseOnHover() && this.hovered()) || (this.pauseOnFocus() && this.focused()),
  );
  /** The pages turn by themselves now. */
  private readonly rotating = computed(() => this.playing() && !this.paused() && this.pages() > 1);
  /**
   * The live region (APG carousel): `off` while autoplay turns the pages, so a screen reader does
   * not read every page; `polite` when autoplay is off or paused, and while the focus is inside
   * (the user moves the pages and hears each one).
   */
  protected readonly live = computed(() =>
    this.playing() && !(this.pauseOnFocus() && this.focused()) ? 'off' : 'polite',
  );
  /** Window width for `responsiveOptions` (`Infinity` on the server: no option applies). */
  private readonly width = signal(Number.POSITIVE_INFINITY);
  private readonly active = computed(() => {
    const width = this.width();
    return (
      [...this.responsiveOptions()]
        .map((option) => ({ option, px: parseFloat(option.breakpoint) }))
        .filter(({ px }) => Number.isFinite(px) && width <= px)
        .sort((a, b) => a.px - b.px)[0]?.option ?? null
    );
  });
  /** Slides per page, after the responsive options. */
  protected readonly visible = computed(() =>
    Math.max(1, this.active()?.numVisible ?? this.numVisible()),
  );
  /** Slides per step, after the responsive options. */
  private readonly scroll = computed(() =>
    Math.max(1, this.active()?.numScroll ?? this.numScroll() ?? this.visible()),
  );
  protected readonly pages = computed(() => {
    const count = this.items().length;
    const visible = this.visible();
    if (count <= visible) return 1;
    return Math.ceil((count - visible) / this.scroll()) + 1;
  });
  protected readonly dots = computed(() => Array.from({ length: this.pages() }, (_, i) => i));
  /** Index of the first slide of the current page. */
  private readonly first = computed(() =>
    Math.min(this.page() * this.scroll(), Math.max(0, this.items().length - this.visible())),
  );
  /** Time of the interval that has passed on the current page, while autoplay waits. */
  private elapsed = 0;
  /** The page and interval that `elapsed` belongs to. */
  private elapsedFor: readonly [number, number] = [-1, 0];
  /** The page that the track shows now; a new `page` from outside scrolls to it. */
  private shown = 0;

  constructor() {
    const browser = isPlatformBrowser(inject(PLATFORM_ID));
    // Autoplay: one timer for the rest of the interval of the current page. A pause (hover, focus,
    // `pause()`) keeps the time that has passed and the next run goes on from there; a new page or
    // a new interval starts from 0. With an indicator template, one animation frame loop writes
    // the progress while the pages turn, and nothing runs while they wait.
    if (browser) {
      effect((onCleanup) => {
        const ms = this.autoplay();
        const page = this.page();
        const run = this.rotating();
        const withProgress = !!this.indicatorSlot() || (this.dashes() && !this.reducedMotion());
        const [lastPage, lastMs] = this.elapsedFor;
        if (page !== lastPage || ms !== lastMs) {
          this.elapsed = 0;
          this.elapsedFor = [page, ms];
        }
        this.progress.set(ms > 0 ? Math.min(1, this.elapsed / ms) : 0);
        if (!run) return;
        const start = Date.now();
        const timer = setTimeout(() => this.advance(), Math.max(0, ms - this.elapsed));
        const view = this.doc.defaultView;
        let frame = 0;
        if (withProgress && view?.requestAnimationFrame) {
          const tick = () => {
            this.progress.set(Math.min(1, (this.elapsed + Date.now() - start) / ms));
            frame = view.requestAnimationFrame(tick);
          };
          frame = view.requestAnimationFrame(tick);
        }
        onCleanup(() => {
          clearTimeout(timer);
          if (frame) view?.cancelAnimationFrame(frame);
          this.elapsed += Date.now() - start;
        });
      });
    }
    // A page set from outside (the `page` model) moves the track, after the render.
    afterRenderEffect(() => {
      const page = this.page();
      if (page !== this.shown) untracked(() => this.goTo(page));
    });
    const view = this.doc.defaultView;
    if (browser && view) {
      const motion = view.matchMedia?.('(prefers-reduced-motion: reduce)');
      const onMotion = () => this.reducedMotion.set(starPrefersReducedMotion(this.doc));
      motion?.addEventListener?.('change', onMotion);
      inject(DestroyRef).onDestroy(() => motion?.removeEventListener?.('change', onMotion));
      const onResize = () => this.width.set(view.innerWidth);
      let settleFrame = 0;
      const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
      // After the first render, so the client starts with the prerendered markup.
      afterNextRender(() => {
        onResize();
        view.addEventListener('resize', onResize, { passive: true });
        // The fade transition starts one frame after the first render: a style that arrives late
        // (a stylesheet that loads after the page, hydration) does not fade the slides at load.
        // The class is set on the element directly: it changes no binding, so no render runs.
        const settle = () => host.classList.add('star-carousel--settled');
        if (typeof view.requestAnimationFrame === 'function')
          settleFrame = view.requestAnimationFrame(settle);
        else settle();
      });
      inject(DestroyRef).onDestroy(() => {
        view.removeEventListener('resize', onResize);
        if (settleFrame) view.cancelAnimationFrame?.(settleFrame);
      });
    }
  }

  /** Name of the indicator button of `dot` (from 0). */
  protected dotLabel(dot: number): string {
    const label = this.indicatorLabel();
    return label ? label(dot + 1, this.pages()) : this.text.page(dot + 1);
  }

  /**
   * How full the dash of `dot` is (0 to 1): the pages before are full and the pages after empty.
   * The current page follows the autoplay interval; without autoplay or under reduced motion
   * (no fill animation) it is full.
   */
  protected fill(dot: number): number {
    const page = this.page();
    if (dot !== page) return dot < page ? 1 : 0;
    if (this.autoplay() <= 0 || this.reducedMotion()) return 1;
    return this.progress();
  }

  /** The focus left the carousel (not only one of its buttons). */
  protected onFocusOut(event: FocusEvent): void {
    const next = event.relatedTarget as Node | null;
    if (!next || !this.hostElement.contains(next)) this.focused.set(false);
  }

  /** Starts autoplay (or goes on with it), also while motion is reduced. Needs `autoplay`. */
  play(): void {
    this.playRequest.set(true);
  }

  /** Stops autoplay until `play()` or the Play button. The page stays. */
  pause(): void {
    this.playRequest.set(false);
  }

  /** The next page of autoplay: after the last page comes the first one. */
  private advance(): void {
    this.goTo(this.page() >= this.pages() - 1 ? 0 : this.page() + 1);
  }

  /** The slide `index` is on the current page. */
  protected shows(index: number): boolean {
    const first = this.first();
    return index >= first && index < first + this.visible();
  }

  /** Grid cell of the slide `index` in a fade carousel: its place on the page, from 1. */
  protected slot(index: number): number {
    const visible = this.visible();
    return ((((index - this.first()) % visible) + visible) % visible) + 1;
  }

  /** Goes to the previous page (to the last one from the first with `circular`). */
  previous(): void {
    const page = this.page();
    this.goTo(page === 0 && this.circular() ? this.pages() - 1 : page - 1);
  }

  /** Goes to the next page (to the first one from the last with `circular`). */
  next(): void {
    const page = this.page();
    this.goTo(page >= this.pages() - 1 && this.circular() ? 0 : page + 1);
  }

  /**
   * Goes to `page` (from `0`, kept within the pages). A slide carousel scrolls there, smooth or
   * at once under reduced motion; a fade carousel shows the page in place.
   */
  goTo(page: number): void {
    const target = Math.min(Math.max(page, 0), this.pages() - 1);
    this.shown = target;
    this.page.set(target);
    if (this.fade()) return;
    const track = this.track().nativeElement;
    const first = this.first();
    const slide = track.children[first] as HTMLElement | undefined;
    const behavior = starPrefersReducedMotion(this.doc) ? 'auto' : 'smooth';
    if (this.orientation() === 'vertical') {
      const distance = slide
        ? slide.getBoundingClientRect().top - track.getBoundingClientRect().top
        : -track.scrollTop;
      track.scrollBy?.({ top: distance, behavior });
      return;
    }
    // Scroll by the distance between the slide and the track at their inline-start edge. In
    // right-to-left the scroll offset is negative and the first slide is at the right edge, so a
    // distance (not an absolute `scrollLeft`) works in both directions.
    const distance = slide ? this.distanceToStart(slide, track) : -track.scrollLeft;
    track.scrollBy?.({ left: distance, behavior });
  }

  /** Pixels to scroll so that the inline-start edge of the slide meets the one of the track. */
  private distanceToStart(slide: HTMLElement, track: HTMLElement): number {
    const slideBox = slide.getBoundingClientRect();
    const trackBox = track.getBoundingClientRect();
    return starIsRtl(track) ? slideBox.right - trackBox.right : slideBox.left - trackBox.left;
  }

  /** Keeps dots in sync after a swipe. */
  protected syncPage(): void {
    if (this.fade()) return;
    const track = this.track().nativeElement;
    const slide = track.children[0] as HTMLElement | undefined;
    const vertical = this.orientation() === 'vertical';
    const size = (vertical ? slide?.offsetHeight : slide?.offsetWidth) || 1;
    // `scrollLeft` is zero or negative in right-to-left: its size is the distance from the start.
    const offset = vertical ? track.scrollTop : Math.abs(track.scrollLeft);
    const page = Math.min(this.pages() - 1, Math.round(offset / (size * this.scroll())));
    this.shown = page;
    this.page.set(page);
  }
}

// ---------------------------------------------------------------- Galleria and image

export * from './galleria';

export * from './image';
