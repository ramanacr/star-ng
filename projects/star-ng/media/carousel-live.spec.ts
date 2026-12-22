import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { useRealTimers } from '../specs/real-timers';
import { StarCarousel, StarCarouselItem } from './media';

// The live region and the timing of autoplay, with the inputs the carousel always had: these
// guard the behavior of `autoplay` itself (APG carousel pattern, WCAG 2.2.2).

const root = () => document.documentElement;
const realMatchMedia = document.defaultView!.matchMedia;

function reduceMotion(reduce: boolean): void {
  const view = document.defaultView!;
  view.matchMedia = ((query: string) =>
    query.includes('reduce')
      ? ({ matches: reduce } as MediaQueryList)
      : realMatchMedia.call(view, query)) as typeof view.matchMedia;
}

@Component({
  imports: [StarCarousel, StarCarouselItem],
  template: `
    <button type="button" class="outside">Outside</button>
    <star-carousel ariaLabel="News" [items]="items" [autoplay]="1000">
      <ng-template starCarouselItem let-n>{{ n }}</ng-template>
    </star-carousel>
  `,
})
class Host {
  readonly items = [1, 2, 3, 4];
}

function setup() {
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  const render = () => fixture.detectChanges();
  const current = () =>
    [...el.querySelectorAll('.star-carousel__dot')].findIndex(
      (dot) => dot.getAttribute('aria-current') === 'true',
    );
  return {
    el,
    render,
    current,
    carousel: el.querySelector<HTMLElement>('star-carousel')!,
    track: el.querySelector<HTMLElement>('.star-carousel__track')!,
    // In steps of 10ms with a render after each, as the zoneless scheduler of an application.
    wait(ms: number) {
      for (let left = ms; left > 0; left -= 10) {
        vi.advanceTimersByTime(Math.min(10, left));
        render();
      }
    },
  };
}

describe('StarCarousel autoplay: live region and timing', () => {
  beforeEach(() => {
    root().removeAttribute('data-star-motion');
    reduceMotion(false);
    vi.useFakeTimers();
  });
  afterEach(async () => {
    document.defaultView!.matchMedia = realMatchMedia;
    await useRealTimers();
  });

  it('the live region is polite while the keyboard focus is inside (the user moves the pages)', () => {
    const t = setup();
    expect(t.track.getAttribute('aria-live')).toBe('off');
    t.el
      .querySelector('[aria-label="Next slides"]')!
      .dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    t.render();
    expect(t.track.getAttribute('aria-live')).toBe('polite');
  });

  it('under reduced motion autoplay starts paused: a Play button and a polite region', () => {
    reduceMotion(true);
    const t = setup();
    expect(t.el.querySelector('[aria-label="Play slides"]')).not.toBeNull();
    expect(t.el.querySelector('[aria-label="Pause slides"]')).toBeNull();
    expect(t.track.getAttribute('aria-live')).toBe('polite');
  });

  it('after a hover pause the page waits for the rest of its interval, not for a tick', () => {
    const t = setup();
    t.wait(300);
    t.carousel.dispatchEvent(new MouseEvent('mouseenter'));
    t.wait(3200);
    t.carousel.dispatchEvent(new MouseEvent('mouseleave'));
    // 300ms of the interval had passed: the page turns about 700ms after the pointer leaves.
    t.wait(600);
    expect(t.current()).toBe(0);
    t.wait(150);
    expect(t.current()).toBe(1);
  });
});
