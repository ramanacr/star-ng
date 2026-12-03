import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  model,
  output,
} from '@angular/core';
import { STAR_UI_TEXT, StarStyled, ɵSTAR_PART_HOST } from '@star-ng/ui/core';

export type StarBannerSeverity = 'info' | 'success' | 'warn' | 'danger';

/**
 * Role of `star-banner`: `'status'` (a polite live region), `'alert'` (an assertive live region),
 * `'note'` (a static note, not live) or `'none'` (no role attribute at all, not live). `null` is
 * the default: `'alert'` for the `danger` severity, else `'status'`.
 */
export type StarBannerRole = 'status' | 'alert' | 'note' | 'none';

const ICONS: Record<StarBannerSeverity, string> = {
  info: 'ph-fill ph-info',
  success: 'ph-fill ph-check-circle',
  warn: 'ph-fill ph-warning',
  danger: 'ph-fill ph-warning-circle',
};

/**
 * Banner (Ignite `igx-banner`, the Material banner pattern): a persistent notice for the whole
 * page, under the app bar. It stays until the user dismisses it or the application closes it.
 * It is not a toast: use `star-toast` for short messages that go away on their own.
 *
 * ```html
 * <star-banner severity="warn" dismissible [(open)]="showNotice">
 *   The export service is slow today.
 *   <star-button starBannerActions variant="ghost" size="sm">Details</star-button>
 * </star-banner>
 * ```
 *
 * The banner is a `status` live region (`alert` for `danger`) unless `role` says otherwise: a
 * notice that is on the page from the start takes `role="note"` or `role="none"`. The dismiss
 * button is the last control of the banner.
 */
@Component({
  selector: 'star-banner',
  hostDirectives: [{ directive: StarStyled, inputs: ['pt', 'unstyled'] }],
  viewProviders: [{ provide: ɵSTAR_PART_HOST, useExisting: StarStyled }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class]': "'star-banner star-banner--' + severity()",
    '[attr.role]': 'hostRole()',
    '[hidden]': '!open()',
  },
  template: `
    @if (open()) {
      <div
        data-star-part="innerPanel"
        class="star-banner__inner"
        animate.leave="star-banner__inner--leaving"
      >
        @if (iconClass(); as iconClass) {
          <i
            data-star-part="icon"
            class="star-banner__icon"
            [class]="iconClass"
            aria-hidden="true"
          ></i>
        }
        <div data-star-part="text" class="star-banner__text"><ng-content /></div>
        <div data-star-part="actionList" class="star-banner__actions">
          <ng-content select="[starBannerActions]" />
          @if (dismissible()) {
            <button
              data-star-part="dismissButton"
              type="button"
              class="star-btn star-btn--ghost star-btn--icon star-banner__dismiss"
              [attr.aria-label]="text.dismiss"
              (click)="dismiss()"
            >
              <i data-star-part="dismissIcon" class="ph-bold ph-x" aria-hidden="true"></i>
            </button>
          }
        </div>
      </div>
    }
  `,
})
export class StarBanner {
  protected readonly text = inject(STAR_UI_TEXT);

  /** Color and default icon. */
  readonly severity = input<StarBannerSeverity>('info');
  /**
   * Phosphor icon class, for example `ph-fill ph-cloud-warning`. Default: the icon of the
   * severity. `''` or `null` shows no icon.
   */
  readonly icon = input<string | null | undefined>(undefined);
  /** Shows a dismiss button. */
  readonly dismissible = input(false, { transform: booleanAttribute });
  /** Whether the banner is shown. The dismiss button sets it to `false`. */
  readonly open = model(true);
  /**
   * Role of the host. `'status'` and `'alert'` are live regions: a screen reader reads a banner
   * that appears or changes. `'note'` is a static note and `'none'` renders no role attribute
   * (not `role="none"`): use one of them for a notice that is on the page from the start. Default
   * `null`: `'alert'` for the `danger` severity, else `'status'`.
   */
  readonly role = input<StarBannerRole | null>(null);

  /** Emits when the user dismisses the banner with its button. */
  readonly dismissed = output<void>();

  protected readonly iconClass = computed(() => {
    const icon = this.icon();
    return icon === undefined ? ICONS[this.severity()] : icon || null;
  });

  protected readonly hostRole = computed(() => {
    const role = this.role() ?? (this.severity() === 'danger' ? 'alert' : 'status');
    return role === 'none' ? null : role;
  });

  /** Hides the banner and emits `dismissed`. */
  dismiss(): void {
    this.open.set(false);
    this.dismissed.emit();
  }
}
