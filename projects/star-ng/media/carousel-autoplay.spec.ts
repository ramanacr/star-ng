import { Component, signal, viewChild } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { useRealTimers } from '../specs/real-timers';
import {
  StarCarousel,
  StarCarouselIndicator,
  StarCarouselIndicatorLabel,
  StarCarouselIndicators,
  StarCarouselItem,
  StarCarouselTransition,
} from './media';

const root = () => document.documentElement;
const realMatchMedia = document.defaultView!.matchMedia;

@Component({
  imports: [StarCarousel, StarCarouselItem, StarCarouselIndicator],
  template: `
    <button type="button" class="outside">Outside</button>
    <star-carousel
      ariaLabel="News"
      [items]="items()"
      [numVisible]="numVisible()"
      [autoplay]="autoplay()"
      [transition]="transition()"
      [pauseOnHover]="pauseOnHover()"
      [pauseOnFocus]="pauseOnFocus()"
      [autoplayReducedMotion]="reducedMotionToo()"
      [showNavigators]="navigators()"
      [showIndicators]="indicators()"
      [showAutoplayButton]="playButton()"
      [indicators]="dashStyle()"
      [indicatorLabel]="dashLabel()"
      [(page)]="page"
    >
      <ng-template starCarouselItem let-n
        ><b class="slide">{{ n }}</b
        ><a class="slide-link" href="#s">Read</a></ng-template
      >
      @if (customDots()) {
        <ng-template starCarouselIndicator let-p let-active="active" let-progress="progress"
          ><b class="dash" [attr.data-progress]="progress">{{ p }}</b></ng-template
        >
      }
    </star-carousel>
  `,
})
class Host {
  readonly items = signal([1, 2, 3, 4]);
  readonly numVisible = signal(1);
  readonly autoplay = signal(0);
  readonly transition = signal<StarCarouselTransition>('slide');
  readonly pauseOnHover = signal(true);
  readonly pauseOnFocus = signal(true);
  readonly reducedMotionToo = signal(false);
  readonly navigators = signal(true);
  readonly indicators = signal(true);
  readonly playButton = signal(true);
  readonly customDots = signal(false);
  readonly dashStyle = signal<StarCarouselIndicators>('dots');
  readonly dashLabel = signal<StarCarouselIndicatorLabel | null>(null);
  readonly page = signal(0);
  readonly carousel = viewChild.required(StarCarousel);
}

interface Setup {
  fixture: ComponentFixture<Host>;
  host: Host;
  el: HTMLElement;
  carousel: HTMLElement;
  track: HTMLElement;
  /** Runs the timers for `ms` and renders. */
  wait(ms: number): void;
  render(): void;
}

function setup(change?: (host: Host) => void): Setup {
  const fixture = TestBed.createComponent(Host);
  change?.(fixture.componentInstance);
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  const render = () => fixture.detectChanges();
  return {
    fixture,
    host: fixture.componentInstance,
    el,
    carousel: el.querySelector<HTMLElement>('star-carousel')!,
    track: el.querySelector<HTMLElement>('.star-carousel__track')!,
    // In steps, with a render after each, as the zoneless scheduler of an application does.
    wait(ms: number) {
      for (let left = ms; left > 0; left -= 10) {
        vi.advanceTimersByTime(Math.min(10, left));
        render();
      }
    },
    render,
  };
}

function reduceMotion(reduce: boolean): void {
  const view = document.defaultView!;
  view.matchMedia = ((query: string) =>
    query.includes('reduce')
      ? ({ matches: reduce } as MediaQueryList)
      : realMatchMedia.call(view, query)) as typeof view.matchMedia;
}

describe('StarCarousel autoplay, controls and fade', () => {
  beforeEach(() => {
    root().removeAttribute('data-star-motion');
    reduceMotion(false);
    vi.useFakeTimers();
  });
  afterEach(async () => {
    document.defaultView!.matchMedia = realMatchMedia;
    root().removeAttribute('data-star-motion');
    await useRealTimers();
  });

  it('turns the pages, and pause() / play() stop and start it; playing() follows', () => {
    const t = setup((h) => h.autoplay.set(1000));
    const carousel = t.host.carousel();
    expect(carousel.playing()).toBe(true);
    t.wait(1000);
    expect(t.host.page()).toBe(1);
    carousel.pause();
    t.render();
    expect(carousel.playing()).toBe(false);
    t.wait(5000);
    expect(t.host.page()).toBe(1);
    expect(t.el.querySelector('[aria-label="Play slides"]')).not.toBeNull();
    carousel.play();
    t.render();
    expect(carousel.playing()).toBe(true);
    t.wait(1000);
    expect(t.host.page()).toBe(2);
    // After the last page comes the first.
    t.wait(2000);
    expect(t.host.page()).toBe(0);
  });

  it('the built-in button calls pause and play', () => {
    const t = setup((h) => h.autoplay.set(1000));
    t.el.querySelector<HTMLButtonElement>('[aria-label="Pause slides"]')!.click();
    t.render();
    expect(t.host.carousel().playing()).toBe(false);
    t.el.querySelector<HTMLButtonElement>('[aria-label="Play slides"]')!.click();
    t.render();
    expect(t.host.carousel().playing()).toBe(true);
  });

  it('a hover pause keeps the time that passed; a new page starts the interval again', () => {
    const t = setup((h) => h.autoplay.set(1000));
    t.wait(600);
    t.carousel.dispatchEvent(new MouseEvent('mouseenter'));
    t.wait(3000);
    expect(t.host.page()).toBe(0);
    t.carousel.dispatchEvent(new MouseEvent('mouseleave'));
    // The rest of the interval (400ms), not a full one. The render steps are 10ms.
    t.wait(370);
    expect(t.host.page()).toBe(0);
    t.wait(50);
    expect(t.host.page()).toBe(1);
    // A page set from outside starts a full interval.
    t.wait(500);
    t.host.page.set(3);
    t.wait(980);
    expect(t.host.page()).toBe(3);
    t.wait(30);
    expect(t.host.page()).toBe(0);
  });

  it('pauseOnHover and pauseOnFocus false keep the pages turning', () => {
    const t = setup((h) => {
      h.autoplay.set(1000);
      h.pauseOnHover.set(false);
      h.pauseOnFocus.set(false);
    });
    t.carousel.dispatchEvent(new MouseEvent('mouseenter'));
    t.el
      .querySelector('.star-carousel__controls button')!
      .dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    t.wait(1000);
    expect(t.host.page()).toBe(1);
    // Turning with the focus inside: the live region stays off.
    expect(t.track.getAttribute('aria-live')).toBe('off');
  });

  it('pauses while the focus is inside, with pauseOnFocus (the default)', () => {
    const t = setup((h) => h.autoplay.set(1000));
    t.el
      .querySelector('.star-carousel__controls button')!
      .dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    t.wait(3000);
    expect(t.host.page()).toBe(0);
  });

  it('the live region is off while autoplay turns, polite when paused or the focus is inside', () => {
    const t = setup((h) => h.autoplay.set(1000));
    expect(t.track.getAttribute('aria-live')).toBe('off');
    // Hover pauses, but the user does not move the pages: still off (APG).
    t.carousel.dispatchEvent(new MouseEvent('mouseenter'));
    t.render();
    expect(t.track.getAttribute('aria-live')).toBe('off');
    t.carousel.dispatchEvent(new MouseEvent('mouseleave'));
    // The focus inside: the user moves the pages and hears each one.
    const next = t.el.querySelector<HTMLButtonElement>('[aria-label="Next slides"]')!;
    next.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    t.render();
    expect(t.track.getAttribute('aria-live')).toBe('polite');
    next.dispatchEvent(
      new FocusEvent('focusout', { bubbles: true, relatedTarget: t.el.querySelector('.outside') }),
    );
    t.render();
    expect(t.track.getAttribute('aria-live')).toBe('off');
    t.host.carousel().pause();
    t.render();
    expect(t.track.getAttribute('aria-live')).toBe('polite');
  });

  it('under reduced motion autoplay starts paused and polite; Play or autoplayReducedMotion start it', () => {
    reduceMotion(true);
    const t = setup((h) => h.autoplay.set(1000));
    const carousel = t.host.carousel();
    expect(carousel.playing()).toBe(false);
    expect(t.track.getAttribute('aria-live')).toBe('polite');
    expect(t.el.querySelector('[aria-label="Play slides"]')).not.toBeNull();
    t.wait(3000);
    expect(t.host.page()).toBe(0);
    carousel.play();
    t.wait(1000);
    expect(t.host.page()).toBe(1);

    const own = setup((h) => {
      h.autoplay.set(1000);
      h.reducedMotionToo.set(true);
    });
    expect(own.host.carousel().playing()).toBe(true);
    own.wait(1000);
    expect(own.host.page()).toBe(1);
  });

  it('reducedMotion "always" (data-star-motion) also starts paused', () => {
    root().setAttribute('data-star-motion', 'reduced');
    const t = setup((h) => h.autoplay.set(1000));
    expect(t.host.carousel().playing()).toBe(false);
  });

  it('showNavigators, showIndicators and showAutoplayButton hide the built-in controls', () => {
    const t = setup((h) => {
      h.autoplay.set(1000);
      h.navigators.set(false);
      h.indicators.set(false);
    });
    // The pause button stays (WCAG 2.2.2) until showAutoplayButton is false as well.
    expect(t.el.querySelectorAll('.star-carousel__controls button').length).toBe(1);
    expect(t.el.querySelector('.star-carousel__dots')).toBeNull();
    t.host.playButton.set(false);
    t.render();
    expect(t.el.querySelector('.star-carousel__controls')).toBeNull();
    // The API still drives it.
    t.host.carousel().next();
    t.render();
    expect(t.host.page()).toBe(1);
    t.host.carousel().previous();
    t.host.carousel().goTo(3);
    t.render();
    expect(t.host.page()).toBe(3);
  });

  it('gives the indicator template the progress of the interval on the current page', () => {
    const t = setup((h) => {
      h.autoplay.set(1000);
      h.customDots.set(true);
    });
    const progress = () =>
      [...t.el.querySelectorAll<HTMLElement>('.dash')].map((dash) =>
        Number(dash.dataset['progress']),
      );
    expect(progress()).toEqual([0, 0, 0, 0]);
    t.wait(500);
    const [first, ...rest] = progress();
    expect(first).toBeGreaterThan(0.4);
    expect(first).toBeLessThanOrEqual(0.5);
    expect(rest).toEqual([0, 0, 0]);
    // Paused: it stays where it is.
    t.host.carousel().pause();
    t.wait(2000);
    expect(progress()[0]).toBeCloseTo(first, 1);
    t.host.carousel().play();
    t.wait(500);
    expect(t.host.page()).toBe(1);
    expect(progress()[0]).toBe(0);
    expect(progress()[1]).toBeLessThan(0.1);
  });

  it('runs no animation frames without an indicator template or while waiting', () => {
    const view = document.defaultView!;
    const frames = vi.spyOn(view, 'requestAnimationFrame');
    const t = setup((h) => h.autoplay.set(1000));
    t.wait(500);
    const plain = frames.mock.calls.length;
    t.host.customDots.set(true);
    t.render();
    t.wait(200);
    expect(frames.mock.calls.length).toBeGreaterThan(plain);
    t.host.carousel().pause();
    t.render();
    const paused = frames.mock.calls.length;
    t.wait(1000);
    expect(frames.mock.calls.length).toBe(paused);
    frames.mockRestore();
    // Without an indicator template only the renders of the page changes ask for frames.
    expect(plain).toBeLessThan(5);
  });

  describe('progress dashes (indicators="progress")', () => {
    const fills = (t: Setup) =>
      [...t.el.querySelectorAll<HTMLElement>('.star-carousel__dash-fill')].map((fill) =>
        Number(fill.style.getPropertyValue('--star-carousel-dash-fill')),
      );

    it('fills the dash of the current page over the interval, keeps the past ones full and stops with a pause', () => {
      const t = setup((h) => {
        h.autoplay.set(1000);
        h.dashStyle.set('progress');
      });
      expect(t.el.querySelectorAll('.star-carousel__dot--dash').length).toBe(4);
      expect(fills(t)).toEqual([0, 0, 0, 0]);
      t.wait(500);
      const [first, ...rest] = fills(t);
      expect(first).toBeGreaterThan(0.4);
      expect(first).toBeLessThanOrEqual(0.5);
      expect(rest).toEqual([0, 0, 0]);
      t.host.carousel().pause();
      t.wait(2000);
      expect(fills(t)[0]).toBeCloseTo(first, 1);
      t.host.carousel().play();
      t.wait(500);
      expect(t.host.page()).toBe(1);
      const [past, current, next] = fills(t);
      expect(past).toBe(1);
      expect(current).toBeLessThan(0.1);
      expect(next).toBe(0);
    });

    it('draws the current dash full without autoplay and under reduced motion, without frames', () => {
      const still = setup((h) => {
        h.dashStyle.set('progress');
        h.page.set(2);
      });
      still.render();
      expect(fills(still)).toEqual([1, 1, 1, 0]);
      TestBed.resetTestingModule();

      reduceMotion(true);
      const view = document.defaultView!;
      const frames = vi.spyOn(view, 'requestAnimationFrame');
      const t = setup((h) => {
        h.autoplay.set(1000);
        h.dashStyle.set('progress');
        h.reducedMotionToo.set(true);
      });
      const before = frames.mock.calls.length;
      expect(fills(t)).toEqual([1, 0, 0, 0]);
      t.wait(1000);
      // The page turns (autoplayReducedMotion) with no fill animation.
      expect(t.host.page()).toBe(1);
      expect(fills(t)).toEqual([1, 1, 0, 0]);
      expect(frames.mock.calls.length - before).toBeLessThan(5);
      frames.mockRestore();
    });

    it('names each button with indicatorLabel and marks the current one', () => {
      const t = setup((h) => {
        h.dashStyle.set('progress');
        h.dashLabel.set((n, total) => `Show announcement ${n} of ${total}`);
      });
      const buttons = t.el.querySelectorAll<HTMLButtonElement>('.star-carousel__dot');
      expect(buttons[1].getAttribute('aria-label')).toBe('Show announcement 2 of 4');
      expect(buttons[0].getAttribute('aria-current')).toBe('true');
      buttons[3].click();
      t.render();
      expect(t.host.page()).toBe(3);
      expect(buttons[3].getAttribute('aria-current')).toBe('true');
    });

    it('a starCarouselIndicator template replaces the drawn dash', () => {
      const t = setup((h) => {
        h.dashStyle.set('progress');
        h.customDots.set(true);
      });
      expect(t.el.querySelector('.star-carousel__dash')).toBeNull();
      expect(t.el.querySelectorAll('.dash').length).toBe(4);
    });
  });

  it('fade: shows the slides of the page in place, without scrolling, and hides the others', () => {
    const t = setup((h) => {
      h.transition.set('fade');
      h.items.set([1, 2, 3, 4, 5]);
      h.numVisible.set(2);
    });
    expect(t.carousel.classList).toContain('star-carousel--fade');
    // Nothing to scroll: the track is not a tab stop.
    expect(t.track.hasAttribute('tabindex')).toBe(false);
    const slides = () => [...t.el.querySelectorAll<HTMLElement>('.star-carousel__slide')];
    const on = () =>
      slides()
        .map((slide, i) => (slide.classList.contains('star-carousel__slide--on') ? i : -1))
        .filter((i) => i >= 0);
    const cells = () =>
      slides().map((slide) => slide.style.getPropertyValue('--star-carousel-slot'));
    expect(on()).toEqual([0, 1]);
    expect(cells()).toEqual(['1', '2', '1', '2', '1']);
    const scrolls = vi.fn();
    t.track.scrollBy = scrolls;
    t.host.carousel().next();
    t.render();
    expect(t.host.page()).toBe(1);
    expect(on()).toEqual([2, 3]);
    // The last page shows the last two slides: 4 and 5 (index 3 and 4).
    t.host.carousel().next();
    t.render();
    expect(on()).toEqual([3, 4]);
    expect(cells()).toEqual(['2', '1', '2', '1', '2']);
    expect(scrolls).not.toHaveBeenCalled();
  });

  it('fade: the cross-fade starts one frame after the first render, not at load', () => {
    const t = setup((h) => h.transition.set('fade'));
    expect(t.carousel.classList).not.toContain('star-carousel--settled');
    t.wait(50);
    expect(t.carousel.classList).toContain('star-carousel--settled');
  });

  it('slide (the default) keeps the scrolling track', () => {
    const t = setup();
    expect(t.carousel.classList).not.toContain('star-carousel--fade');
    expect(t.track.getAttribute('tabindex')).toBe('0');
    expect(t.el.querySelector('.star-carousel__slide--on')).toBeNull();
    expect(t.el.querySelector<HTMLElement>('.star-carousel__slide')!.style.cssText).toBe('');
  });
});
