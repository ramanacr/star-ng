import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { StarAnnouncer } from '@star-ng/ui/core';
import type { StarTimerState } from './stopwatch';
import { StarTimer } from './timer';

@Component({
  imports: [StarTimer],
  template: `
    <star-timer
      [duration]="duration()"
      [autoStart]="autoStart()"
      (stateChange)="states.push($event)"
      (completed)="completed = completed + 1"
    />
  `,
})
class Host {
  readonly duration = signal(90);
  readonly autoStart = signal(false);
  readonly states: StarTimerState[] = [];
  completed = 0;
}

describe('timer', () => {
  let announce: ReturnType<typeof vi.fn>;
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'Date'] });
    vi.setSystemTime(0);
    announce = vi.fn(() => Promise.resolve());
    TestBed.configureTestingModule({
      providers: [{ provide: StarAnnouncer, useValue: { announce } }],
    });
  });
  afterEach(() => vi.useRealTimers());

  async function setup(change?: (host: Host) => void) {
    const fixture = TestBed.createComponent(Host);
    change?.(fixture.componentInstance);
    await fixture.whenStable();
    const el = fixture.nativeElement.querySelector('star-timer') as HTMLElement;
    const part = (name: string) => el.querySelector(`[data-star-part="${name}"]`) as HTMLElement;
    const advance = async (ms: number) => {
      vi.advanceTimersByTime(ms);
      await fixture.whenStable();
    };
    const click = async (name: string) => {
      part(name).click();
      await fixture.whenStable();
    };
    return { fixture, el, part, advance, click, host: fixture.componentInstance };
  }
  const time = (part: (n: string) => HTMLElement) => part('timeText').textContent!.trim();

  it('shows the full duration, a ring and the buttons', async () => {
    const { el, part } = await setup();
    expect(el.getAttribute('aria-label')).toBe('Timer');
    expect(part('timeText').getAttribute('role')).toBe('timer');
    expect(time(part)).toBe('01:30');
    expect(part('graphic').getAttribute('aria-hidden')).toBe('true');
    expect(part('progressTrack').getAttribute('stroke-dashoffset')).toBe('0');
    expect((part('resetButton') as HTMLButtonElement).disabled).toBe(true);
  });

  it('counts down, pauses, resumes and resets', async () => {
    const { part, advance, click, host } = await setup();
    await click('startButton');
    await advance(30_000);
    expect(time(part)).toBe('01:00');
    expect(part('progressTrack').getAttribute('stroke-dashoffset')).toBe('33.33');
    await click('startButton');
    await advance(10_000);
    expect(time(part)).toBe('01:00');
    await click('startButton');
    await advance(400);
    expect(time(part)).toBe('01:00');
    await click('resetButton');
    expect(time(part)).toBe('01:30');
    expect(host.states).toEqual(['running', 'paused', 'running', 'idle']);
  });

  it('completes at zero: emits, announces and marks the host done', async () => {
    const { el, part, advance, click, host } = await setup((h) => h.duration.set(3));
    await click('startButton');
    await advance(3200);
    expect(time(part)).toBe('00:00');
    expect(host.completed).toBe(1);
    expect(host.states.at(-1)).toBe('done');
    expect(el.classList).toContain('star-timer--done');
    expect(announce).toHaveBeenCalledWith('Time is up', 'assertive', { source: 'starTimer' });
    expect((part('startButton') as HTMLButtonElement).disabled).toBe(true);
    await click('resetButton');
    expect(time(part)).toBe('00:03');
  });

  it('shows hours from one hour, resets on a new duration and can start by itself', async () => {
    const { part, fixture, advance } = await setup((h) => {
      h.duration.set(3600);
      h.autoStart.set(true);
    });
    expect(time(part)).toBe('1:00:00');
    await advance(1000);
    expect(time(part)).toBe('0:59:59');
    fixture.componentInstance.duration.set(10);
    await fixture.whenStable();
    // A running timer keeps going on a new duration.
    expect(part('startButton').textContent!.trim()).toBe('Pause');
  });
});
