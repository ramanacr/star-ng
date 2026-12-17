import { InjectionToken, Provider } from '@angular/core';
import type { StarDateShortcuts } from './date-shortcuts';

/**
 * App-wide defaults of `star-date-picker`, `star-date-range-picker`, `star-multi-date-picker` and
 * `star-partial-date-picker` (Material `MAT_DATE_LOCALE` and the datepicker options; PrimeNG: none).
 * Only the inputs that apps commonly set once:
 *
 * - `locale`: BCP 47 locale of names and formats (wins over `locale` of `provideStarNg`).
 * - `size`: `sm` or `md`.
 * - `firstDayOfWeek`: 0 = Sunday.
 * - `hourFormat`: `'24'` or `'12'` for the typed time.
 * - `showButtonBar`: the Today and Clear bar.
 * - `showWeek`: ISO 8601 week numbers.
 * - `datePattern`: one fixed pattern of the text, for example `'dd-MMM-yyyy'` (see the input).
 * - `shortcuts`: the keys of the date shortcuts of `star-date-picker` and `star-partial-date-picker`
 *   (`{ p: 'yesterday', t: 'today', n: 'tomorrow' }`), or `false` to turn them off.
 * - `timePanel`: the time panel of `star-time-picker` and of the date pickers with `showTime`,
 *   `'columns'` or `'clock'` (a clock face).
 * - `showButton`: the calendar button at the end of the field (`false` hides it).
 * - `openOnClick`: a click in the text field opens the popup.
 *
 * Precedence: input in the template, then this token, then `provideStarNg`, then the built-in default.
 */
export interface StarDatePickerDefaults {
  readonly locale?: string;
  readonly size?: 'sm' | 'md';
  readonly firstDayOfWeek?: number;
  readonly hourFormat?: '24' | '12';
  readonly showButtonBar?: boolean;
  readonly showWeek?: boolean;
  readonly datePattern?: string | null;
  readonly shortcuts?: StarDateShortcuts | false;
  readonly timePanel?: 'columns' | 'clock';
  readonly showButton?: boolean;
  readonly openOnClick?: boolean;
}

/** Defaults of the date pickers. Set it with `provideStarDatePickerDefaults`. */
export const STAR_DATE_PICKER_DEFAULTS = new InjectionToken<StarDatePickerDefaults>(
  'STAR_DATE_PICKER_DEFAULTS',
  { providedIn: 'root', factory: () => ({}) },
);

/** Sets the defaults of the date pickers: `provideStarDatePickerDefaults({ firstDayOfWeek: 1 })`. */
export function provideStarDatePickerDefaults(defaults: StarDatePickerDefaults): Provider {
  return { provide: STAR_DATE_PICKER_DEFAULTS, useValue: defaults };
}
