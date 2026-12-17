import { _IdGenerator } from '@angular/cdk/a11y';
import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  Injector,
  input,
  linkedSignal,
  output,
  signal,
  viewChild,
} from '@angular/core';
import {
  STAR_UI_TEXT,
  starInlineKey,
  StarStyled,
  StarUiText,
  ɵSTAR_PART_HOST,
} from '@star-ng/ui/core';
import { STAR_EDITOR_ANCHOR_NAME } from './editor-sanitize';

/** A group of the special character panel. */
export type StarEditorCharGroup =
  'punctuation' | 'currency' | 'math' | 'arrows' | 'latin' | 'greek';

/** A special character and the English words that find it in the search. */
export interface StarEditorChar {
  readonly char: string;
  readonly name: string;
}

const list = (chars: string, names: string): StarEditorChar[] => {
  const words = names.split('|');
  return [...chars].map((char, index) => ({ char, name: words[index] ?? '' }));
};

/** Names of the combining marks, to name the accented Latin letters. */
const MARKS: Readonly<Record<string, string>> = {
  '\u0300': 'grave',
  '\u0301': 'acute',
  '\u0302': 'circumflex',
  '\u0303': 'tilde',
  '\u0304': 'macron',
  '\u0306': 'breve',
  '\u0307': 'dot',
  '\u0308': 'diaeresis umlaut',
  '\u030a': 'ring',
  '\u030b': 'double acute',
  '\u030c': 'caron',
  '\u0327': 'cedilla',
  '\u0328': 'ogonek',
};

/** Latin letters that do not decompose into a letter and a mark. */
const LATIN_NAMES: Readonly<Record<string, string>> = {
  ø: 'o slash',
  Ø: 'capital o slash',
  œ: 'oe ligature',
  Œ: 'capital oe ligature',
  æ: 'ae ligature',
  Æ: 'capital ae ligature',
  ß: 'sharp s eszett',
  ł: 'l stroke',
  Ł: 'capital l stroke',
  đ: 'd stroke',
  ð: 'eth',
  þ: 'thorn',
};

/** The search words of a Latin letter: its base letter and its marks, for example `e acute`. */
function latinName(char: string): string {
  if (LATIN_NAMES[char]) return LATIN_NAMES[char];
  const [base, ...marks] = [...char.normalize('NFD')];
  const capital = base !== base.toLowerCase() ? 'capital ' : '';
  return `${capital}${base.toLowerCase()} ${marks.map((mark) => MARKS[mark] ?? '').join(' ')}`.trim();
}

const GREEK =
  'alpha|beta|gamma|delta|epsilon|zeta|eta|theta|iota|kappa|lambda|mu|nu|xi|omicron|pi|rho|sigma|tau|upsilon|phi|chi|psi|omega';

/** The characters of the special character panel, per group. */
export const STAR_EDITOR_CHARS: Readonly<Record<StarEditorCharGroup, readonly StarEditorChar[]>> = {
  punctuation: list(
    '–—…‘’‚“”„«»‹›¡¿§¶•†‡′″©®™°·¦',
    'en dash|em dash|ellipsis|left single quote|right single quote apostrophe|single low quote|left double quote|right double quote|double low quote|left angle quote guillemet|right angle quote guillemet|single left angle quote|single right angle quote|inverted exclamation|inverted question|section|pilcrow paragraph|bullet|dagger|double dagger|prime minute|double prime second|copyright|registered|trade mark|degree|middle dot|broken bar',
  ),
  currency: list(
    '€£¥¢$₹₽₩₺₪₫₴₱¤',
    'euro|pound|yen yuan|cent|dollar|rupee|ruble|won|lira|shekel|dong|hryvnia|peso|currency',
  ),
  math: list(
    '±×÷−≠≈≤≥∞√∑∏∫∂∆∈∉∩∪⊂⊃∀∃¬∧∨‰½⅓¼¾¹²³µ',
    'plus minus|multiplication times|division|minus|not equal|almost equal|less than or equal|greater than or equal|infinity|square root|sum|product|integral|partial|increment delta|element of|not element of|intersection|union|subset|superset|for all|there exists|not|and|or|per mille|one half|one third|one quarter|three quarters|superscript one|superscript two squared|superscript three cubed|micro',
  ),
  arrows: list(
    '←↑→↓↔↕⇐⇒⇔↵↩↪',
    'left arrow|up arrow|right arrow|down arrow|left right arrow|up down arrow|double left arrow|double right arrow|double left right arrow|return arrow|left hook arrow|right hook arrow',
  ),
  latin: [
    ...'àáâãäåāăąæçćčďđèéêëēėęěìíîïīįłñńňòóôõöøōőœŕřśšşßťùúûüūůűųýÿźżžðþ',
    ...'ÀÁÂÃÄÅĀÆÇČÈÉÊËĒĚÌÍÎÏÑŃŇÒÓÔÕÖØŌŐŒŘŚŠÙÚÛÜŪŮŰÝŸŹŻŽ',
  ].map((char) => ({ char, name: latinName(char) })),
  greek: [
    ...list('αβγδεζηθικλμνξοπρστυφχψω', GREEK),
    ...list(
      'ΓΔΘΛΞΠΣΦΨΩ',
      GREEK.split('|')
        .filter((name) => /^(gamma|delta|theta|lambda|xi|pi|sigma|phi|psi|omega)$/.test(name))
        .map((name) => `capital ${name}`)
        .join('|'),
    ),
  ],
};

/** The groups in the order of the group select, with their names in `STAR_UI_TEXT`. */
const GROUPS: readonly { key: StarEditorCharGroup; label: keyof StarUiText }[] = [
  { key: 'punctuation', label: 'editorCharsPunctuation' },
  { key: 'currency', label: 'editorCharsCurrency' },
  { key: 'math', label: 'editorCharsMath' },
  { key: 'arrows', label: 'editorCharsArrows' },
  { key: 'latin', label: 'editorCharsLatin' },
  { key: 'greek', label: 'editorCharsGreek' },
];

/** `U+20AC` for `€`. */
export function starEditorCodePoint(char: string): string {
  return `U+${char.codePointAt(0)!.toString(16).toUpperCase().padStart(4, '0')}`;
}

/**
 * The characters that match `query`: the character itself, a word of its English name (`euro`,
 * `e acute`) or its code point (`20ac`, `U+20AC`). Each character once.
 */
export function starEditorSearchChars(query: string): StarEditorChar[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const code = q.replace(/^u\+/, '');
  const seen = new Set<string>();
  const result: StarEditorChar[] = [];
  for (const group of GROUPS) {
    for (const entry of STAR_EDITOR_CHARS[group.key]) {
      if (seen.has(entry.char)) continue;
      const hex = starEditorCodePoint(entry.char).slice(2).toLowerCase();
      if (
        entry.char === query.trim() ||
        entry.name.includes(q) ||
        (/^[0-9a-f]{2,6}$/.test(code) && hex.includes(code))
      ) {
        seen.add(entry.char);
        result.push(entry);
      }
    }
  }
  return result;
}

/** Index of the character button that an arrow key moves to in a grid of `columns`, or `null`. */
export function starEditorGridMove(
  key: string,
  index: number,
  count: number,
  columns: number,
): number | null {
  if (!count) return null;
  const step = Math.max(1, columns);
  switch (key) {
    case 'ArrowRight':
      return Math.min(count - 1, index + 1);
    case 'ArrowLeft':
      return Math.max(0, index - 1);
    case 'ArrowDown':
      return Math.min(count - 1, index + step);
    case 'ArrowUp':
      return Math.max(0, index - step);
    case 'Home':
      return 0;
    case 'End':
      return count - 1;
    default:
      return null;
  }
}

/**
 * The special character panel of `star-editor` (internal): a search field, the group select,
 * the recent characters and the characters of the group (or the search results) as buttons. The
 * arrow keys, Home and End move between the characters (one tab stop per list); Enter or a click
 * inserts one. Escape closes the panel and the editor gives the focus back to the text.
 */
@Component({
  selector: 'star-editor-charmap',
  hostDirectives: [{ directive: StarStyled, inputs: ['pt', 'unstyled'] }],
  viewProviders: [{ provide: ɵSTAR_PART_HOST, useExisting: StarStyled }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'star-editor__panel star-editor__charmap',
    role: 'group',
    '[attr.aria-label]': 'text.editorSpecialCharacter',
    '(keydown.escape)': 'onEscape($event)',
  },
  template: `
    <div data-star-part="formPanel" class="star-editor__panel-form">
      <label data-star-part="fieldLabel" class="star-editor__field">
        <span data-star-part="searchLabel">{{ text.editorCharacterSearch }}</span>
        <input
          data-star-part="input"
          #search
          class="star-input star-input--sm"
          type="search"
          autocomplete="off"
          [value]="query()"
          (input)="query.set(search.value)"
        />
      </label>
      <label data-star-part="fieldLabel" class="star-editor__field">
        <span data-star-part="groupLabel">{{ text.editorCharacterGroup }}</span>
        <select
          data-star-part="groupInput"
          class="star-editor__select"
          [disabled]="!!query()"
          (change)="group.set($any($event.target).value)"
        >
          @for (option of groups; track option.key) {
            <option
              data-star-part="selectOption"
              [value]="option.key"
              [selected]="option.key === group()"
            >
              {{ text[option.label] }}
            </option>
          }
        </select>
      </label>
    </div>
    @if (recent().length && !query()) {
      <div data-star-part="recentLabel" class="star-editor__chars-label" [id]="recentId">
        {{ text.editorCharsRecent }}
      </div>
      <div
        data-star-part="recentList"
        class="star-editor__chars"
        role="group"
        [attr.aria-labelledby]="recentId"
        (keydown)="onGridKeydown($event)"
      >
        @for (char of recent(); track char; let index = $index) {
          <button
            data-star-part="charButton"
            type="button"
            class="star-editor__char"
            [attr.tabindex]="index === 0 ? 0 : -1"
            [attr.title]="codePoint(char)"
            (click)="pick.emit(char)"
          >
            {{ char }}
          </button>
        }
      </div>
    }
    <div
      data-star-part="charList"
      class="star-editor__chars"
      role="group"
      [attr.aria-label]="query() ? text.editorCharacterSearch : groupLabel()"
      (keydown)="onGridKeydown($event)"
    >
      @for (entry of shown(); track entry.char; let index = $index) {
        <button
          data-star-part="charButton"
          type="button"
          class="star-editor__char"
          [attr.tabindex]="index === 0 ? 0 : -1"
          [attr.title]="codePoint(entry.char)"
          (click)="pick.emit(entry.char)"
        >
          {{ entry.char }}
        </button>
      }
    </div>
    <span data-star-part="statusText" class="star-editor__find-status" role="status">{{
      query() && !shown().length ? text.noResults : ''
    }}</span>
    <div data-star-part="actionList" class="star-editor__link-actions">
      <button
        data-star-part="cancelButton"
        type="button"
        class="star-btn star-btn--ghost star-btn--sm"
        (click)="dismissed.emit()"
      >
        {{ text.cancel }}
      </button>
    </div>
  `,
})
export class StarEditorCharmap {
  protected readonly text = inject(STAR_UI_TEXT);
  private readonly ids = inject(_IdGenerator);
  protected readonly recentId = this.ids.getId('star-editor-recent-');
  protected readonly groups = GROUPS;

  /** The characters that the user inserted last, the newest first. */
  readonly recent = input<readonly string[]>([]);
  readonly pick = output<string>();
  readonly dismissed = output<void>();

  protected readonly query = signal('');
  protected readonly group = signal<StarEditorCharGroup>('punctuation');
  protected readonly groupLabel = computed(
    () => this.text[GROUPS.find((option) => option.key === this.group())!.label] as string,
  );
  protected readonly shown = computed(() =>
    this.query() ? starEditorSearchChars(this.query()) : STAR_EDITOR_CHARS[this.group()],
  );
  private readonly search = viewChild.required<ElementRef<HTMLInputElement>>('search');
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  constructor() {
    const injector = inject(Injector);
    afterNextRender(() => this.search().nativeElement.focus(), { injector });
  }

  protected codePoint(char: string): string {
    return starEditorCodePoint(char);
  }

  /** Arrow keys, Home and End in a list of characters (roving tab stop). */
  protected onGridKeydown(event: KeyboardEvent): void {
    const list = event.currentTarget as HTMLElement;
    const buttons = [...list.querySelectorAll<HTMLButtonElement>('button')];
    const index = buttons.indexOf(event.target as HTMLButtonElement);
    if (index < 0) return;
    // The buttons in the first row: they share its top edge.
    const top = buttons[0].offsetTop;
    const columns = buttons.filter((button) => button.offsetTop === top).length;
    const target = starEditorGridMove(
      starInlineKey(event, this.host.nativeElement),
      index,
      buttons.length,
      columns,
    );
    if (target === null) return;
    event.preventDefault();
    for (const button of buttons) button.tabIndex = -1;
    buttons[target].tabIndex = 0;
    buttons[target].focus();
  }

  protected onEscape(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    this.dismissed.emit();
  }
}

/**
 * The anchor panel of `star-editor` (internal): the anchor name, and Apply, Remove (for an
 * existing anchor) and Cancel. The name follows `STAR_EDITOR_ANCHOR_NAME` and must not be the
 * name of another anchor of the content. Escape cancels.
 */
@Component({
  selector: 'star-editor-anchor',
  hostDirectives: [{ directive: StarStyled, inputs: ['pt', 'unstyled'] }],
  viewProviders: [{ provide: ɵSTAR_PART_HOST, useExisting: StarStyled }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'star-editor__link',
    role: 'group',
    '[attr.aria-label]': 'text.editorAnchor',
    '(keydown.escape)': 'onEscape($event)',
  },
  template: `
    <form
      data-star-part="formPanel"
      class="star-editor__link-form"
      novalidate
      (submit)="submit($event)"
    >
      <label data-star-part="anchorLabel" class="star-editor__link-label" [for]="inputId">{{
        text.editorAnchorName
      }}</label>
      <input
        data-star-part="input"
        #field
        class="star-input star-input--sm"
        type="text"
        autocomplete="off"
        spellcheck="false"
        [id]="inputId"
        [value]="name()"
        [attr.aria-invalid]="error() ? 'true' : null"
        [attr.aria-describedby]="error() ? errorId : null"
        (input)="name.set(field.value); error.set(null)"
      />
      @if (error(); as message) {
        <span data-star-part="errorText" class="star-editor__link-error" [id]="errorId">{{
          message
        }}</span>
      }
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
            {{ text.editorAnchorRemove }}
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
export class StarEditorAnchor {
  protected readonly text = inject(STAR_UI_TEXT);
  private readonly ids = inject(_IdGenerator);
  protected readonly inputId = this.ids.getId('star-editor-anchor-');
  protected readonly errorId = this.ids.getId('star-editor-anchor-error-');

  /** The name of the anchor at the caret, `''` for a new anchor. */
  readonly initial = input('');
  /** True when the caret is at an anchor: the Remove button shows. */
  readonly editing = input(false);
  /** The names of the other anchors of the content. */
  readonly taken = input<readonly string[]>([]);

  readonly apply = output<string>();
  readonly remove = output<void>();
  readonly dismissed = output<void>();

  protected readonly name = linkedSignal(() => this.initial());
  protected readonly error = signal<string | null>(null);
  private readonly field = viewChild.required<ElementRef<HTMLInputElement>>('field');

  constructor() {
    const injector = inject(Injector);
    afterNextRender(
      () => {
        const field = this.field().nativeElement;
        field.focus();
        field.select();
      },
      { injector },
    );
  }

  protected submit(event: Event): void {
    event.preventDefault();
    const name = this.name().trim();
    const error = !STAR_EDITOR_ANCHOR_NAME.test(name)
      ? this.text.editorAnchorInvalid
      : this.taken().includes(name)
        ? this.text.editorAnchorTaken
        : null;
    if (error) {
      this.error.set(error);
      this.field().nativeElement.focus();
      return;
    }
    this.apply.emit(name);
  }

  protected onEscape(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    this.dismissed.emit();
  }
}

/** The formats of the date and time panel, as options of `Intl.DateTimeFormat`. */
const DATE_TIME_FORMATS: readonly Intl.DateTimeFormatOptions[] = [
  { dateStyle: 'short' },
  { dateStyle: 'long' },
  { timeStyle: 'short' },
  { dateStyle: 'short', timeStyle: 'short' },
  { dateStyle: 'full' },
];

/**
 * `date` in the formats of the date and time panel for `locale`: the short and the long date, the
 * time, the date and the time, and the full date. Formats that give the same text show once.
 */
export function starEditorDateTimes(date: Date, locale: string): string[] {
  const result: string[] = [];
  for (const options of DATE_TIME_FORMATS) {
    let text: string;
    try {
      text = new Intl.DateTimeFormat(locale, options).format(date);
    } catch {
      text = new Intl.DateTimeFormat(undefined, options).format(date);
    }
    if (!result.includes(text)) result.push(text);
  }
  return result;
}

/**
 * The date and time panel of `star-editor` (internal): the date and the time of now in the formats
 * of the locale, each a button that inserts it as text. Escape closes the panel.
 */
@Component({
  selector: 'star-editor-date-time',
  hostDirectives: [{ directive: StarStyled, inputs: ['pt', 'unstyled'] }],
  viewProviders: [{ provide: ɵSTAR_PART_HOST, useExisting: StarStyled }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'star-editor__panel star-editor__date-time',
    role: 'group',
    '[attr.aria-label]': 'text.editorDateTime',
    '(keydown.escape)': 'onEscape($event)',
  },
  template: `
    <div data-star-part="actionList" class="star-editor__link-actions">
      @for (option of options(); track option) {
        <button
          data-star-part="optionButton"
          type="button"
          class="star-btn star-btn--secondary star-btn--sm"
          (click)="pick.emit(option)"
        >
          {{ option }}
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
  `,
})
export class StarEditorDateTime {
  protected readonly text = inject(STAR_UI_TEXT);
  /** The moment to show, set when the panel opens. */
  readonly date = input.required<Date>();
  /** The locale of the formats (`LOCALE_ID` of the app). */
  readonly locale = input('en-US');
  readonly pick = output<string>();
  readonly dismissed = output<void>();

  protected readonly options = computed(() => starEditorDateTimes(this.date(), this.locale()));
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  constructor() {
    const injector = inject(Injector);
    afterNextRender(() => this.host.nativeElement.querySelector('button')?.focus(), { injector });
  }

  protected onEscape(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    this.dismissed.emit();
  }
}
