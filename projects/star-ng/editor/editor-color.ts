// Ported from Aurora RTE `packages/ui/src/toolbar.ts` (text color and highlight), MIT
// (https://github.com/ramanacr/aurora-rte, see THIRD_PARTY_NOTICES.md).
import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  Injector,
  input,
  output,
} from '@angular/core';
import { STAR_UI_TEXT, StarStyled, StarUiText, ɵSTAR_PART_HOST } from '@star-ng/ui/core';
import { STAR_EDITOR_PALETTE } from './editor-format';

/** Names of the palette colors, in the order of the palette. */
const NAMES: readonly (keyof StarUiText)[] = [
  'colorBlue',
  'colorGreen',
  'colorAmber',
  'colorRed',
  'colorGrey',
];

/** `#rrggbb` for the custom color field, from a stored value (a token gives black). */
function hexOf(value: string): string {
  if (/^#[0-9a-f]{6}$/i.test(value)) return value.toLowerCase();
  const short = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/i.exec(value);
  if (short) return `#${short[1]}${short[1]}${short[2]}${short[2]}${short[3]}${short[3]}`;
  const rgb = /^rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(value);
  if (rgb)
    return `#${rgb
      .slice(1, 4)
      .map((part) => Number(part).toString(16).padStart(2, '0'))
      .join('')}`;
  return '#000000';
}

/** `#rrggbb`, or `rgba(r, g, b, a)` for a transparent color, from a hex or `rgb()` color. */
function literalOf(color: string): string | null {
  const value = color.trim().toLowerCase();
  if (/^#[0-9a-f]{6}$/.test(value)) return value;
  const rgb =
    /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:\s*[,/]\s*([\d.]+)(%?))?\s*\)$/.exec(value);
  if (!rgb) return null;
  const [r, g, b] = rgb.slice(1, 4).map((part) => Math.min(255, Math.round(Number(part))));
  const alpha = rgb[4] === undefined ? 1 : Number(rgb[4]) / (rgb[5] ? 100 : 1);
  if (alpha >= 1) return `#${[r, g, b].map((part) => part.toString(16).padStart(2, '0')).join('')}`;
  return `rgba(${r}, ${g}, ${b}, ${Number(alpha.toFixed(3))})`;
}

/** The color of a 1 pixel canvas painted with `color` (browsers that compute `oklch()` …). */
function paintedColor(color: string, doc: Document): string | null {
  if (!color || color.includes('var(')) return null;
  try {
    const context = doc.createElement('canvas').getContext('2d', { willReadFrequently: true });
    if (!context) return null;
    const sentinel = '#010203';
    context.fillStyle = sentinel;
    context.fillStyle = color;
    if (context.fillStyle === sentinel) return null;
    context.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = context.getImageData(0, 0, 1, 1).data;
    return literalOf(`rgba(${r}, ${g}, ${b}, ${a / 255})`);
  } catch {
    return null;
  }
}

/**
 * The literal color (`#rrggbb`, or `rgba(…)` for a transparent color) that a color with theme
 * tokens, for example `var(--star-accent)`, has at `context` now, or `null` when it cannot be
 * found. A color without `var(` comes back as it is.
 */
export function starEditorLiteralColor(value: string, context: HTMLElement): string | null {
  if (!value.includes('var(')) return value;
  const doc = context.ownerDocument;
  const view = doc.defaultView;
  if (!view) return null;
  const probe = doc.createElement('span');
  probe.style.setProperty('color', value);
  context.appendChild(probe);
  const computed = view.getComputedStyle(probe).color;
  probe.remove();
  const literal = literalOf(computed);
  if (literal) return literal;
  // Without a computed color (no cascade), the value of the token itself.
  const token = /^var\((--[a-z0-9-]+)\)$/i.exec(value.trim())?.[1];
  const raw = token ? view.getComputedStyle(context).getPropertyValue(token).trim() : '';
  return (raw && literalOf(raw)) || paintedColor(computed, doc);
}

/**
 * Writes the theme tokens in the `style` attributes under `root` as literal colors (see
 * `starEditorLiteralColor`). A token that cannot be found leaves an empty value, which the
 * sanitizer drops.
 */
export function starEditorLiteralColors(root: HTMLElement, context: HTMLElement): void {
  for (const element of root.querySelectorAll('[style*="var("]')) {
    const style = element.getAttribute('style')!;
    const literal = style.replace(
      /var\(--[a-z0-9-]{1,40}\)/gi,
      (token) => starEditorLiteralColor(token, context) ?? '',
    );
    if (literal !== style) element.setAttribute('style', literal);
  }
}

/** The literal color of each palette swatch of `kind`, to find the swatch of a literal color. */
export function starEditorLiteralPalette(
  kind: 'textColor' | 'highlight',
  context: HTMLElement,
): ReadonlyMap<string, string> {
  const map = new Map<string, string>();
  for (const token of STAR_EDITOR_PALETTE[kind === 'textColor' ? 'text' : 'highlight']) {
    const swatch = `var(--star-${token})`;
    const literal = starEditorLiteralColor(swatch, context);
    if (literal) map.set(literalOf(literal) ?? literal, swatch);
  }
  return map;
}

/** The palette swatch of a literal color `value`, from `starEditorLiteralPalette`, or `value`. */
export function starEditorSwatchOf(value: string, palette: ReadonlyMap<string, string>): string {
  return palette.get(literalOf(value) ?? value) ?? value;
}

/**
 * The color panel of `star-editor` (internal): palette swatches from the theme tokens, "No
 * color", and a custom color field. It sits under the toolbar like the link form; Escape closes
 * it and the editor gives the focus back to the text.
 */
@Component({
  selector: 'star-editor-color',
  hostDirectives: [{ directive: StarStyled, inputs: ['pt', 'unstyled'] }],
  viewProviders: [{ provide: ɵSTAR_PART_HOST, useExisting: StarStyled }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'star-editor__panel star-editor__color',
    role: 'group',
    '[attr.aria-label]': 'label()',
    '(keydown.escape)': 'onEscape($event)',
  },
  template: `
    <div data-star-part="swatchesPanel" class="star-editor__swatches">
      <button
        data-star-part="swatchesButton"
        type="button"
        class="star-btn star-btn--ghost star-btn--sm"
        [attr.aria-pressed]="value() === ''"
        (click)="pick.emit('')"
      >
        {{ text.editorNoColor }}
      </button>
      @for (swatch of swatches(); track swatch.value) {
        <button
          data-star-part="swatchButton"
          type="button"
          class="star-editor__swatch"
          [style.background]="swatch.value"
          [attr.aria-label]="swatch.name"
          [attr.aria-pressed]="value() === swatch.value"
          [attr.title]="swatch.name"
          (click)="pick.emit(swatch.value)"
        ></button>
      }
    </div>
    <label data-star-part="customColorLabel" class="star-editor__color-custom">
      {{ text.customColor }}
      <input
        data-star-part="customColorInput"
        #custom
        type="color"
        [value]="hex()"
        (change)="pick.emit(custom.value)"
      />
    </label>
    <button
      data-star-part="colorButton"
      type="button"
      class="star-btn star-btn--ghost star-btn--sm"
      (click)="dismissed.emit()"
    >
      {{ text.close }}
    </button>
  `,
})
export class StarEditorColor {
  protected readonly text = inject(STAR_UI_TEXT);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  /** `'textColor'` or `'highlight'`. */
  readonly kind = input<'textColor' | 'highlight'>('textColor');
  /** The color at the caret, `''` for none. */
  readonly value = input('');
  readonly pick = output<string>();
  readonly dismissed = output<void>();

  protected readonly label = computed(() =>
    this.kind() === 'textColor' ? this.text.editorTextColor : this.text.editorHighlight,
  );
  protected readonly swatches = computed(() =>
    STAR_EDITOR_PALETTE[this.kind() === 'textColor' ? 'text' : 'highlight'].map((token, index) => ({
      value: `var(--star-${token})`,
      name: this.text[NAMES[index]] as string,
    })),
  );
  protected readonly hex = computed(() => hexOf(this.value()));

  constructor() {
    const injector = inject(Injector);
    afterNextRender(
      () => {
        const pressed = this.host.nativeElement.querySelector<HTMLElement>('[aria-pressed=true]');
        (pressed ?? this.host.nativeElement.querySelector<HTMLElement>('button'))?.focus();
      },
      { injector },
    );
  }

  protected onEscape(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    this.dismissed.emit();
  }
}
