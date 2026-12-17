import type { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';
import { validate, type SchemaPath } from '@angular/forms/signals';
import { STAR_UI_TEXT_DEFAULTS } from '@star-ng/ui/core';
import type { StarKeyFilterRule } from './key-filter';
import { starKeyFilterAllows } from './key-filter-rules';

/** Text of a form value: `null` and `undefined` are empty. */
function valueText(value: unknown): string {
  return value === null || value === undefined ? '' : String(value);
}

/**
 * Reactive and template forms validator with the rule of `starKeyFilter`: the error
 * `{ starKeyFilter: true }` while the value has a character that the rule does not allow. An empty
 * value is valid (combine with `Validators.required`). Use it where the directive is not on the
 * field, or to check a value set by code:
 *
 * ```ts
 * readonly code = new FormControl('', [starKeyFilterValidator('hex')]);
 * ```
 */
export function starKeyFilterValidator(rule: StarKeyFilterRule): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null =>
    starKeyFilterAllows(rule, valueText(control.value)) ? null : { starKeyFilter: true };
}

/** Options of `starKeyFilterAllowed`. */
export interface StarKeyFilterAllowedOptions {
  /**
   * Error message, or a function that reads it when the rule runs (for a language that changes
   * at run time): `{ message: () => text.keyFilterInvalid }` with `text = inject(STAR_UI_TEXT)`.
   * Default: the English `keyFilterInvalid` text.
   */
  readonly message?: string | (() => string);
}

/**
 * Signal Forms rule with the rule of `starKeyFilter`: the field is invalid (error kind
 * `'starKeyFilter'`) while its value has a character that the rule does not allow. An empty
 * value is valid (combine with `required`). Use it in the schema of a `form()`:
 *
 * ```ts
 * readonly order = form(signal({ code: '' }), (path) => starKeyFilterAllowed(path.code, 'hex'));
 * ```
 */
export function starKeyFilterAllowed<TValue extends string | number | null | undefined>(
  path: SchemaPath<TValue>,
  rule: StarKeyFilterRule,
  options: StarKeyFilterAllowedOptions = {},
): void {
  validate(path, ({ value }) =>
    starKeyFilterAllows(rule, valueText(value()))
      ? undefined
      : {
          kind: 'starKeyFilter',
          message:
            (typeof options.message === 'function' ? options.message() : options.message) ??
            STAR_UI_TEXT_DEFAULTS.keyFilterInvalid,
        },
  );
}
