import { _IdGenerator } from '@angular/cdk/a11y';
import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  Injector,
  input,
  linkedSignal,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { STAR_UI_TEXT, StarStyled, ɵSTAR_PART_HOST } from '@star-ng/ui/core';

/** What the link popover gives back. */
export interface StarEditorLinkValue {
  readonly url: string;
  /** Open the link in a new tab: `target="_blank"` with `rel="noopener noreferrer"`. */
  readonly newTab: boolean;
}

/**
 * The address when it is safe for a link, else `null`. Allowed: `http:`, `https:`, `mailto:`,
 * `tel:`, and addresses on the same site (`/path`, `#anchor`). Spaces around are removed; a host
 * name without a scheme (`example.com/a`) gets `https://`.
 */
export function starEditorSafeUrl(raw: string): string | null {
  const url = raw.trim();
  // A backslash anywhere: browsers read "/\\host" as "//host", another site.
  if (!url || /[\s<>"\\]/.test(url)) return null;
  if (/^(https?:\/\/|mailto:|tel:)/i.test(url)) return url;
  if (/^[/#](?!\/)/.test(url)) return url;
  // No scheme: only a host name like "example.com/orders" becomes an https address.
  if (!/^[a-z][a-z0-9+.-]*:/i.test(url) && /^[a-z0-9-]+(\.[a-z0-9-]+)+([/?#].*)?$/i.test(url))
    return `https://${url}`;
  return null;
}

/** Sets `href`, and `target` with `rel` for a new tab, on a link element. */
export function starEditorSetLink(anchor: HTMLAnchorElement, value: StarEditorLinkValue): void {
  anchor.setAttribute('href', value.url);
  if (value.newTab) {
    anchor.setAttribute('target', '_blank');
    anchor.setAttribute('rel', 'noopener noreferrer');
  } else {
    anchor.removeAttribute('target');
    anchor.removeAttribute('rel');
  }
}

/**
 * The link popover of `star-editor` (internal): an address field (it suggests the anchors of the
 * content as `#name`), "Open in a new tab", and the
 * buttons Apply, Remove (for an existing link) and Cancel. Escape cancels. It is not modal: it
 * sits under the toolbar, and the editor gives the focus back to the text.
 */
@Component({
  selector: 'star-editor-link',
  hostDirectives: [{ directive: StarStyled, inputs: ['pt', 'unstyled'] }],
  viewProviders: [{ provide: ɵSTAR_PART_HOST, useExisting: StarStyled }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'star-editor__link',
    role: 'group',
    '[attr.aria-label]': 'text.editorLink',
    '(keydown.escape)': 'onEscape($event)',
  },
  template: `
    <!-- novalidate and type="text": the browser check of type="url" refuses a host name
      without a scheme and a path on the site, which the editor accepts. -->
    <form
      data-star-part="formPanel"
      class="star-editor__link-form"
      novalidate
      (submit)="submit($event)"
    >
      <label data-star-part="linkLabel" class="star-editor__link-label" [for]="inputId">{{
        text.editorLinkPrompt
      }}</label>
      <input
        data-star-part="input"
        #address
        class="star-input star-input--sm"
        type="text"
        inputmode="url"
        autocomplete="url"
        [id]="inputId"
        [value]="url()"
        [attr.aria-invalid]="error() ? 'true' : null"
        [attr.aria-describedby]="error() ? errorId : null"
        [attr.list]="anchors().length ? listId : null"
        (input)="url.set(address.value); error.set(false)"
      />
      @if (anchors().length) {
        <!-- The anchors of the content, as #name addresses that the field suggests. -->
        <datalist data-star-part="anchorList" [id]="listId">
          @for (name of anchors(); track name) {
            <option data-star-part="anchorOption" [value]="'#' + name"></option>
          }
        </datalist>
      }
      @if (error()) {
        <span data-star-part="errorText" class="star-editor__link-error" [id]="errorId">{{
          text.editorLinkInvalid
        }}</span>
      }
      <label data-star-part="newTabLabel" class="star-editor__link-check">
        <input
          data-star-part="linkCheckInput"
          type="checkbox"
          [checked]="newTab()"
          (change)="newTab.set(box.checked)"
          #box
        />
        {{ text.editorLinkNewTab }}
      </label>
      <div data-star-part="actionList" class="star-editor__link-actions">
        <button
          data-star-part="applyButton"
          type="submit"
          class="star-btn star-btn--primary star-btn--sm"
        >
          {{ text.apply }}
        </button>
        @if (editing()) {
          <button
            data-star-part="removeButton"
            type="button"
            class="star-btn star-btn--ghost star-btn--sm"
            (click)="remove.emit()"
          >
            {{ text.editorLinkRemove }}
          </button>
        }
        <button
          data-star-part="cancelButton"
          type="button"
          class="star-btn star-btn--ghost star-btn--sm"
          (click)="dismissed.emit()"
        >
          {{ text.cancel }}
        </button>
      </div>
    </form>
  `,
})
export class StarEditorLink {
  protected readonly text = inject(STAR_UI_TEXT);
  private readonly ids = inject(_IdGenerator);
  protected readonly inputId = this.ids.getId('star-editor-link-');
  protected readonly errorId = this.ids.getId('star-editor-link-error-');
  protected readonly listId = this.ids.getId('star-editor-link-anchors-');

  /** The address of the link at the caret, `''` for a new link. */
  readonly initialUrl = input('');
  readonly initialNewTab = input(false);
  /** True when the caret is in a link: the Remove button shows. */
  readonly editing = input(false);
  /** The names of the anchors of the content: the address field suggests them as `#name`. */
  readonly anchors = input<readonly string[]>([]);

  readonly apply = output<StarEditorLinkValue>();
  readonly remove = output<void>();
  readonly dismissed = output<void>();

  protected readonly url = linkedSignal(() => this.initialUrl());
  protected readonly newTab = linkedSignal(() => this.initialNewTab());
  protected readonly error = signal(false);
  private readonly address = viewChild.required<ElementRef<HTMLInputElement>>('address');

  constructor() {
    const injector = inject(Injector);
    afterNextRender(
      () => {
        const field = this.address().nativeElement;
        field.focus();
        field.select();
      },
      { injector },
    );
  }

  protected submit(event: Event): void {
    event.preventDefault();
    const url = starEditorSafeUrl(this.url());
    if (!url) {
      this.error.set(true);
      this.address().nativeElement.focus();
      return;
    }
    this.apply.emit({ url, newTab: this.newTab() });
  }

  protected onEscape(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    this.dismissed.emit();
  }
}
