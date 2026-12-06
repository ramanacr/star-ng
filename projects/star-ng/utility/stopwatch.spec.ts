import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { StarStopwatch, StarStopwatchLap, StarTimerState } from './stopwatch';

@Component({
  imports: [StarStopwatch],
  template: `
    <star-stopwatch
      [label]="label()"
      [showHundredths]="hundredths()"
      (stateChange)="states.push($event)"
      (lapRecorded)="laps.push($event)"
    />
  `,
})
class Host {
  readonly label = signal<string | null>(null);
  readonly hundredths = signal(true);
  readonly states: StarTimerState[] = [];
  readonly laps: StarStopwatchLap[] = [];
}

describe('stopwatch', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'Date'] });
    vi.setSystemTime(0);
  });
  afterEach(() => vi.useRealTimers());

  async function setup() {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const el = fixture.nativeElement.querySelector('star-stopwatch') as HTMLElement;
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

  it('is a named group with the time as a timer and a Start button', async () => {
    const { el, part } = await setup();
    expect(el.getAttribute('role')).toBe('group');
    expect(el.getAttribute('aria-label')).toBe('Stopwatch');
    expect(part('timeText').getAttribute('role')).toBe('timer');
    expect(part('timeText').textContent!.trim()).toBe('00:00.00');
    expect(part('startButton').textContent!.trim()).toBe('Start');
    expect((part('lapButton') as HTMLButtonElement).disabled).toBe(true);
    expect((part('resetButton') as HTMLButtonElement).disabled).toBe(true);
  });

  it('counts up, pauses, resumes and resets', async () => {
    const { part, advance, click, host } = await setup();
    await click('startButton');
    await advance(1250);
    expect(part('timeText').textContent!.trim()).toMatch(/^00:01\.2\d$/);
    expect(part('startButton').textContent!.trim()).toBe('Pause');
    await click('startButton');
    const paused = part('timeText').textContent!.trim();
    await advance(5000);
    expect(part('timeText').textContent!.trim()).toBe(paused);
    expect(part('startButton').textContent!.trim()).toBe('Resume');
    await click('startButton');
    await advance(61_000);
    expect(part('timeText').textContent!.trim()).toMatch(/^01:02\.2\d$/);
    await click('resetButton');
    expect(part('timeText').textContent!.trim()).toBe('00:00.00');
    expect(host.states).toEqual(['running', 'paused', 'running', 'idle']);
  });

  it('records laps, newest first, with their own time and the total', async () => {
    const { el, part, advance, click, host } = await setup();
    await click('startButton');
    await advance(2000);
    await click('lapButton');
    await advance(3000);
    await click('lapButton');
    expect(host.laps).toEqual([
      { index: 1, time: 2000, total: 2000 },
      { index: 2, time: 3000, total: 5000 },
    ]);
    const list = part('lapList');
    expect(list.getAttribute('aria-label')).toBe('Laps');
    const items = [...el.querySelectorAll('[data-star-part="lapItem"]')];
    expect(items.map((i) => i.getAttribute('aria-label'))).toEqual([
      'Lap 2: 00:03.00, total 00:05.00',
      'Lap 1: 00:02.00, total 00:02.00',
    ]);
    await click('resetButton');
    expect(part('lapList')).toBeNull();
  });

  it('hides hundredths and uses the label as the name', async () => {
    const { part, el, fixture } = await setup();
    fixture.componentInstance.label.set('Run');
    fixture.componentInstance.hundredths.set(false);
    await fixture.whenStable();
    expect(el.getAttribute('aria-label')).toBe('Run');
    expect(part('nameLabel').textContent!.trim()).toBe('Run');
    expect(part('timeText').textContent!.trim()).toBe('00:00');
  });
});
