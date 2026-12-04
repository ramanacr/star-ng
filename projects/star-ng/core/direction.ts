import { Directionality } from '@angular/cdk/bidi';
import {
  DestroyRef,
  DOCUMENT,
  EnvironmentProviders,
  inject,
  provideEnvironmentInitializer,
  Service,
  signal,
} from '@angular/core';

/** Text direction of an element: left-to-right or right-to-left. */
export type StarDirection = 'ltr' | 'rtl';

/**
 * Text direction in force at one element. A `dir` attribute on the element or on an ancestor
 * decides; with `dir="auto"` or no attribute the computed `direction` decides. The function
 * reads the DOM each time it is called, so a handler that calls it follows a direction change at
 * run time, and a part of the page that has its own `dir` attribute is respected.
 *
 * Controls use it in key handlers and pointer math: the horizontal arrow keys follow the visual
 * direction, so in `rtl` the left arrow means "next".
 */
export function starDirectionOf(element: Element | null | undefined): StarDirection {
  if (!element) return 'ltr';
  const attribute = element.closest('[dir]')?.getAttribute('dir')?.toLowerCase();
  if (attribute === 'rtl' || attribute === 'ltr') return attribute;
  const view = element.ownerDocument.defaultView;
  return view?.getComputedStyle(element).direction === 'rtl' ? 'rtl' : 'ltr';
}

/** `true` when the element is laid out right-to-left. See `starDirectionOf`. */
export function starIsRtl(element: Element | null | undefined): boolean {
  return starDirectionOf(element) === 'rtl';
}

/**
 * Key of a keyboard event in "inline" terms: `'ArrowRight'` means toward the end of the line and
 * `'ArrowLeft'` toward the start, whatever the direction. In right-to-left the two arrow keys are
 * swapped; every other key is returned as it is. A handler can then be written once, as for
 * left-to-right text:
 *
 * ```ts
 * switch (starInlineKey(event)) {
 *   case 'ArrowRight': // next item in reading order
 * }
 * ```
 *
 * The element decides the direction; it defaults to `event.currentTarget`.
 */
export function starInlineKey(event: KeyboardEvent, element?: Element | null): string {
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return event.key;
  const target = element ?? (event.currentTarget instanceof Element ? event.currentTarget : null);
  if (!starIsRtl(target ?? (event.target instanceof Element ? event.target : null)))
    return event.key;
  return event.key === 'ArrowLeft' ? 'ArrowRight' : 'ArrowLeft';
}

/**
 * Direction of the application: the `dir` attribute of `<html>` (or `<body>`), followed at run
 * time. Controls that open an overlay or a menu (CDK `Overlay`, `CdkMenu`) inject it. It does
 * two things:
 *
 * 1. `value` is a signal, so a control can react when the application switches the direction.
 * 2. It keeps the root `Directionality` of `@angular/cdk/bidi` in step with the page. That
 *    service reads the attribute once when it is created; without this, overlays and menus
 *    would keep the old direction after a switch.
 *
 * The application only sets `dir` on `<html>`: `document.documentElement.dir = 'rtl'`.
 */
@Service()
export class StarDirectionService {
  private readonly document = inject(DOCUMENT);
  private readonly directionality = inject(Directionality, { optional: true });

  private readonly current = signal<StarDirection>(this.read());
  /** The direction of the page now. */
  readonly value = this.current.asReadonly();

  constructor() {
    this.sync();
    const view = this.document.defaultView;
    if (!view || typeof view.MutationObserver !== 'function') return;
    const observer = new view.MutationObserver(() => this.refresh());
    const options = { attributes: true, attributeFilter: ['dir'] };
    observer.observe(this.document.documentElement, options);
    if (this.document.body) observer.observe(this.document.body, options);
    inject(DestroyRef).onDestroy(() => observer.disconnect());
  }

  /** Reads the attribute again. The observer calls it; call it by hand after a change that the observer cannot see. */
  refresh(): void {
    const next = this.read();
    if (next === this.current()) return;
    this.current.set(next);
    this.sync();
  }

  private read(): StarDirection {
    const raw = (
      this.document.body?.dir ||
      this.document.documentElement.dir ||
      'ltr'
    ).toLowerCase();
    if (raw === 'auto') {
      return this.document.defaultView?.getComputedStyle(this.document.documentElement)
        .direction === 'rtl'
        ? 'rtl'
        : 'ltr';
    }
    return raw === 'rtl' ? 'rtl' : 'ltr';
  }

  private sync(): void {
    const target = this.directionality;
    if (!target || target.valueSignal() === this.current()) return;
    target.valueSignal.set(this.current());
    target.change.emit(this.current());
  }
}

/**
 * Starts `StarDirectionService` when the application starts. Optional: the controls that open
 * an overlay start the service themselves. Use it when the direction changes at run time before
 * any such control exists, or when your own code reads `StarDirectionService.value`.
 *
 * ```ts
 * bootstrapApplication(App, { providers: [provideStarDirection()] });
 * ```
 */
export function provideStarDirection(): EnvironmentProviders {
  return provideEnvironmentInitializer(() => {
    inject(StarDirectionService);
  });
}

/**
 * Left and right arrow keys of a native horizontal `<input type="range">` in right-to-left. The
 * thumb of a right-to-left range starts on the right, and Chromium and Firefox step it toward the
 * arrow: left raises the value. WebKit steps by the key name (left lowers the value), so the
 * thumb moves away from the arrow. The handler steps the value itself in right-to-left and fires
 * `input` and `change` as the browser does, so every browser behaves the same. Other keys, a
 * vertical range (`aria-orientation="vertical"`) and left-to-right are left to the browser.
 */
export function ɵstarRtlRangeKey(event: KeyboardEvent): void {
  const input = event.currentTarget;
  if (!(input instanceof HTMLInputElement) || input.type !== 'range' || input.disabled) return;
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  if (input.getAttribute('aria-orientation') === 'vertical' || !starIsRtl(input)) return;
  event.preventDefault();
  const before = input.value;
  const step = input.step === 'any' ? 1 : Number(input.step) || 1;
  const min = input.min === '' ? 0 : Number(input.min);
  const max = input.max === '' ? 100 : Number(input.max);
  const next = input.valueAsNumber + (event.key === 'ArrowLeft' ? step : -step);
  input.value = String(Math.min(max, Math.max(min, next)));
  if (input.value === before) return;
  input.dispatchEvent(new Event('input', { bubbles: true }));
  input.dispatchEvent(new Event('change', { bubbles: true }));
}

/**
 * Left and right arrow keys of a native radio in right-to-left. Chromium and Firefox move to the
 * next radio of the group with the left arrow (the reading order runs to the left); WebKit moves
 * to the previous one. The handler moves to the next enabled radio of the same group in
 * right-to-left (left: next, right: previous, wrapping at the ends), focuses and clicks it, as the
 * browser does. Other keys and left-to-right are left to the browser.
 */
export function ɵstarRtlRadioKey(event: KeyboardEvent): void {
  const radio = event.currentTarget;
  if (!(radio instanceof HTMLInputElement) || radio.type !== 'radio' || !radio.name) return;
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  if (!starIsRtl(radio)) return;
  const root = radio.form ?? radio.getRootNode();
  if (!(root instanceof Document || root instanceof ShadowRoot || root instanceof HTMLFormElement))
    return;
  const group = Array.from(root.querySelectorAll<HTMLInputElement>('input[type="radio"]')).filter(
    (item) => item.name === radio.name && item.form === radio.form,
  );
  const enabled = group.filter((item) => !item.disabled);
  const index = enabled.indexOf(radio);
  if (index < 0 || enabled.length < 2) return;
  event.preventDefault();
  const offset = event.key === 'ArrowLeft' ? 1 : -1;
  const next = enabled[(index + offset + enabled.length) % enabled.length];
  next.focus();
  next.click();
}
