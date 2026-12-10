import { InjectionToken, Provider } from '@angular/core';
import type { StarDialogSize } from './dialog-base';

/**
 * Entry and exit motion of a dialog (AlertifyJS `transition`): `scale` (default) fades in from 96%
 * of its size, `fade` only fades, `zoom` fades in from 80%, `slide` fades in from 1.5rem lower,
 * `none` shows and hides at once. Under reduced motion every preset shows at once. A side sheet
 * always slides in from its edge.
 */
export type StarDialogTransition = 'scale' | 'fade' | 'zoom' | 'slide' | 'none';

/**
 * Order of the two buttons of the confirm dialog and popup. `reject-first` (default): reject, then
 * accept. `accept-first`: accept, then reject. The DOM order changes, so the Tab order follows.
 */
export type StarConfirmButtonOrder = 'reject-first' | 'accept-first';

/**
 * App-wide defaults of `star-dialog` and `star-drawer` (both extend `StarDialogBase`). Material
 * `MAT_DIALOG_DEFAULT_OPTIONS`; PrimeNG: none. Only the inputs that apps commonly set once:
 *
 * - `size`: width step of a dialog (no effect on a drawer).
 * - `closable`: shows the close button.
 * - `closeOnEscape`: Escape closes.
 * - `dismissableMask`: a click on the backdrop closes.
 * - `confirmButtonOrder`: order of the buttons of `star-confirm-host` (dialog and popup). The
 *   `buttonOrder` option of `StarConfirmService.ask()` wins over it.
 * - `transition`: entry and exit motion of a dialog, `StarDialogService` and the confirm dialog
 *   included (no effect on a drawer or the confirm popup).
 *
 * Precedence: input in the template, then this token, then the built-in default.
 */
export interface StarDialogDefaults {
  readonly size?: StarDialogSize;
  readonly closable?: boolean;
  readonly closeOnEscape?: boolean;
  readonly dismissableMask?: boolean;
  readonly confirmButtonOrder?: StarConfirmButtonOrder;
  readonly transition?: StarDialogTransition;
}

/** Defaults of dialogs and drawers. Set it with `provideStarDialogDefaults`. */
export const STAR_DIALOG_DEFAULTS = new InjectionToken<StarDialogDefaults>('STAR_DIALOG_DEFAULTS', {
  providedIn: 'root',
  factory: () => ({}),
});

/** Sets the defaults of dialogs and drawers: `provideStarDialogDefaults({ dismissableMask: true })`. */
export function provideStarDialogDefaults(defaults: StarDialogDefaults): Provider {
  return { provide: STAR_DIALOG_DEFAULTS, useValue: defaults };
}
