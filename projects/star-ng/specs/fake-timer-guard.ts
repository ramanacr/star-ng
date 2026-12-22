import { afterEach, beforeEach, vi } from 'vitest';

/**
 * Test setup for `ng test star-ng` (angular.json `setupFiles`). Not part of the package.
 *
 * Fails the test that leaves jsdom without animation frames, in that test. jsdom 31 runs every
 * animation frame, focus fix-up and media query update on one shared timer, and starts it only
 * when none is pending. A test that triggers a frame while `setTimeout` is fake and then calls
 * `vi.useRealTimers()` drops that timer with the fake clock: jsdom never starts another, and
 * since the spec files of a worker share one window (`isolate: false`), a later, unrelated spec
 * that waits for a frame times out.
 *
 * To stay cheap, only a test that called `vi.useFakeTimers()` is checked. After its own
 * `afterEach` hooks (the hooks of this file run last: Vitest runs `afterEach` hooks in reverse
 * order of registration), the timers must be real again and one animation frame must come.
 */

const FRAME_WAIT_MS = 100;
const HINT =
  'Put the real timers back with `useRealTimers()` from projects/star-ng/specs/real-timers.ts, ' +
  'which runs the pending fake timers first.';

interface GuardState {
  usedFakeTimers: boolean;
}

// The setup file runs again for every spec file of a worker: wrap `vi.useFakeTimers` once.
const globalKey = Symbol.for('star-ng.fakeTimerGuard');
const holder = globalThis as unknown as Record<symbol, GuardState | undefined>;
let state = holder[globalKey];
if (!state) {
  const guardState: GuardState = { usedFakeTimers: false };
  state = guardState;
  holder[globalKey] = guardState;
  const useFakeTimers = vi.useFakeTimers.bind(vi);
  vi.useFakeTimers = (...args: Parameters<typeof vi.useFakeTimers>) => {
    guardState.usedFakeTimers = true;
    return useFakeTimers(...args);
  };
}
const guard = state;

beforeEach(() => {
  guard.usedFakeTimers = false;
});

afterEach(async () => {
  if (!guard.usedFakeTimers) return;
  guard.usedFakeTimers = false;
  if (vi.isFakeTimers()) {
    vi.useRealTimers();
    throw new Error(`The test left the fake timers on. ${HINT}`);
  }
  const frame = await new Promise<boolean>((resolve) => {
    const timeout = setTimeout(() => resolve(false), FRAME_WAIT_MS);
    requestAnimationFrame(() => {
      clearTimeout(timeout);
      resolve(true);
    });
  });
  if (!frame) {
    throw new Error(
      `No animation frame came within ${FRAME_WAIT_MS} ms after the test: it dropped jsdom's ` +
        'rendering timer with the fake clock (a frame, focus or style change while setTimeout ' +
        'was fake, then vi.useRealTimers()), so no later spec file in this worker gets a frame. ' +
        HINT,
    );
  }
});
