import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { StarClockDisplay, StarClockFace } from './clock';

// 16 November 2026, 14:05:30 UTC.
const INSTANT = Date.UTC(2026, 10, 16, 14, 5, 30);

@Component({
  imports: [StarClockDisplay],
  template: `
    <star-clock
      [face]="face()"
      [time]="time()"
      [timeZone]="zone()"
      [hourFormat]="hourFormat()"
      [showSeconds]="seconds()"
      [showDate]="date()"
      [showTimeZone]="showZone()"
      [label]="label()"
      locale="en-GB"
    />
  `,
})
class Host {
  readonly face = signal<StarClockFace>('digital');
  readonly time = signal<Date | number | string | null>(INSTANT);
  readonly zone = signal<string | undefined>('UTC');
  readonly hourFormat = signal<'12' | '24' | undefined>('24');
  readonly seconds = signal(true);
  readonly date = signal(false);
  readonly showZone = signal(false);
  readonly label = signal<string | null>(null);
}

describe('clock', () => {
  async function setup(change?: (host: Host) => void) {
    const fixture = TestBed.createComponent(Host);
    change?.(fixture.componentInstance);
    await fixture.whenStable();
    const el = fixture.nativeElement.querySelector('star-clock') as HTMLElement;
    const update = async (fn: (host: Host) => void) => {
      fn(fixture.componentInstance);
      await fixture.whenStable();
    };
    return { el, update };
  }
  const text = (el: HTMLElement, selector: string) =>
    el.querySelector(selector)?.textContent?.trim() ?? null;

  it('is a timer with the time as text in a time element', async () => {
    const { el } = await setup();
    expect(el.getAttribute('role')).toBe('timer');
    expect(el.getAttribute('aria-label')).toBe('UTC');
    expect(text(el, 'time')).toBe('14:05:30');
    expect(el.querySelector('time')!.getAttribute('datetime')).toBe('2026-11-16T14:05:30.000Z');
    expect(el.querySelector('svg')).toBeNull();
  });

  it('follows the time zone, the 12-hour clock and showSeconds', async () => {
    const { el, update } = await setup();
    await update((h) => h.zone.set('Asia/Tokyo'));
    expect(text(el, 'time')).toBe('23:05:30');
    await update((h) => h.zone.set('America/New_York'));
    expect(text(el, 'time')).toBe('09:05:30');
    await update((h) => {
      h.hourFormat.set('12');
      h.seconds.set(false);
      h.zone.set('UTC');
    });
    expect(text(el, 'time')!.replace(/\s/g, ' ').toLowerCase()).toBe('2:05 pm');
  });

  it('shows a label (also the accessible name), the date and the zone name', async () => {
    const { el } = await setup((h) => {
      h.label.set('Tokyo');
      h.zone.set('Asia/Tokyo');
      h.date.set(true);
      h.showZone.set(true);
    });
    expect(text(el, '.star-clock__label')).toBe('Tokyo');
    expect(el.getAttribute('aria-label')).toBe('Tokyo');
    expect(text(el, '.star-clock__date')).toBe('Monday 16 November');
    expect(text(el, '.star-clock__zone')).toMatch(/GMT\+9|JST/);
  });

  it('analog: hands at the time, the text kept for a screen reader', async () => {
    const { el, update } = await setup((h) => h.face.set('analog'));
    expect(el.classList).toContain('star-clock--analog');
    expect(el.querySelector('svg')!.getAttribute('aria-hidden')).toBe('true');
    const rotation = (part: string) =>
      el.querySelector(`[data-star-part="${part}"]`)!.getAttribute('transform');
    // 14:05:30 → hour hand at 2 h 5 min, minute at 5.5 min, second at 30 s.
    expect(rotation('hourHandle')).toBe('rotate(62.5 50 50)');
    expect(rotation('minuteHandle')).toBe('rotate(33 50 50)');
    expect(rotation('secondHandle')).toBe('rotate(180 50 50)');
    expect(el.querySelectorAll('[data-star-part="tickItem"]')).toHaveLength(60);
    expect(el.querySelectorAll('[data-star-part="numberText"]')).toHaveLength(12);
    expect(el.querySelector('time')!.classList).toContain('star-clock__time--hidden');
    await update((h) => h.seconds.set(false));
    expect(el.querySelector('[data-star-part="secondHandle"]')).toBeNull();
  });

  it('ticks in the browser while no fixed time is set', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] });
    try {
      vi.setSystemTime(INSTANT);
      // jsdom 31 runs requestAnimationFrame on the faked setTimeout: step one frame so whenStable settles.
      const ready = setup((h) => h.time.set(null));
      await vi.advanceTimersByTimeAsync(17);
      const { el } = await ready;
      expect(text(el, 'time')).toBe('14:05:30');
      vi.advanceTimersByTime(1010);
      TestBed.tick();
      expect(text(el, 'time')).toBe('14:05:31');
    } finally {
      // A frame left on the faked setTimeout stops jsdom 31's frames for the next spec files too.
      TestBed.resetTestingModule();
      await vi.runAllTimersAsync();
      vi.useRealTimers();
    }
  });
});
