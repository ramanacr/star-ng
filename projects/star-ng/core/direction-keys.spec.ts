import { ɵstarRtlRadioKey, ɵstarRtlRangeKey } from './direction';

/** Builds a container with the given direction, attached to the document. */
function container(dir: 'rtl' | 'ltr', html: string): HTMLElement {
  const host = document.createElement('div');
  host.dir = dir;
  host.innerHTML = html;
  document.body.appendChild(host);
  return host;
}

/** Dispatches a keydown on the element with the handler bound as `currentTarget`. */
function press(
  element: HTMLElement,
  key: string,
  handler: (event: KeyboardEvent) => void,
  init: KeyboardEventInit = {},
): KeyboardEvent {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init });
  element.addEventListener('keydown', handler, { once: true });
  element.dispatchEvent(event);
  return event;
}

describe('ɵstarRtlRangeKey', () => {
  let host: HTMLElement | undefined;
  afterEach(() => host?.remove());

  it('raises the value with the left arrow in right-to-left and fires input and change', () => {
    host = container('rtl', '<input type="range" min="0" max="10" step="2" value="4" />');
    const input = host.querySelector('input')!;
    const events: string[] = [];
    input.addEventListener('input', () => events.push('input'));
    input.addEventListener('change', () => events.push('change'));
    const event = press(input, 'ArrowLeft', ɵstarRtlRangeKey);
    expect(event.defaultPrevented).toBe(true);
    expect(input.value).toBe('6');
    expect(events).toEqual(['input', 'change']);
  });

  it('lowers the value with the right arrow and stops at the minimum without events', () => {
    host = container('rtl', '<input type="range" min="0" max="10" value="1" />');
    const input = host.querySelector('input')!;
    press(input, 'ArrowRight', ɵstarRtlRangeKey);
    expect(input.value).toBe('0');
    const events: string[] = [];
    input.addEventListener('input', () => events.push('input'));
    press(input, 'ArrowRight', ɵstarRtlRangeKey);
    expect(input.value).toBe('0');
    expect(events).toEqual([]);
  });

  it('leaves left-to-right, vertical ranges and modified keys to the browser', () => {
    host = container('ltr', '<input type="range" value="50" />');
    expect(
      press(host.querySelector('input')!, 'ArrowLeft', ɵstarRtlRangeKey).defaultPrevented,
    ).toBe(false);
    host.remove();
    host = container('rtl', '<input type="range" aria-orientation="vertical" value="50" />');
    expect(
      press(host.querySelector('input')!, 'ArrowLeft', ɵstarRtlRangeKey).defaultPrevented,
    ).toBe(false);
    host.remove();
    host = container('rtl', '<input type="range" value="50" />');
    const input = host.querySelector('input')!;
    expect(press(input, 'ArrowLeft', ɵstarRtlRangeKey, { ctrlKey: true }).defaultPrevented).toBe(
      false,
    );
    expect(press(input, 'ArrowUp', ɵstarRtlRangeKey).defaultPrevented).toBe(false);
    expect(input.value).toBe('50');
  });
});

describe('ɵstarRtlRadioKey', () => {
  let host: HTMLElement | undefined;
  afterEach(() => host?.remove());

  const group = `
    <input type="radio" name="g" value="1" checked />
    <input type="radio" name="g" value="2" disabled />
    <input type="radio" name="g" value="3" />
    <input type="radio" name="other" value="x" />`;

  it('moves to the next enabled radio with the left arrow in right-to-left and checks it', () => {
    host = container('rtl', group);
    const [first, , third] = Array.from(host.querySelectorAll('input'));
    const event = press(first, 'ArrowLeft', ɵstarRtlRadioKey);
    expect(event.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(third);
    expect(third.checked).toBe(true);
  });

  it('wraps to the last radio with the right arrow on the first one', () => {
    host = container('rtl', group);
    const [first, , third] = Array.from(host.querySelectorAll('input'));
    press(first, 'ArrowRight', ɵstarRtlRadioKey);
    expect(third.checked).toBe(true);
  });

  it('leaves left-to-right to the browser', () => {
    host = container('ltr', group);
    const [first, , third] = Array.from(host.querySelectorAll('input'));
    expect(press(first, 'ArrowLeft', ɵstarRtlRadioKey).defaultPrevented).toBe(false);
    expect(third.checked).toBe(false);
  });
});
