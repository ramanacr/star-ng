import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import {
  afterNextRender,
  booleanAttribute,
  DestroyRef,
  Directive,
  effect,
  ElementRef,
  inject,
  Injector,
  input,
  PLATFORM_ID,
  untracked,
} from '@angular/core';

/** Elements that take the focus: the host itself, or the first one inside a control host. */
const FOCUSABLE =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [contenteditable="true"], [tabindex]:not([tabindex="-1"])';

/**
 * Focuses its element once it is rendered and visible (PrimeNG `pAutoFocus`). The native
 * `autofocus` attribute works only on page load; this directive also works for an element that
 * `@if` adds later, and for content of an overlay, a dialog or a drawer. Put it on a focusable
 * element, or on a StarNG control host such as `star-select`: the first focusable element inside
 * gets the focus.
 *
 * ```html
 * @if (renaming()) {
 *   <input starInput starAutoFocus selectText [value]="name()" aria-label="Name" />
 * }
 * <star-select starAutoFocus [options]="cities" ariaLabel="City" />
 * <input starInput [starAutoFocus]="editing()" aria-label="Note" />
 * ```
 *
 * - Once per appearance: after the element is rendered, when the input turns `true`, and again
 *   after it was hidden (for example a closed dialog) and is shown again. While it is hidden (inside
 *   a closed `<dialog>`, `display: none`), the directive waits until it is visible.
 * - No focus steal: when the focus has moved since the element appeared (the user clicked or
 *   tabbed elsewhere), the directive does nothing until the next appearance. The input turning
 *   `false` cancels a pending focus.
 * - Order with `star-dialog`, `star-drawer`, the bottom sheet and `star-popover`: the directive
 *   marks its element with `data-autofocus`, which these containers already read. The container
 *   opens, then moves the focus to the marked element (or the first focusable element inside it);
 *   the directive sees the focus there and only selects the text (`selectText`). A container with
 *   `focusOnShow` false focuses its own box; the directive then moves the focus to its element.
 * - SSR: nothing runs on the server; the focus moves after the first render in the browser.
 */
@Directive({
  selector: '[starAutoFocus]',
  host: { '[attr.data-autofocus]': "enabled() ? '' : null" },
})
export class StarAutoFocus {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly document = inject(DOCUMENT);
  private readonly injector = inject(Injector);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));

  /** Focuses the element when it appears. `false` turns the directive off. Default `true`. */
  readonly enabled = input(true, { alias: 'starAutoFocus', transform: booleanAttribute });
  /** Selects the text of the focused `input` or `textarea` (for example a name to rename). */
  readonly selectText = input(false, { transform: booleanAttribute });

  /** True from the start of an appearance until the focus is done or skipped. */
  private pending = false;
  /** The focused element when the current appearance started. */
  private baseline: Element | null = null;
  private observer: ResizeObserver | null = null;

  constructor() {
    effect(() => {
      const on = this.enabled();
      untracked(() => (on ? this.start() : this.stop()));
    });
    inject(DestroyRef).onDestroy(() => this.stop());
  }

  /** Starts an appearance: focus after the next render, or when the element becomes visible. */
  private start(): void {
    if (!this.browser) return;
    this.pending = true;
    this.baseline = this.document.activeElement;
    afterNextRender(() => this.attempt(), { injector: this.injector });
    if (!this.observer && typeof ResizeObserver === 'function') {
      // A hidden element has no size: a change of size tells when it is shown or hidden again.
      this.observer = new ResizeObserver(() => this.onResize());
      this.observer.observe(this.host.nativeElement);
    }
  }

  private stop(): void {
    this.pending = false;
    this.baseline = null;
    this.observer?.disconnect();
    this.observer = null;
  }

  private onResize(): void {
    if (!this.enabled()) return;
    if (isVisible(this.host.nativeElement)) {
      this.attempt();
    } else if (!this.pending) {
      // Hidden after an appearance: the next show is a new appearance.
      this.pending = true;
      this.baseline = this.document.activeElement;
    }
  }

  /** Focuses the element when it is visible and the focus has not moved since it appeared. */
  private attempt(): void {
    const host = this.host.nativeElement;
    if (!this.pending || !this.enabled() || !host.isConnected || !isVisible(host)) return;
    this.pending = false;
    const target = host.matches(FOCUSABLE) ? host : host.querySelector<HTMLElement>(FOCUSABLE);
    if (!target) return;
    const active = this.document.activeElement;
    if (active !== target && !(active && host.contains(active))) {
      // The focus moved since the element appeared, to an element that does not contain it
      // (a container such as the body or a dialog box that focused itself does not count).
      if (active && active !== this.baseline && !active.contains(host)) return;
      target.focus();
      if (this.document.activeElement !== target) return;
    }
    if (this.selectText()) selectAll(target);
  }
}

/**
 * True when the element is rendered and not hidden. Without `checkVisibility` (older browsers,
 * DOM without layout): no `hidden` ancestor and no closed `<dialog>` around it.
 */
function isVisible(element: HTMLElement): boolean {
  if (typeof element.checkVisibility === 'function') return element.checkVisibility();
  return !element.closest('[hidden], dialog:not([open])');
}

/** Selects the text of an `input` or a `textarea`; other elements and types are left alone. */
function selectAll(element: HTMLElement): void {
  if (!(element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement)) return;
  try {
    element.select();
  } catch {
    // A type without a text selection.
  }
}
