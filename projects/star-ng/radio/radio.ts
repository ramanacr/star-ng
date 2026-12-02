import { _IdGenerator } from '@angular/cdk/a11y';
import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  HostAttributeToken,
  inject,
  input,
  model,
  output,
} from '@angular/core';
import type { FormValueControl } from '@angular/forms/signals';
import { StarStyled, ɵSTAR_PART_HOST } from '@star-ng/ui/core';
import {
  injectStarFieldLink,
  starFieldDescribedBy,
  starFieldLabelledBy,
  starJoinIds,
} from '@star-ng/ui/field';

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
 */
@Component({
  selector: 'star-radio-group',
  hostDirectives: [{ directive: StarStyled, inputs: ['pt', 'unstyled'] }],
  viewProviders: [{ provide: ɵSTAR_PART_HOST, useExisting: StarStyled }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'star-radio-group',
    role: 'radiogroup',
    '[class.star-radio-group--horizontal]': "orientation() === 'horizontal'",
    '[attr.aria-label]': 'ariaLabel()',
    '[attr.aria-labelledby]': 'labelledBy()',
    '[attr.aria-describedby]': 'fieldDescribedBy()',
    '[attr.aria-busy]': 'fieldBusy()',
    '[attr.aria-required]': 'required() || null',
    '[attr.aria-invalid]': 'showInvalid() || null',
    '[attr.aria-disabled]': 'disabled() || null',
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

  readonly touch = output<void>();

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

  isSelected(value: T): boolean {
    return Object.is(this.value(), value);
  }

  select(value: T): void {
    if (this.disabled() || this.readonly()) return;
    this.value.set(value);
  }

  focus(options?: FocusOptions): void {
    const inputs = [
      ...this.host.nativeElement.querySelectorAll<HTMLInputElement>('input[type=radio]'),
    ];
    (inputs.find((radio) => radio.checked) ?? inputs.find((radio) => !radio.disabled))?.focus(
      options,
    );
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
  },
  template: `
    <label data-star-part="label" class="star-radio__label">
      <input
        data-star-part="input"
        #radio
        type="radio"
        class="star-radio__input"
        [id]="inputId()"
        [name]="group.groupName()"
        [checked]="checked()"
        [disabled]="isDisabled()"
        [required]="group.required()"
        [attr.aria-describedby]="group.fieldDescribedBy()"
        [attr.aria-invalid]="group.showInvalid() || null"
        (change)="onChange(radio)"
        (blur)="group.touch.emit()"
      />
      <span data-star-part="indicatorButton" class="star-radio__dot" aria-hidden="true"></span>
      <span data-star-part="text" class="star-radio__text"><ng-content /></span>
    </label>
  `,
})
export class StarRadio<T = unknown> {
  protected readonly group = inject<StarRadioGroup<T>>(StarRadioGroup);

  readonly value = input.required<T>();
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Size of this radio: `'md'` or `'sm'`. `null` (the default) takes the `size` of the group. */
  readonly size = input<'sm' | 'md' | null>(null);
  readonly inputId = input(inject(_IdGenerator).getId('star-radio-'));

  protected readonly resolvedSize = computed(() => this.size() ?? this.group.size());
  protected readonly checked = computed(() => this.group.isSelected(this.value()));
  protected readonly isDisabled = computed(() => this.disabled() || this.group.disabled());

  protected onChange(radio: HTMLInputElement): void {
    if (this.group.readonly()) {
      radio.checked = this.checked();
      return;
    }
    if (radio.checked) this.group.select(this.value());
  }
}
