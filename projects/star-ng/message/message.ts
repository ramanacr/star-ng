import { NgTemplateOutlet } from '@angular/common';
import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChildren,
  Directive,
  effect,
  forwardRef,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import {
  STAR_SLOT_HOST,
  STAR_UI_TEXT,
  StarIconContext,
  StarSlot,
  starSlot,
  starSlotMap,
  StarStyled,
  ɵSTAR_PART_HOST,
} from '@star-ng/ui/core';

export type StarMessageSeverity = 'success' | 'info' | 'warn' | 'error';

/**
 * Role of `star-message`: `'status'` (a polite live region), `'alert'` (an assertive live
 * region), `'note'` (a static note, not live) or `'none'` (no role attribute at all: a plain
 * block of text, not live). `null` is the default: `'alert'` for the `error` severity, else
 * `'status'`.
 */
export type StarMessageRole = 'status' | 'alert' | 'note' | 'none';

const ICONS: Record<StarMessageSeverity, string> = {
  success: 'ph-fill ph-check-circle',
  info: 'ph-fill ph-info',
  warn: 'ph-fill ph-warning',
  error: 'ph-fill ph-warning-circle',
};

/** Context of the `starMessageContainer` slot. */
export interface StarMessageContainerContext {
  /** Closes the message (and emits `closed`). */
  readonly $implicit: () => void;
  /** The same function, by name: `let-close="close"`. */
  readonly close: () => void;
}

/**
 * Replaces the whole content of `star-message` (icon, text and close button). `let-close` closes
 * the message. PrimeNG `#container`. The host keeps its role (`role`).
 */
@Directive({
  selector: 'ng-template[starMessageContainer]',
  providers: [{ provide: StarSlot, useExisting: StarMessageContainer }],
})
export class StarMessageContainer extends StarSlot<StarMessageContainerContext> {
  readonly name = 'messageContainer';

  static ngTemplateContextGuard(
    _dir: StarMessageContainer,
    _ctx: unknown,
  ): _ctx is StarMessageContainerContext {
    return true;
  }
}

/**
 * Inline message (PrimeNG `p-message`): severity, icon, optional close and auto-hide `life`.
 * `<star-message severity="warn" closable>Draft not saved.</star-message>`
 *
 * The host is a live region by default (`role="status"`, `alert` for `error`), for a message
 * that appears after an action. A notice that is part of the page from the start (a hint on a
 * sign-in panel) is not news: `role="note"` or `role="none"` keeps a screen reader from reading it
 * out of turn.
 *
 * Slots (content children): `starMessageContainer` (the whole content), `starIcon` with `icon`
 * (the severity icon) and `close` (the icon of the close button). PrimeNG `#container`, `#icon`,
 * `#closeicon`.
 *
 * PrimeNG names that star-ng covers in another way: `onClose` = `closed`, `closeIcon` = the
 * `close` icon slot, the default content = the text. Not applicable: `motionOptions` (theme
 * motion).
 */
@Component({
  selector: 'star-message',
  hostDirectives: [{ directive: StarStyled, inputs: ['pt', 'unstyled'] }],
  viewProviders: [{ provide: ɵSTAR_PART_HOST, useExisting: StarStyled }],
  imports: [NgTemplateOutlet],
  providers: [{ provide: STAR_SLOT_HOST, useExisting: forwardRef(() => StarMessage) }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class]':
      "'star-message star-message--' + severity() + ' star-message--' + variant() + (size() === 'md' ? '' : ' star-message--' + size())",
    '[attr.role]': 'hostRole()',
    '[hidden]': '!visible()',
  },
  template: `
    @if (container(); as custom) {
      <ng-container *ngTemplateOutlet="custom; context: closeContext" />
    } @else {
      @if (icons().get('icon'); as custom) {
        <span data-star-part="icon" class="star-message__icon" aria-hidden="true">
          <ng-container *ngTemplateOutlet="custom; context: iconContext" />
        </span>
      } @else {
        <i
          data-star-part="icon"
          class="star-message__icon"
          [class]="iconClass()"
          aria-hidden="true"
        ></i>
      }
      <div data-star-part="text" class="star-message__text"><ng-content /></div>
      @if (closable()) {
        <button
          data-star-part="closeButton"
          type="button"
          class="star-message__close"
          [attr.aria-label]="text.close"
          (click)="close()"
        >
          @if (icons().get('close'); as custom) {
            <span data-star-part="closeIcon" aria-hidden="true">
              <ng-container *ngTemplateOutlet="custom; context: iconContext" />
            </span>
          } @else {
            <i data-star-part="closeIcon" class="ph-bold ph-x" aria-hidden="true"></i>
          }
        </button>
      }
    }
  `,
})
export class StarMessage {
  protected readonly text = inject(STAR_UI_TEXT);

  readonly severity = input<StarMessageSeverity>('info');
  readonly variant = input<'soft' | 'outlined'>('soft');
  /** `'sm'`, `'md'` (default) or `'lg'`: text size and padding. PrimeNG `size`. */
  readonly size = input<'sm' | 'md' | 'lg'>('md');
  readonly icon = input<string | null>(null);
  readonly closable = input(false, { transform: booleanAttribute });
  /** Milliseconds before the message hides itself (0 = stays). */
  readonly life = input(0);
  /**
   * Role of the host. `'status'` and `'alert'` are live regions: a screen reader reads a message
   * that appears or changes. `'note'` is a static note and `'none'` renders no role attribute
   * (not `role="none"`): use one of them for a notice that is on the page from the start. Default
   * `null`: `'alert'` for the `error` severity, else `'status'`. PrimeNG: none.
   */
  readonly role = input<StarMessageRole | null>(null);
  readonly closed = output<void>();

  protected readonly visible = signal(true);
  private readonly slots = contentChildren(StarSlot, { descendants: true });
  protected readonly container = starSlot<StarMessageContainerContext>(
    this.slots,
    this,
    'messageContainer',
  );
  protected readonly icons = starSlotMap<StarIconContext>(this.slots, this, 'icon');
  protected readonly iconContext: StarIconContext = {};
  protected readonly closeContext: StarMessageContainerContext = {
    $implicit: () => this.close(),
    close: () => this.close(),
  };
  protected readonly iconClass = computed(() => this.icon() ?? ICONS[this.severity()]);
  protected readonly hostRole = computed(() => {
    const role = this.role() ?? (this.severity() === 'error' ? 'alert' : 'status');
    return role === 'none' ? null : role;
  });

  constructor() {
    // The timer starts when the first change detection has set the inputs (the first run of a
    // component effect). The effect reads `life` and `visible`: a new `life` starts the timer
    // again, and a close (by the user or by `close()`) runs the cleanup, which clears the timer.
    // The cleanup also runs when the message is destroyed.
    effect((onCleanup) => {
      const life = this.life();
      if (life <= 0 || !this.visible()) return;
      const timer = setTimeout(() => this.close(), life);
      onCleanup(() => clearTimeout(timer));
    });
  }

  /** Hides the message and emits `closed`. A message that is closed already does nothing. */
  close(): void {
    if (!this.visible()) return;
    this.visible.set(false);
    this.closed.emit();
  }
}
