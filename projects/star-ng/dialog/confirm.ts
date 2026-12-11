import { _IdGenerator } from '@angular/cdk/a11y';
import { NgTemplateOutlet } from '@angular/common';
import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChildren,
  Directive,
  ElementRef,
  forwardRef,
  inject,
  input,
  linkedSignal,
  Service,
  signal,
  viewChild,
  WritableSignal,
} from '@angular/core';
import { StarButton, StarButtonVariant } from '@star-ng/ui/button';
import {
  injectStarConfig,
  STAR_SLOT_HOST,
  STAR_UI_TEXT,
  StarSlot,
  starSlot,
  starSlotMap,
  StarStyled,
  ɵSTAR_PART_HOST,
} from '@star-ng/ui/core';
import { StarPopover } from '@star-ng/ui/popover';
import { StarDialog } from './dialog';
import {
  STAR_DIALOG_DEFAULTS,
  StarConfirmButtonOrder,
  StarDialogTransition,
} from './dialog-defaults';

export interface StarConfirmOptions {
  /**
   * Title and accessible name of the dialog. The popup (with `target`) does not show it: there
   * the message is the accessible name.
   */
  readonly header?: string;
  readonly message: string;
  /** Phosphor icon class, for example `ph-bold ph-warning`. */
  readonly icon?: string;
  readonly acceptLabel?: string;
  readonly rejectLabel?: string;
  /** Default `primary`, or `danger` when `severity` is `danger`. */
  readonly acceptVariant?: StarButtonVariant;
  /** `danger` marks a destructive question: the accept button gets the danger variant. */
  readonly severity?: 'default' | 'danger';
  /** Hide the reject button (acknowledge-only dialog). */
  readonly rejectVisible?: boolean;
  /** `reject` (default) puts first focus on the safe choice. */
  readonly defaultFocus?: 'accept' | 'reject';
  /**
   * Order of the buttons: `reject-first` (default) or `accept-first`. The DOM order changes, so
   * the Tab order follows the visual order. Default: `confirmButtonOrder` of
   * `provideStarDialogDefaults`, else `reject-first`. `defaultFocus` does not change.
   */
  readonly buttonOrder?: StarConfirmButtonOrder;
  /**
   * Anchor element: shows a small popup next to it (PrimeNG `p-confirmpopup`) instead of a
   * modal dialog. Use for low-risk confirmations on a row or button.
   */
  readonly target?: HTMLElement | ElementRef<HTMLElement>;
  /**
   * Entry and exit motion of the dialog: `scale`, `fade`, `zoom`, `slide` or `none`. Default:
   * `transition` of `provideStarDialogDefaults`, else `scale`. The popup (with `target`) keeps
   * the motion of `star-popover`.
   */
  readonly transition?: StarDialogTransition;
}

/**
 * Options of `StarConfirmService.alert()`: the options of `ask()` without those of the reject
 * button. The one button says `alertAccept` of the UI text (`OK`) unless `acceptLabel` is set.
 */
export type StarAlertOptions = Omit<
  StarConfirmOptions,
  'rejectVisible' | 'rejectLabel' | 'defaultFocus' | 'buttonOrder'
>;

/** Input types of `prompt()`. */
export type StarPromptInputType =
  'text' | 'email' | 'number' | 'password' | 'search' | 'tel' | 'url';

/**
 * Options of `StarConfirmService.prompt()`: the options of `ask()` without `rejectVisible` and
 * `defaultFocus` (a prompt can always be cancelled, and the field gets the first focus), and the
 * options of the text field.
 */
export interface StarPromptOptions extends Omit<
  StarConfirmOptions,
  'rejectVisible' | 'defaultFocus'
> {
  /**
   * Visible label of the field. Without it, the message is the accessible name of the field
   * (`aria-labelledby`).
   */
  readonly label?: string;
  /** Start value of the field. It is selected when the field gets the focus. Default `''`. */
  readonly value?: string;
  readonly placeholder?: string;
  /** Type of the `input` element. Default `text`. The answer is always a string. */
  readonly type?: StarPromptInputType;
  /** Accept with an empty (or blank) value shows the error `valueRequired` of the UI text. */
  readonly required?: boolean;
  readonly maxLength?: number;
  /** `autocomplete` attribute of the field. Default `off`. */
  readonly autocomplete?: string;
  /**
   * Runs on accept, after `required`. Return an error text to keep the question open and show the
   * text under the field, or `null` to accept the value.
   */
  readonly validate?: (value: string) => string | null;
}

/** State of the text field of a `prompt()` request. */
interface PromptField {
  readonly value: WritableSignal<string>;
  readonly error: WritableSignal<string | null>;
  /** The start value was selected on the first focus. */
  selected: boolean;
}

const FOCUSABLE =
  'button:not([disabled]), [href], input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])';

interface PendingConfirm
  extends StarConfirmOptions, Partial<Omit<StarPromptOptions, keyof StarConfirmOptions>> {
  /** `target` as an element, or `null` for a dialog. */
  readonly anchor: HTMLElement | null;
  /** The text field of a `prompt()` request. */
  readonly field?: PromptField;
  /** An `alert()` request: one button, labelled `alertAccept`. */
  readonly alert?: boolean;
  readonly resolve: (accepted: boolean) => void;
}

/** Context of the confirm message slot: `let-options` gives the options of `ask()`. */
export interface StarConfirmMessageContext {
  readonly $implicit: StarConfirmOptions;
}

/**
 * Replaces the message text of the confirm dialog and popup (PrimeNG `#message` template).
 * Write it inside `star-confirm-host`:
 *
 * ```html
 * <star-confirm-host>
 *   <ng-template starConfirmMessage let-options><strong>{{ options.message }}</strong></ng-template>
 * </star-confirm-host>
 * ```
 */
@Directive({
  selector: 'ng-template[starConfirmMessage]',
  providers: [{ provide: StarSlot, useExisting: StarConfirmMessageTemplate }],
})
export class StarConfirmMessageTemplate extends StarSlot<StarConfirmMessageContext> {
  readonly name = 'confirmMessage';

  static ngTemplateContextGuard(
    _dir: StarConfirmMessageTemplate,
    _ctx: unknown,
  ): _ctx is StarConfirmMessageContext {
    return true;
  }
}

/** Context of the `starConfirmTemplate` slots. */
export interface StarConfirmTemplateContext {
  /** The options of `ask()`. */
  readonly $implicit: StarConfirmOptions;
  /** Answers the question with yes (for the `footer` slot). */
  readonly accept: () => void;
  /** Answers the question with no (for the `footer` slot). */
  readonly reject: () => void;
}

/**
 * Slot names of `starConfirmTemplate`: `header` (the title of the dialog; PrimeNG `#header`),
 * `icon` (the icon next to the message; `#icon`), `acceptIcon` and `rejectIcon` (an icon in the
 * buttons; `#accepticon`, `#rejecticon`), `footer` (replaces the buttons; `#footer`). The popup
 * has no title, so `header` is for the dialog only.
 */
export type StarConfirmSlotName = 'header' | 'icon' | 'acceptIcon' | 'rejectIcon' | 'footer';

/**
 * Template slot of `star-confirm-host`:
 * `<ng-template starConfirmTemplate="footer" let-options let-accept="accept">…</ng-template>`.
 * The icons are decorative (`aria-hidden`). Buttons in `footer` must call `accept` or `reject`;
 * put `data-autofocus` on the one that gets the first focus.
 */
@Directive({
  selector: 'ng-template[starConfirmTemplate]',
  providers: [{ provide: StarSlot, useExisting: StarConfirmTemplate }],
})
export class StarConfirmTemplate extends StarSlot<StarConfirmTemplateContext> {
  readonly name = 'confirmTemplate';
  readonly starConfirmTemplate = input.required<StarConfirmSlotName>();

  override slotKey(): string {
    return this.starConfirmTemplate();
  }

  static ngTemplateContextGuard(
    _dir: StarConfirmTemplate,
    _ctx: unknown,
  ): _ctx is StarConfirmTemplateContext {
    return true;
  }
}

/**
 * Promise-based confirmation (PrimeNG `ConfirmationService` + `p-confirmdialog` /
 * `p-confirmpopup`). Requests queue; place one `<star-confirm-host />` in the app shell.
 * Pass `target` (an element or an `ElementRef`) to anchor a popup to an element instead of
 * opening a dialog.
 *
 * ```ts
 * if (await this.confirm.ask({ header: 'Delete order', message: 'This cannot be undone.',
 *   severity: 'danger', icon: 'ph-bold ph-trash' })) { ... }
 * ```
 */
@Service()
export class StarConfirmService {
  private readonly queue = signal<readonly PendingConfirm[]>([]);
  readonly current = computed(() => this.queue()[0] ?? null);

  ask(options: StarConfirmOptions): Promise<boolean> {
    return this.enqueue(options);
  }

  /**
   * Queues a message with one button (AlertifyJS `alert`, `window.alert`): the confirm dialog, or
   * the popup with `target`. The promise resolves when the user closes it, with the button,
   * Escape, the close button or a click outside. Pass a message, with an optional header, or the
   * options of `ask()` without the reject button.
   *
   * ```ts
   * await this.confirm.alert('The export is ready.', 'Export');
   * ```
   */
  alert(message: string, header?: string): Promise<void>;
  alert(options: StarAlertOptions): Promise<void>;
  alert(options: string | StarAlertOptions, header?: string): Promise<void> {
    const resolved: StarAlertOptions =
      typeof options === 'string' ? { message: options, header } : options;
    return this.enqueue({ ...resolved, rejectVisible: false }, undefined, true).then(
      () => undefined,
    );
  }

  /**
   * Queues a question with a text field (AlertifyJS `prompt`, `window.prompt`). Returns a promise
   * of the value on accept, or `null` on reject, Escape, the close button or a click outside.
   * Enter in the field accepts. `required` and `validate` keep the question open with an error
   * under the field. With `target`, the field shows in the popup next to the element.
   *
   * ```ts
   * const name = await this.confirm.prompt({ header: 'Rename file', message: 'New name',
   *   value: file.name, required: true });
   * if (name !== null) rename(file, name);
   * ```
   */
  prompt(options: StarPromptOptions): Promise<string | null> {
    const field: PromptField = {
      value: signal(options.value ?? ''),
      error: signal<string | null>(null),
      selected: false,
    };
    return this.enqueue(options, field).then((accepted) => (accepted ? field.value() : null));
  }

  private enqueue(
    options: StarConfirmOptions,
    field?: PromptField,
    alert?: boolean,
  ): Promise<boolean> {
    const target = options.target;
    const anchor = target instanceof ElementRef ? target.nativeElement : (target ?? null);
    return new Promise<boolean>((resolve) =>
      this.queue.update((queue) => [...queue, { ...options, anchor, field, alert, resolve }]),
    );
  }

  /**
   * Resolves the visible request. The host calls it. For a `prompt()`, `settle(true)` accepts the
   * current value without `required` and `validate`.
   */
  settle(accepted: boolean): void {
    const current = this.current();
    if (!current) return;
    this.queue.update((queue) => queue.slice(1));
    current.resolve(accepted);
  }
}

/**
 * Shows the questions of `StarConfirmService`: a modal `alertdialog`, or a popup next to
 * `target` (PrimeNG `p-confirmdialog` / `p-confirmpopup`). Place one in the app shell.
 *
 * Slots (content children): `starConfirmMessage` (the message), `starConfirmTemplate` with
 * `header`, `icon`, `acceptIcon`, `rejectIcon` and `footer`.
 *
 * PrimeNG names that star-ng covers in another way: the options of `ask()` (`header`, `message`,
 * `icon`, `acceptLabel`, `rejectLabel`, `rejectVisible`, `defaultFocus`, `target`), `acceptIcon`
 * and `rejectIcon` = the slots, `style` and `styleClass` = `pt`. Not applicable: `appendTo`,
 * `autoZIndex`, `baseZIndex` (top layer), `key` (one host shows the queue), `blockScroll`,
 * `modal`, `focusTrap` (the native modal dialog does it), `rtl` (the direction of the page).
 */
@Component({
  selector: 'star-confirm-host',
  hostDirectives: [{ directive: StarStyled, inputs: ['pt', 'unstyled'] }],
  viewProviders: [{ provide: ɵSTAR_PART_HOST, useExisting: StarStyled }],
  imports: [StarDialog, StarButton, StarPopover, NgTemplateOutlet],
  providers: [{ provide: STAR_SLOT_HOST, useExisting: forwardRef(() => StarConfirmHost) }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let request = dialogRequest();
    @let popup = popupRequest();
    <ng-template #icon let-options>
      @if (parts().get('icon'); as custom) {
        <span data-star-part="icon" class="star-confirm__icon" aria-hidden="true">
          <ng-container *ngTemplateOutlet="custom; context: context(options)" />
        </span>
      } @else if (options.icon) {
        <span data-star-part="icon" class="star-confirm__icon" aria-hidden="true"
          ><i data-star-part="severityIcon" [class]="options.icon"></i
        ></span>
      }
    </ng-template>
    <!-- The accept button: before or after the reject button (buttonOrder). -->
    <ng-template #acceptButton let-options let-size="size" let-focus="focus">
      <star-button
        [size]="size"
        [variant]="acceptVariant(options)"
        [attr.data-autofocus]="focus === 'accept' ? '' : null"
        (pressed)="answer(true)"
      >
        @if (parts().get('acceptIcon'); as custom) {
          <span data-star-part="buttonIcon" class="star-confirm__button-icon" aria-hidden="true">
            <ng-container *ngTemplateOutlet="custom; context: context(options)" />
          </span>
        }
        {{ options.acceptLabel ?? (options.alert ? text.alertAccept : text.accept) }}
      </star-button>
    </ng-template>
    <!-- The buttons of the popup and the dialog (or the footer slot). -->
    <ng-template #actions let-options let-size="size">
      @if (parts().get('footer'); as custom) {
        <ng-container *ngTemplateOutlet="custom; context: context(options)" />
      } @else {
        @let accept = firstFocus(options);
        @let acceptFirst = buttonOrder(options) === 'accept-first';
        @if (acceptFirst) {
          <ng-container
            *ngTemplateOutlet="
              acceptButton;
              context: { $implicit: options, size: size, focus: accept }
            "
          />
        }
        @if (options.rejectVisible !== false) {
          <star-button
            [size]="size"
            variant="ghost"
            [attr.data-autofocus]="accept === 'reject' ? '' : null"
            (pressed)="answer(false)"
          >
            @if (parts().get('rejectIcon'); as custom) {
              <span
                data-star-part="buttonIcon"
                class="star-confirm__button-icon"
                aria-hidden="true"
              >
                <ng-container *ngTemplateOutlet="custom; context: context(options)" />
              </span>
            }
            {{ options.rejectLabel ?? text.reject }}
          </star-button>
        }
        @if (!acceptFirst) {
          <ng-container
            *ngTemplateOutlet="
              acceptButton;
              context: { $implicit: options, size: size, focus: accept }
            "
          />
        }
      }
    </ng-template>
    <!-- The text field of a prompt() request, under the message. -->
    <ng-template #field let-options let-messageId="messageId">
      @if (options.field; as field) {
        @let error = field.error();
        <div data-star-part="promptPanel" class="star-confirm__field">
          @if (options.label) {
            <label data-star-part="promptLabel" class="star-confirm__label" [for]="inputId">{{
              options.label
            }}</label>
          }
          <input
            data-star-part="promptInput"
            class="star-confirm__input"
            [class.star-confirm__input--filled]="filled"
            data-autofocus
            [id]="inputId"
            [type]="options.type ?? 'text'"
            [value]="field.value()"
            [attr.placeholder]="options.placeholder ?? null"
            [attr.maxlength]="options.maxLength ?? null"
            [attr.autocomplete]="options.autocomplete ?? 'off'"
            [attr.aria-required]="options.required ? 'true' : null"
            [attr.aria-labelledby]="options.label ? null : messageId"
            [attr.aria-invalid]="error ? 'true' : null"
            [attr.aria-describedby]="error ? errorId : null"
            (input)="onFieldInput(field, $event)"
            (focus)="onFieldFocus(field, $event)"
            (keydown.enter)="onFieldEnter($event)"
          />
          @if (error) {
            <p data-star-part="errorText" class="star-confirm__error" [id]="errorId" role="alert">
              {{ error }}
            </p>
          }
        </div>
      }
    </ng-template>
    <ng-template #message let-options>
      @if (messageTemplate(); as template) {
        <ng-container *ngTemplateOutlet="template; context: { $implicit: options }" />
      } @else {
        {{ options.message }}
      }
    </ng-template>
    <star-popover
      #popover
      [role]="'alertdialog'"
      [ariaLabelledBy]="popup ? popupMessageId : null"
      (hidden)="onPopupHidden()"
    >
      @if (popup) {
        <!-- Catches Tab from the buttons inside; it is not a control itself. -->
        <!-- eslint-disable-next-line @angular-eslint/template/interactive-supports-focus -->
        <div
          data-star-part="popupPanel"
          class="star-confirm-popup"
          (keydown.tab)="cycleTab($event)"
          (keydown.shift.tab)="cycleTab($event)"
        >
          <div data-star-part="dialogPanel" class="star-confirm star-confirm--popup">
            <ng-container *ngTemplateOutlet="icon; context: { $implicit: popup }" />
            <div data-star-part="messageText" class="star-confirm__message" [id]="popupMessageId">
              <ng-container *ngTemplateOutlet="message; context: { $implicit: popup }" />
            </div>
          </div>
          <ng-container
            *ngTemplateOutlet="field; context: { $implicit: popup, messageId: popupMessageId }"
          />
          <div data-star-part="actionList" class="star-confirm__actions">
            <ng-container *ngTemplateOutlet="actions; context: { $implicit: popup, size: 'sm' }" />
          </div>
        </div>
      }
    </star-popover>
    <star-dialog
      [role]="'alertdialog'"
      size="sm"
      [visible]="!!request"
      [transition]="dialogTransition()"
      [header]="parts().get('header') ? '' : (request?.header ?? '')"
      [ariaLabel]="
        request?.header && !parts().get('header')
          ? null
          : request?.header || request?.message || null
      "
      [ariaDescribedBy]="request?.header ? dialogMessageId : null"
      (visibleChange)="!$event && confirm.settle(false)"
    >
      @if (request) {
        @if (parts().get('header'); as custom) {
          <div data-star-part="headerPanel" starDialogHeader class="star-confirm__header">
            <ng-container *ngTemplateOutlet="custom; context: context(request)" />
          </div>
        }
      }
      @if (request) {
        <div data-star-part="dialogPanel" class="star-confirm">
          <ng-container *ngTemplateOutlet="icon; context: { $implicit: request }" />
          <div data-star-part="messageText" class="star-confirm__message" [id]="dialogMessageId">
            <ng-container *ngTemplateOutlet="message; context: { $implicit: request }" />
          </div>
        </div>
      }
      @if (request?.field) {
        <ng-container
          *ngTemplateOutlet="field; context: { $implicit: request, messageId: dialogMessageId }"
        />
      }
      <!-- One root element per block: the dialog projects the footer by its attribute. -->
      @if (request) {
        <div data-star-part="footer" starDialogFooter class="star-dialog__footer">
          <ng-container *ngTemplateOutlet="actions; context: { $implicit: request, size: 'md' }" />
        </div>
      }
    </star-dialog>
  `,
})
export class StarConfirmHost {
  protected readonly confirm = inject(StarConfirmService);
  protected readonly text = inject(STAR_UI_TEXT);
  private readonly defaults = inject(STAR_DIALOG_DEFAULTS);
  private readonly popover = viewChild.required(StarPopover);
  /** The field follows `inputVariant` of `provideStarNg`. */
  protected readonly filled = injectStarConfig().inputVariant === 'filled';
  private readonly ids = inject(_IdGenerator);
  protected readonly popupMessageId = this.ids.getId('star-confirm-message-');
  protected readonly dialogMessageId = this.ids.getId('star-confirm-message-');
  protected readonly inputId = this.ids.getId('star-prompt-input-');
  protected readonly errorId = this.ids.getId('star-prompt-error-');
  private readonly slots = contentChildren(StarSlot, { descendants: true });
  protected readonly messageTemplate = starSlot<StarConfirmMessageContext>(
    this.slots,
    this,
    'confirmMessage',
  );
  protected readonly parts = starSlotMap<StarConfirmTemplateContext>(
    this.slots,
    this,
    'confirmTemplate',
  );

  /** Context of the `starConfirmTemplate` slots for one request. */
  protected context(options: StarConfirmOptions): StarConfirmTemplateContext {
    return {
      $implicit: options,
      accept: () => this.answer(true),
      reject: () => this.answer(false),
    };
  }

  protected readonly dialogRequest = computed(() => {
    const current = this.confirm.current();
    return current && !current.anchor ? current : null;
  });
  protected readonly popupRequest = computed(() => {
    const current = this.confirm.current();
    return current?.anchor ? current : null;
  });
  private shownPopup: PendingConfirm | null = null;
  /**
   * Motion of the dialog. It keeps the value of the last request after an answer, so the exit
   * runs with the motion of the entry.
   */
  protected readonly dialogTransition = linkedSignal<PendingConfirm | null, StarDialogTransition>({
    source: this.dialogRequest,
    computation: (request, previous) =>
      request
        ? (request.transition ?? this.defaults.transition ?? 'scale')
        : (previous?.value ?? this.defaults.transition ?? 'scale'),
  });

  constructor() {
    afterRenderEffect({
      write: () => {
        const request = this.popupRequest();
        const popover = this.popover();
        if (request?.anchor && request !== this.shownPopup) {
          this.shownPopup = request;
          popover.show(request.anchor);
        } else if (!request && this.shownPopup) {
          this.shownPopup = null;
          popover.hide();
        }
      },
    });
  }

  /**
   * The element with the first focus: the field of a prompt, else the reject button, unless
   * `defaultFocus` is `accept` or the reject button is hidden.
   */
  protected firstFocus(options: PendingConfirm): 'field' | 'accept' | 'reject' {
    if (options.field) return 'field';
    return options.defaultFocus === 'accept' || options.rejectVisible === false
      ? 'accept'
      : 'reject';
  }

  protected onFieldInput(field: PromptField, event: Event): void {
    field.value.set((event.target as HTMLInputElement).value);
    field.error.set(null);
  }

  /** Selects the start value once, so typing replaces it (like `window.prompt`). */
  protected onFieldFocus(field: PromptField, event: Event): void {
    if (field.selected) return;
    field.selected = true;
    (event.target as HTMLInputElement).select();
  }

  /** Enter accepts, except while an input method composes text. */
  protected onFieldEnter(event: Event): void {
    if ((event as KeyboardEvent).isComposing) return;
    event.preventDefault();
    this.answer(true);
  }

  /** The error of the field for an accept: `required`, then `validate`. */
  private fieldError(request: PendingConfirm, field: PromptField): string | null {
    const value = field.value();
    if (request.required && !value.trim()) return this.text.valueRequired;
    return request.validate?.(value) ?? null;
  }

  /** `buttonOrder` of the request, else `confirmButtonOrder` of the dialog defaults. */
  protected buttonOrder(options: StarConfirmOptions): StarConfirmButtonOrder {
    return options.buttonOrder ?? this.defaults.confirmButtonOrder ?? 'reject-first';
  }

  protected acceptVariant(options: StarConfirmOptions): StarButtonVariant {
    return options.acceptVariant ?? (options.severity === 'danger' ? 'danger' : 'primary');
  }

  /**
   * Tab and Shift+Tab cycle inside the popup. A key handler, not the CDK focus trap: its
   * focusable `aria-hidden` sentinels fail the axe rule `aria-hidden-focus`.
   */
  protected cycleTab(event: Event): void {
    const root = event.currentTarget as HTMLElement;
    const items = [...root.querySelectorAll<HTMLElement>(FOCUSABLE)];
    if (!items.length) return;
    const backward = (event as KeyboardEvent).shiftKey;
    const edge = backward ? items[0] : items[items.length - 1];
    const active = root.ownerDocument.activeElement;
    if (active === edge || !root.contains(active)) {
      event.preventDefault();
      (backward ? items[items.length - 1] : items[0]).focus();
    }
  }

  /** A popup button: close the popup first, so the focus returns to the target. */
  protected answer(accepted: boolean): void {
    const current = this.confirm.current();
    if (accepted && current?.field) {
      const error = this.fieldError(current, current.field);
      if (error) {
        current.field.error.set(error);
        this.focusField();
        return;
      }
    }
    if (this.shownPopup && this.shownPopup === this.confirm.current()) {
      this.shownPopup = null;
      this.popover().hide();
    }
    this.confirm.settle(accepted);
  }

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  /** Back to the field after a failed accept (the dialog or the popup in the top layer). */
  private focusField(): void {
    const doc = this.host.nativeElement.ownerDocument;
    doc.getElementById(this.inputId)?.focus();
  }

  /** Outside click or Escape closes the popup: treat as reject. */
  protected onPopupHidden(): void {
    if (this.shownPopup && this.confirm.current() === this.shownPopup) {
      this.shownPopup = null;
      this.confirm.settle(false);
    }
  }
}
