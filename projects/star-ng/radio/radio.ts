import { _IdGenerator } from '@angular/cdk/a11y';
import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  HostAttributeToken,
  inject,
  input,
  model,
  output,
  Service,
  Signal,
  signal,
  viewChild,
} from '@angular/core';
import type { FormValueControl } from '@angular/forms/signals';
import { starInlineKey, StarStyled, ɵSTAR_PART_HOST } from '@star-ng/ui/core';
import {
  injectStarFieldLink,
  starFieldDescribedBy,
  starFieldLabelledBy,
  starJoinIds,
} from '@star-ng/ui/field';

/**
 * @internal The `star-radio-group` elements of the application, so that a `star-radio` outside a
 * group finds its group by id (`group="id"`). One per root injector (one per application and
 * document): no global state. A group adds itself when it is created and leaves when it is
 * destroyed; the lookup is a signal, so a radio created before its group links when the group
 * comes, and unlinks when it goes.
 */
@Service()
export class ɵStarRadioGroupRegistry {
  private readonly groups = signal<readonly StarRadioGroup<unknown>[]>([]);

  /** The groups that are alive, in the order they were created. */
  readonly all = this.groups.asReadonly();

  add(group: StarRadioGroup<unknown>): void {
    this.groups.update((list) => (list.includes(group) ? list : [...list, group]));
  }

  remove(group: StarRadioGroup<unknown>): void {
    this.groups.update((list) => list.filter((item) => item !== group));
  }

  /** The group with this `id` (the first one created when several share it), else `null`. */
  byId(id: string): StarRadioGroup<unknown> | null {
    return this.groups().find((group) => group.id() === id) ?? null;
  }
}

/** `Node.DOCUMENT_POSITION_PRECEDING` and `_FOLLOWING`: `Node` is not a global on the server. */
const PRECEDING = 2;
const FOLLOWING = 4;

/** Sorts in document order (`compareDocumentPosition`), not in the order the items came. */
function inDocumentOrder<T>(items: readonly T[], element: (item: T) => Element): T[] {
  return [...items].sort((a, b) => {
    const position = element(a).compareDocumentPosition(element(b));
    if (position & FOLLOWING) return -1;
    if (position & PRECEDING) return 1;
    return 0;
  });
}

/**
 * Radio group (PrimeNG `p-radiobutton` used as a group). The group owns the value; each
 * `star-radio` is a native radio input, so arrow keys move and select natively.
 *
 * ```html
 * <star-radio-group [formField]="form.priority" ariaLabel="Priority">
 *   <star-radio value="low">Low</star-radio>
 *   <star-radio value="high">High</star-radio>
 * </star-radio-group>
 * ```
 *
 * Linked radios: a radio that is not inside the group (one radio per table row, in a "Primary"
 * column) joins it with `group`, the id of the group or the group itself. The group then has no
 * `radiogroup` role (it would wrap no radio); it keeps the value, the form binding, `focus()`,
 * the label of a `star-field` and the disabled, required and invalid state, and moves the arrow
 * keys and the tab stop between its radios in document order.
 *
 * ```html
 * <star-radio-group id="primary-doc" [(value)]="primary" />
 * <!-- in each row -->
 * <star-radio group="primary-doc" [value]="row.id" [ariaLabelledBy]="row.nameId" />
 * ```
 */
@Component({
  selector: 'star-radio-group',
  hostDirectives: [{ directive: StarStyled, inputs: ['pt', 'unstyled'] }],
  viewProviders: [{ provide: ɵSTAR_PART_HOST, useExisting: StarStyled }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'star-radio-group',
    '[attr.id]': 'id()',
    '[attr.role]': "linked() ? null : 'radiogroup'",
    '[class.star-radio-group--horizontal]': "orientation() === 'horizontal'",
    '[class.star-radio-group--linked]': 'linked()',
    '[attr.aria-label]': 'linked() ? null : ariaLabel()',
    '[attr.aria-labelledby]': 'linked() ? null : labelledBy()',
    '[attr.aria-describedby]': 'linked() ? null : fieldDescribedBy()',
    '[attr.aria-busy]': 'linked() ? null : fieldBusy()',
    '[attr.aria-required]': '(!linked() && required()) || null',
    '[attr.aria-invalid]': '(!linked() && showInvalid()) || null',
    '[attr.aria-disabled]': '(!linked() && disabled()) || null',
  },
  template: `<ng-content />`,
})
export class StarRadioGroup<T = unknown> implements FormValueControl<T | null> {
  readonly value = model<T | null>(null);
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly readonly = input(false, { transform: booleanAttribute });
  readonly required = input(false, { transform: booleanAttribute });
  readonly invalid = input(false, { transform: booleanAttribute });
  readonly touched = input(false, { transform: booleanAttribute });
  readonly name = input('');
  readonly orientation = input<'vertical' | 'horizontal'>('vertical');
  /**
   * Size of the radios of the group: `'md'` (20px) or `'sm'` (16px, for dense tables and compact
   * form rows). A `star-radio` with its own `size` keeps it. The tokens `--star-radio-box-<size>`
   * and `--star-radio-checked-border-<size>` change each size.
   */
  readonly size = input<'sm' | 'md'>('md');
  readonly ariaLabel = input<string | null>(null);
  readonly ariaLabelledBy = input<string | null>(null);
  /**
   * Id of the group element. A `star-radio` outside the group joins it with `group` set to this
   * id. Without it a group has no id, as before.
   */
  readonly id = input<string | null>(null);

  readonly touch = output<void>();

  private readonly members = signal<readonly StarRadio<T>[]>([]);
  /**
   * `true` while a radio of the group is linked to it with `group` (it is not inside the group
   * element). The group element then has no `radiogroup` role and no ARIA state: each radio carries
   * the name, `required`, `aria-invalid`, `aria-describedby` and the disabled state, and the column
   * header of a table gives the context.
   */
  readonly linked: Signal<boolean> = computed(() =>
    this.members().some((radio) => radio.isLinked()),
  );
  /**
   * @internal The radio that takes the focus with Tab in linked mode: the selected radio, else the
   * first enabled one in document order. `null` without linked radios: the browser keeps its own
   * tab stop for a native radio group.
   */
  readonly tabStop: Signal<StarRadio<T> | null> = computed(() => {
    if (!this.linked()) return null;
    const enabled = this.ordered().filter((radio) => !radio.isDisabled());
    return enabled.find((radio) => this.isSelected(radio.value())) ?? enabled[0] ?? null;
  });

  private readonly fallbackName = inject(_IdGenerator).getId('star-radio-group-');
  readonly groupName = computed(() => this.name() || this.fallbackName);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  /** The parent `star-field` when it labels the group (a radio group is not labelable). */
  private readonly field = injectStarFieldLink(null, () => this.focus());
  /** `aria-busy` of the control while an async validator of the parent `star-field` runs. */
  protected readonly fieldBusy = computed(() => this.field?.pending() || null);
  /**
   * @internal Invalid after touch, or while the parent `star-field` shows an error. Each
   * `star-radio` also sets `aria-invalid` on its input: Windows Narrator does not read the state
   * of the group when a radio gets the focus.
   */
  readonly showInvalid = computed(
    () => (this.invalid() && this.touched()) || !!this.field?.errorText(),
  );
  /** The `aria-labelledby` attribute that the template wrote on the host: it wins. */
  private readonly hostLabelledBy = inject(new HostAttributeToken('aria-labelledby'), {
    optional: true,
  });
  protected readonly labelledBy = computed(() =>
    starFieldLabelledBy(this.field, this.ariaLabel(), this.ariaLabelledBy() ?? this.hostLabelledBy),
  );
  /**
   * @internal The hint or error of the parent `star-field`. Each `star-radio` also points its input
   * at it: Windows Narrator does not read the description of the group when a radio gets the focus.
   */
  /**
   * Ids of more elements that describe the control (`aria-describedby`), before the hint or the
   * error of a `star-field` (see `starFieldDescribedBy`).
   */
  readonly ariaDescribedBy = input<string | null>(null);
  /** The `aria-describedby` attribute that the template wrote on the host, kept first. */
  private readonly hostDescribedBy = inject(new HostAttributeToken('aria-describedby'), {
    optional: true,
  });
  readonly fieldDescribedBy = computed(() =>
    starFieldDescribedBy(this.field, starJoinIds(this.hostDescribedBy, this.ariaDescribedBy())),
  );
  /**
   * @internal `aria-describedby` of each radio input. Linked radios are outside the group element,
   * which then has no name: the ids that would name the group (`ariaLabelledBy`, the label of a
   * `star-field`) describe each radio instead, before the description of the group.
   */
  readonly radioDescribedBy = computed(() =>
    this.linked()
      ? starJoinIds(this.labelledBy(), this.fieldDescribedBy())
      : this.fieldDescribedBy(),
  );

  isSelected(value: T): boolean {
    return Object.is(this.value(), value);
  }

  select(value: T): void {
    if (this.disabled() || this.readonly()) return;
    this.value.set(value);
  }

  constructor() {
    const registry = inject(ɵStarRadioGroupRegistry);
    registry.add(this as StarRadioGroup<unknown>);
    inject(DestroyRef).onDestroy(() => registry.remove(this as StarRadioGroup<unknown>));
  }

  /**
   * Focuses the selected radio, else the first enabled one. With linked radios (`group` on the
   * radio) the radios are searched in document order wherever they are.
   */
  focus(options?: FocusOptions): void {
    const inputs = this.linked()
      ? this.ordered().map((radio) => radio.inputElement())
      : [...this.host.nativeElement.querySelectorAll<HTMLInputElement>('input[type=radio]')];
    (
      inputs.find((radio) => radio.checked && !radio.disabled) ??
      inputs.find((radio) => !radio.disabled)
    )?.focus(options);
  }

  /** @internal Called by a `star-radio` when it joins the group. */
  addMember(radio: StarRadio<T>): void {
    this.members.update((list) => (list.includes(radio) ? list : [...list, radio]));
  }

  /** @internal Called by a `star-radio` when it leaves the group or is destroyed. */
  removeMember(radio: StarRadio<T>): void {
    this.members.update((list) => list.filter((item) => item !== radio));
  }

  /** @internal The radios of the group in document order, wherever they are in the page. */
  ordered(): StarRadio<T>[] {
    return inDocumentOrder(this.members(), (radio) => radio.hostElement);
  }

  /**
   * @internal Arrow keys of a linked radio: the previous or the next enabled radio in document
   * order, around the ends. Left and right follow the direction of the text, as for a native
   * radio group. Read-only: the focus moves, the value stays.
   */
  moveFrom(radio: StarRadio<T>, event: KeyboardEvent): void {
    const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[
      starInlineKey(event, radio.hostElement)
    ];
    if (!step || event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    // `:disabled` also covers a radio in a disabled `fieldset`.
    const enabled = this.ordered().filter(
      (item) => item === radio || (!item.isDisabled() && !item.inputElement().matches(':disabled')),
    );
    const index = enabled.indexOf(radio);
    if (index < 0 || enabled.length < 2) return;
    const next = enabled[(index + step + enabled.length) % enabled.length];
    next.inputElement().focus();
    this.select(next.value());
  }
}

@Component({
  selector: 'star-radio',
  hostDirectives: [{ directive: StarStyled, inputs: ['pt', 'unstyled'] }],
  viewProviders: [{ provide: ɵSTAR_PART_HOST, useExisting: StarStyled }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'star-radio',
    '[class.star-radio--disabled]': 'isDisabled()',
    '[class.star-radio--sm]': "resolvedSize() === 'sm'",
    '[class.star-radio--linked]': 'isLinked()',
  },
  template: `
    <label data-star-part="label" class="star-radio__label">
      <input
        data-star-part="input"
        #radio
        type="radio"
        class="star-radio__input"
        [id]="inputId()"
        [name]="owner()?.groupName() ?? ''"
        [checked]="checked()"
        [disabled]="isDisabled()"
        [required]="owner()?.required() ?? false"
        [attr.tabindex]="tabIndex()"
        [attr.aria-label]="ariaLabel()"
        [attr.aria-labelledby]="ariaLabelledBy()"
        [attr.aria-describedby]="owner()?.radioDescribedBy() || null"
        [attr.aria-invalid]="owner()?.showInvalid() || null"
        (change)="onChange(radio)"
        (keydown)="onKeydown($event)"
        (blur)="owner()?.touch.emit()"
      />
      <span data-star-part="indicatorButton" class="star-radio__dot" aria-hidden="true"></span>
      <span data-star-part="text" class="star-radio__text"><ng-content /></span>
    </label>
  `,
})
export class StarRadio<T = unknown> {
  /** The `star-radio-group` that contains the radio, if any. */
  private readonly parent = inject<StarRadioGroup<T>>(StarRadioGroup, { optional: true });
  private readonly registry = inject(ɵStarRadioGroupRegistry);
  /** @internal */
  readonly hostElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly radio = viewChild.required<ElementRef<HTMLInputElement>>('radio');

  readonly value = input.required<T>();
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Size of this radio: `'md'` or `'sm'`. `null` (the default) takes the `size` of the group. */
  readonly size = input<'sm' | 'md' | null>(null);
  readonly inputId = input(inject(_IdGenerator).getId('star-radio-'));
  /**
   * The group of a radio that is not inside it, as the `form` attribute of a native input: the id
   * of a `star-radio-group` (`group="primary-doc"`) or the group itself (`[group]="primaryGroup"`).
   * Use it for one radio per table row. The id is looked up in the application, also when the
   * group comes after the radio. `null` (default): the `star-radio-group` that contains the radio.
   */
  readonly group = input<StarRadioGroup<T> | string | null>(null);
  /** Name of the radio when it has no visible text, for example in a table cell. */
  readonly ariaLabel = input<string | null>(null);
  /**
   * Id of the element that names the radio (`aria-labelledby`), for example the row header cell
   * of a table. PrimeNG `ariaLabelledBy`.
   */
  readonly ariaLabelledBy = input<string | null>(null);

  /** @internal The group of the radio: the one named by `group`, else the parent group. */
  readonly owner: Signal<StarRadioGroup<T> | null> = computed(() => {
    const link = this.group();
    if (link === null || link === '') return this.parent;
    if (typeof link !== 'string') return link;
    return this.registry.byId(link) as StarRadioGroup<T> | null;
  });
  /** @internal `true` when the radio joins its group with `group` instead of being inside it. */
  readonly isLinked: Signal<boolean> = computed(() => {
    const link = this.group();
    return link !== null && link !== '';
  });

  protected readonly resolvedSize = computed(() => this.size() ?? this.owner()?.size() ?? 'md');
  protected readonly checked = computed(() => !!this.owner()?.isSelected(this.value()));
  /** @internal */
  readonly isDisabled: Signal<boolean> = computed(
    () => this.disabled() || !!this.owner()?.disabled(),
  );
  /** Linked radios are one tab stop: the selected radio, else the first enabled one. */
  protected readonly tabIndex = computed(() => {
    const owner = this.owner();
    if (!owner || !this.isLinked()) return null;
    return owner.tabStop() === this ? 0 : -1;
  });

  constructor() {
    effect((onCleanup) => {
      const owner = this.owner();
      if (!owner) return;
      owner.addMember(this);
      onCleanup(() => owner.removeMember(this));
    });
  }

  /** @internal The native radio input. */
  inputElement(): HTMLInputElement {
    return this.radio().nativeElement;
  }

  protected onChange(radio: HTMLInputElement): void {
    const owner = this.owner();
    if (!owner || owner.readonly()) {
      radio.checked = this.checked();
      return;
    }
    if (radio.checked) owner.select(this.value());
  }

  /** Linked radios: the group moves the arrow keys, as the browser does inside one element. */
  protected onKeydown(event: KeyboardEvent): void {
    const owner = this.owner();
    if (owner && this.isLinked()) owner.moveFrom(this, event);
  }
}
