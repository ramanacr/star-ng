import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';

/**
 * Puts the real timers back after a spec ran on fake ones, without stopping jsdom's frames.
 *
 * jsdom 31 runs animation frames, the focus fix-up and media query updates on one shared
 * 1000/60 ms `setTimeout`, and starts it only when none is pending. If that timer is started
 * while `setTimeout` is fake (a DOM, style or focus change is enough, also with the default
 * `vi.useFakeTimers()`), `vi.useRealTimers()` drops it with the fake clock: it never fires, and
 * jsdom starts no other. The spec files of a worker share one window (Vitest `isolate: false`),
 * so no animation frame comes for the rest of the worker, and a later spec that waits for one
 * times out. Running the pending fake timers first lets the frame end on the fake clock.
 *
 * By default the test module is destroyed first, so that no component schedules more timers
 * (an autoplay interval would never let the clock run out). Pass `destroy: false` to go on
 * with the same fixture on the real timers.
 */
export async function useRealTimers({ destroy = true }: { destroy?: boolean } = {}): Promise<void> {
  try {
    if (vi.isFakeTimers()) {
      if (destroy) TestBed.resetTestingModule();
      await vi.runAllTimersAsync();
    }
  } finally {
    vi.useRealTimers();
  }
}
