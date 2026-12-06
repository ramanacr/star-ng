import { NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
  afterRenderEffect,
  ApplicationRef,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  contentChildren,
  DestroyRef,
  Directive,
  DOCUMENT,
  effect,
  ElementRef,
  forwardRef,
  inject,
  Injector,
  input,
  inputBinding,
  isDevMode,
  linkedSignal,
  model,
  output,
  PendingTasks,
  signal,
  TemplateRef,
  twoWayBinding,
  untracked,
  viewChild,
  ViewContainerRef,
  type Type,
} from '@angular/core';
import { StarButton } from '@star-ng/ui/button';
import { StarCheckbox } from '@star-ng/ui/checkbox';
import {
  injectStarControlDefaults,
  STAR_SLOT_HOST,
  STAR_UI_TEXT,
  StarAnnouncer,
  StarEmptyContext,
  starFilterMatchAny,
  StarFilterMatchMode,
  StarFilterService,
  StarGroupContext,
  StarOptionKey,
  StarPart,
  StarSlot,
  starSlot,
  starSlotMap,
  StarStyled,
  ɵcompareValues,
  ɵreadOption,
  ɵSTAR_MIN_COLUMN_WIDTH,
  ɵSTAR_PART_HOST,
  ɵstarAriaSort,
  ɵstarClampColumnWidth,
  ɵstarEditText,
  ɵstarNextSort,
  ɵstarResizeByKey,
  ɵstarResizeMax,
  ɵstarSortIcon,
  ɵstarSortRank,
  ɵstarSortRules,
  ɵstarStartColumnResize,
  ɵstarUnchangedEdit,
} from '@star-ng/ui/core';
import { StarDialog } from '@star-ng/ui/dialog';
import { StarEmptyState } from '@star-ng/ui/empty-state';
import { StarContextMenu, StarMenu } from '@star-ng/ui/menu';
import { StarPaginator, StarPaginatorTemplate } from '@star-ng/ui/paginator';
import { StarPopover } from '@star-ng/ui/popover';
import type { StarQueryBuilder } from '@star-ng/ui/query-builder';
import {
  starQueryToPredicate,
  type StarQueryField,
  type StarQueryGroup,
} from '@star-ng/ui/query-builder/model';
import { StarMultiSelect, StarSelect } from '@star-ng/ui/select';
import { StarSkeleton } from '@star-ng/ui/skeleton';
import {
  clusterColumns,
  groupPaths,
  headerAssociations,
  headerRows,
  parentGroupOf,
  StarColumnGroup,
  StarColumnGroupHeaderContext,
  StarHeaderCell,
} from './table-column-groups';
import {
  COLUMN_FALLBACK_VIEWPORT,
  columnWindow,
  cssPixels,
  sameWindow,
  StarColumnWindow,
} from './table-column-window';
import { STAR_TABLE_DEFAULTS } from './table-defaults';
import {
  parseEditorText,
  sameEditValue,
  StarBatchChanges,
  starCellError,
  StarColumnRules,
  StarEditBatch,
  StarEditCellEvent,
  StarEditDrafts,
  StarRowEditSaveEvent,
  StarRowEvent,
} from './table-editing';
import {
  buildPrintDocument,
  buildXlsx,
  fitPrintDocument,
  printColumnAlign,
  printContext,
  StarExportCell,
  stylePrintDocument,
} from './table-export';
import {
  hasBound,
  isRange,
  StarColumnFilters,
  StarColumnFilterType,
  StarFilterValue,
  starIsActiveFilter,
  starMatchesFilter,
  StarTableMatchMode,
} from './table-filter';
import { StarTableFilterMenu } from './table-filter-menu';
import { StarTableInteraction } from './table-interaction';
import {
  measureHeaderCells,
  NO_WIDTHS,
  orderColumns,
  PIN_ACTIONS,
  pinPlacements,
  pinSideOf,
  sameHeaderWidths,
  spanPlacement,
  StarColumnPinEvent,
  StarColumnPins,
  StarHeaderWidths,
  StarPinPlacement,
  StarPinSide,
  StarTablePinCell,
} from './table-pinning';
import {
  nextColumnSelection,
  rowPinSide,
  splitPinnedRows,
  StarRowPinEvent,
  StarRowPins,
  StarRowPinSide,
  withRowPin,
} from './table-row-pins';
import { rowSpans } from './table-row-span';
import { starRowClasses, StarTableRowClassFn, StarTableRowToneFn } from './table-row-tone';
import type { StarTableTextPart } from './table-search';
import {
  StarHeaderCheckboxToggleEvent,
  StarRowSelectEvent,
  StarTableSelection,
  StarTableSelectionChangingEvent,
} from './table-selection';
import {
  ɵSTAR_TABLE_CELL_HOST,
  type StarFooterRowContext,
  type StarGroupFooterContext,
  type StarHeaderCellContext,
  type StarRowEditActionsContext,
  type StarRowSlotContext,
  type StarTablePaginatorContext,
  type ɵStarTableCellHost,
  type ɵStarTableCellState,
} from './table-slots';
import {
  StarColumnSummary,
  StarSummaryCell,
  summaryCell,
  suppliedSummaryCell,
} from './table-summaries';
import {
  anchorOf,
  anchorShift,
  buildVirtualLayout,
  groupFooterKey,
  groupKey,
  HeightChange,
  variableRange,
  VirtualItem,
  VirtualLayout,
} from './virtual-heights';
// Public filter types only; the matching helpers stay internal.
export {
  STAR_TABLE_MATCH_MODES,
  type StarColumnFilters,
  type StarColumnFilterType,
  type StarFilterConstraint,
  type StarFilterRule,
  type StarFilterRuleValue,
  type StarFilterValue,
  type StarRangeFilter,
  type StarTableMatchMode,
} from './table-filter';

export interface StarColumn<T> extends StarColumnRules<T> {
  /** Unique column id; also the property read when `value` is not set. */
  readonly field: string;
  readonly header: string;
  /** Cell value accessor (default: `row[field]`). Used for display, sort and filter. */
  readonly value?: (row: T) => unknown;
  /** Display text (default: `String(value)`). */
  readonly format?: (row: T) => string;
  readonly sortable?: boolean;
  readonly width?: string;
  readonly align?: 'start' | 'center' | 'end';
  /**
   * Column filter, shown in a second header row (`filterDisplay="row"`) or in a filter menu of
   * the header cell (`filterDisplay="menu"`, PrimeNG `p-columnFilter`).
   * - `'text'`: the display text contains the query (case- and accent-insensitive; the mode is
   *   `filterMatchMode`).
   * - `'select'`: the display text equals the choice.
   * - `'multiselect'`: the display text is one of the choices (value: text list).
   * - `'number'`: the cell value is in a range (value: `{ min, max }` numbers).
   * - `'date'`: the cell day is in a range (value: `{ min, max }` as `yyyy-mm-dd`).
   */
  readonly filter?: StarColumnFilterType;
  /**
   * Match modes that the filter menu offers for this column, for example
   * `['contains', 'equals']` or a mode registered with `StarFilterService` (PrimeNG
   * `matchModeOptions`). Default: all modes of the filter type.
   */
  readonly filterMatchModes?: readonly StarTableMatchMode[];
  /**
   * Default match mode (PrimeNG `matchMode`): of a new rule in the filter menu, and of a text
   * value in the filter row. Default: the first mode of the type (`contains`, `equals`, `dateIs`).
   */
  readonly filterMatchMode?: StarTableMatchMode;
  /**
   * Excel-style filter of a `'multiselect'` column: a filter button in the header opens a menu
   * with a search box, Select all, Clear and a check list of the values (also with
   * `filterDisplay="row"`). Ignite UI excel style filtering.
   */
  readonly excelFilter?: boolean;
  /** Choices of a `'select'` or `'multiselect'` filter (default: the distinct display texts in `value`, sorted). */
  readonly filterOptions?: readonly string[];
  /** `false` leaves the column out of every export (CSV, Excel, print). */
  readonly exportable?: boolean;
  /**
   * Cell value in an export. Use it for a column with a custom cell template, where the
   * display text is not what the user sees. A number stays a number in Excel.
   */
  readonly exportValue?: (row: T) => string | number | null | undefined;
  /** Alias of `pinned: 'start'` (PrimeNG `frozen`). */
  readonly frozen?: boolean;
  /**
   * Keeps the column in view when the table scrolls sideways, at the inline start (first columns)
   * or the inline end (last columns). The table measures the pinned columns to place the next one,
   * so `width` is optional. The user can change it (`pinnableColumns`, `pinnedColumns`). PrimeNG
   * `alignFrozen`, Ignite UI `pinned`, AG Grid `pinned: 'left' | 'right'`.
   */
  readonly pinned?: StarPinSide | null;
  /** `false`: the user cannot hide the column in the Columns panel. */
  readonly hideable?: boolean;
  /**
   * The user can change the cell in place. The table does not change `value`: it emits
   * `cellEdit`, and the owner stores the new value.
   */
  readonly editable?: boolean | ((row: T) => boolean);
  /** Editor of an editable cell (default `'text'`). `'number'` emits a number or `null`. */
  readonly editor?: 'text' | 'number' | 'select';
  /** Choices of a `'select'` editor. */
  readonly editOptions?: readonly string[];
  /**
   * Footer cell: fixed text, or a function of the filtered rows (all pages), for a total or
   * an average. The table has a footer row when one column has a footer.
   */
  readonly footer?: string | ((rows: readonly T[]) => string);
  /**
   * Summary in the footer row (over all filtered rows) and, with `groupSummary`, in the summary
   * row of each group: `'sum'`, `'avg'`, `'min'`, `'max'`, `'count'` (values that are not empty),
   * or a function of the rows. A built-in summary shows its label ("Sum"). In the footer row,
   * `footer` wins when a column has both; group summary rows always show the summary. In lazy mode
   * the footer values come from the table `summaries`. Ignite UI `hasSummary`, AG Grid `aggFunc`.
   */
  readonly summary?: StarColumnSummary<T>;
  /** `Intl.NumberFormat` options of a number summary, with the table `locale`. */
  readonly summaryFormat?: Intl.NumberFormatOptions;
  /**
   * With `rowGroupMode="rowspan"`: a cell merges with the cells below it that have the same text
   * (one cell with `rowspan`), within a group of `groupBy`. PrimeNG `rowGroupMode="rowspan"`.
   */
  readonly mergeCells?: boolean;
}

export interface StarCellEditEvent<T> {
  readonly row: T;
  readonly field: string;
  /** New value: text, or a number / `null` for the `'number'` editor. */
  readonly value: string | number | null;
  readonly previous: unknown;
}

export interface StarExportOptions<T = unknown> {
  /** File name without extension (default `export`). */
  readonly fileName?: string;
  /** Export the selected rows only (default: all filtered rows, in the current sort order). */
  readonly selectionOnly?: boolean;
  /**
   * Rows to export instead of the table rows. Use it in lazy mode, where the table holds one
   * page: load all rows from the server and pass them here.
   */
  readonly rows?: readonly T[];
  /** Sheet name (Excel) or heading (print). Default: the table `ariaLabel`. */
  readonly title?: string;
}

export interface StarCsvOptions<T = unknown> extends StarExportOptions<T> {
  /** Field separator (default `,`). */
  readonly separator?: string;
}

/** Rows rendered above and below the rows in view, so a fast scroll shows no gap. */
const VIRTUAL_BUFFER_ROWS = 5;
/** Viewport height in pixels before the first scroll event gives the real height. */
const VIRTUAL_FALLBACK_VIEWPORT = 480;
/** Smallest measured height change, in pixels, that updates the height of a row. */
const MEASURE_TOLERANCE = 0.1;
/** Elements that take the focus with Tab, for keyboard moves between rendered rows. */
const FOCUSABLE =
  'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])';

/** One line of the table body: a spacer, a group heading or summary, or a row with its detail. */
type BodyEntry<T> =
  | { readonly kind: 'spacer'; readonly key: string; readonly height: number }
  | {
      readonly kind: 'group';
      readonly key: string;
      readonly label: string;
      readonly count: number;
      /** `aria-rowindex`, or null without virtual scroll. */
      readonly aria: number | null;
      /** Index in the virtual list (`data-vi`), or null without virtual scroll. */
      readonly item: number | null;
    }
  | {
      readonly kind: 'row';
      readonly key: unknown;
      readonly row: T;
      readonly index: number;
      readonly aria: number | null;
      readonly item: number | null;
    }
  | {
      readonly kind: 'groupFooter';
      readonly key: string;
      readonly label: string;
      readonly aria: number | null;
      readonly item: number | null;
    };

/** Input types that type text, where Ctrl+Z is the undo of the field. */
const TEXT_INPUTS = new Set([
  'text',
  'search',
  'email',
  'url',
  'tel',
  'password',
  'number',
  'date',
  'datetime-local',
  'month',
  'week',
  'time',
]);

/** The element types text, so it keeps its own Ctrl+Z. Checkboxes and buttons do not. */
function isTextEntry(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  if (target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement) return true;
  return target instanceof HTMLInputElement && TEXT_INPUTS.has(target.type);
}

export type StarSortOrder = 1 | -1;

export interface StarSortState {
  readonly field: string | null;
  readonly order: StarSortOrder;
}

/** `filter` output: the column filters and the rows that pass all filters. */
export interface StarTableFilterEvent<T> {
  readonly filters: StarColumnFilters;
  readonly filteredValue: readonly T[];
}

export interface StarLazyLoadEvent extends StarSortState {
  readonly first: number;
  readonly rows: number;
  readonly filter: string;
  readonly filters: StarColumnFilters;
  /** All sort columns in priority order (one entry without `multiSort`). */
  readonly sorts: readonly StarSortState[];
}

/** The user asked to move a row. The table does not change `value`: the owner moves the row. */
export interface StarRowReorderEvent<T> {
  readonly row: T;
  /** Index of the row in `value` now, and the index it must get. */
  readonly from: number;
  readonly to: number;
}

/** What `stateKey` stores in the browser. */
interface StarTableState {
  sortField?: string | null;
  sortOrder?: StarSortOrder;
  sortMeta?: readonly StarSortState[];
  filters?: StarColumnFilters;
  columnOrder?: readonly string[];
  hiddenColumns?: readonly string[];
  columnWidths?: Readonly<Record<string, number>>;
  pinnedColumns?: StarColumnPins;
  rows?: number;
  collapsedGroups?: readonly string[];
}

export interface StarCellContext<T> {
  readonly $implicit: T;
  readonly value: unknown;
  readonly index: number;
  /** The parts of a text with the `searchText` marks, for a template that shows them. */
  readonly highlight: (text: unknown) => readonly StarTableTextPart[];
}

/** Custom cell: `<ng-template starCell="status" let-row let-value="value">…</ng-template>`. */
@Directive({ selector: 'ng-template[starCell]' })
export class StarCellTemplate<T = unknown> {
  readonly starCell = input.required<string>();
  /** Optional: pass the table rows to type `let-row` in strict templates. */
  readonly starCellOf = input<readonly T[] | null>(null);
  readonly template = inject<TemplateRef<StarCellContext<T>>>(TemplateRef);

  static ngTemplateContextGuard<T>(
    _dir: StarCellTemplate<T>,
    _ctx: unknown,
  ): _ctx is StarCellContext<T> {
    return true;
  }
}

export interface StarRowContext<T> {
  readonly $implicit: T;
  readonly index: number;
}

/**
 * Detail content of an expanded row. When the table has this template, each row gets an
 * expand button: `<ng-template starRowExpansion let-row>…</ng-template>`.
 */
@Directive({ selector: 'ng-template[starRowExpansion]' })
export class StarRowExpansionTemplate<T = unknown> {
  /** Optional: pass the table rows to type `let-row` in strict templates. */
  readonly starRowExpansionOf = input<readonly T[] | null>(null);
  readonly template = inject<TemplateRef<StarRowContext<T>>>(TemplateRef);

  static ngTemplateContextGuard<T>(
    _dir: StarRowExpansionTemplate<T>,
    _ctx: unknown,
  ): _ctx is StarRowContext<T> {
    return true;
  }
}

/**
 * Data table (PrimeNG `p-table` essentials): typed columns, custom cell templates, sorting,
 * global filter, column filters, CSV / Excel / print export, client or lazy (server) pagination, single / multiple row selection with
 * checkboxes, row expansion, inline cell edit, column resize / reorder / hide / freeze, virtual scroll, row groups, multi-column sort,
 * footer row, row reorder, saved state, loading skeleton, empty state, sticky header and row click.
 *
 * Slots (content children): `starCell`, `starRowExpansion`, `starHeaderCell` (header label of one
 * column), `starEmpty` (empty message; `$implicit` is the `globalFilter` text, `''` when none),
 * `starLoading` (replaces the skeleton rows with one row and one cell over all columns while
 * `loading` is true) and `starGroup` (replaces the label and the row count of a group heading
 * together; the context has both, and the toggle button and its `aria-expanded` stay; `count` is
 * the rows of that group on the current page; the content goes inside the toggle button, so do
 * not add focusable elements). Content
 * with `starTableCaption` goes above the table. Content with `starTableSummary` goes directly
 * below the scroll area of the table and above the paginator.
 *
 * ```html
 * <star-table [value]="rows()" [columns]="columns" dataKey="id" selectionMode="multiple"
 *            [(selection)]="selected" paginator [rows]="10" [globalFilter]="query()">
 *   <ng-template starCell="status" let-row><star-tag [value]="row.status" /></ng-template>
 * </star-table>
 * ```
 */
@Component({
  selector: 'star-table',
  hostDirectives: [{ directive: StarStyled, inputs: ['pt', 'unstyled'] }],
  viewProviders: [{ provide: ɵSTAR_PART_HOST, useExisting: StarStyled }],
  providers: [
    { provide: STAR_SLOT_HOST, useExisting: forwardRef(() => StarTable) },
    { provide: ɵSTAR_TABLE_CELL_HOST, useExisting: forwardRef(() => StarTable) },
  ],
  imports: [
    StarPart,
    NgTemplateOutlet,
    StarButton,
    StarCheckbox,
    StarContextMenu,
    StarDialog,
    StarEmptyState,
    StarMenu,
    StarMultiSelect,
    StarPaginator,
    StarPaginatorTemplate,
    StarSelect,
    StarPopover,
    StarSkeleton,
    StarTableFilterMenu,
    StarTablePinCell,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'star-table',
    '[class.star-table--striped]': 'striped()',
    '[class.star-table--sm]': "size() === 'sm'",
    '[class.star-table--sticky]': 'stickyHeader()',
    '[class.star-table--virtual]': 'virtualScroll()',
    '[class.star-table--variable]': 'variableHeights()',
    '[class.star-table--virtual-columns]': 'virtualColumns()',
    '[class.star-table--stack]': "responsiveLayout() === 'stack'",
    '[class.star-table--row-selection]': 'rowSelectionMode() && !selectionColumn()',
    '[style.--star-table-row-height.px]': 'virtualScroll() ? virtualRowHeight() : null',
    '[style.--star-table-head-height.px]':
      'pinnedTop().length && stickyHeader() ? headHeight() : null',
    // Pinned columns: the selection, expander and reorder columns stick at the start too, and
    // the row actions column at the end.
    '[class.star-table--pin-lead]': 'pinnedSides().start || pinnedSides().end',
    '[class.star-table--pin-trail]': 'pinnedSides().end',
    '[style.--star-table-lead-expander.px]': 'headerWidths().lead["expander"]',
    '[style.--star-table-lead-select.px]': 'headerWidths().lead["select"]',
    // Virtual scroll: the focused row stays rendered, and Tab reaches rows out of the window.
    '(focusin)': 'onBodyFocusIn($event)',
    '(focusout)': 'onBodyFocusOut($event)',
    '(keydown)': 'onBodyKeydown($event)',
  },
  templateUrl: './table.html',
})
export class StarTable<T> extends StarTableInteraction<T> implements ɵStarTableCellHost {
  protected readonly text = inject(STAR_UI_TEXT);
  /** Defaults from `provideStarTableDefaults`, then `provideStarNg`. */
  protected readonly defaults = injectStarControlDefaults(
    ['sm', 'md'],
    inject(STAR_TABLE_DEFAULTS),
  );
  private readonly document = inject(DOCUMENT);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  private readonly appRef = inject(ApplicationRef);
  private readonly filterService = inject(StarFilterService);

  readonly value = input.required<readonly T[]>();
  readonly columns = input.required<readonly StarColumn<T>[]>();
  /** Row identity for tracking and selection (default: the row object). */
  readonly dataKey = input<StarOptionKey<T> | null>(null);
  readonly loading = input(false, { transform: booleanAttribute });
  readonly emptyMessage = input<string | null>(null);
  readonly striped = input(this.defaults.striped ?? false, { transform: booleanAttribute });
  /**
   * Classes for a body row from the row data: a string, a list or a record (the forms of
   * `[class]`). They add to the classes of the table (selected, striped, focused); they never
   * replace them. `index` is the position in the shown rows, -1 for a pinned row.
   */
  readonly rowClass = input<StarTableRowClassFn<T> | null>(null);
  /**
   * Built-in tint of a whole row from the row data: `'danger'`, `'warn'`, `'success'`, `'info'`
   * or `'muted'` (soft text). Pinned cells get the tint too; a selected row shows the selection
   * fill. The tint is decorative: keep the state as text in a cell.
   */
  readonly rowTone = input<StarTableRowToneFn<T> | null>(null);
  /** Row density. Default: `size` of `provideStarNg` (`small` or `medium`), else `md`. */
  readonly size = input<'sm' | 'md'>(this.defaults.size ?? 'md');
  readonly stickyHeader = input(this.defaults.stickyHeader ?? false, {
    transform: booleanAttribute,
  });
  readonly scrollHeight = input<string | null>(null);
  /**
   * Layout when the table is narrower than 40rem (a phone). `'scroll'`: the table scrolls
   * sideways. `'stack'`: each row is a block with one line per column, "label: value"; the
   * sortable headers stay as a row of buttons. With `virtualScroll`, `'stack'` turns on rows of
   * different heights.
   */
  readonly responsiveLayout = input<'scroll' | 'stack'>('scroll');
  /**
   * Renders only the rows in view (plus 5 above and below), for long lists. Needs
   * `scrollHeight`. Rows have one fixed height (`virtualRowHeight`, text on one line) unless
   * `virtualRowHeights` turns on rows of different heights.
   */
  readonly virtualScroll = input(false, { transform: booleanAttribute });
  /**
   * Row height in pixels with `virtualScroll`. With rows of different heights it is the
   * estimated height of a row that was not measured yet.
   */
  readonly virtualRowHeight = input(48);
  /**
   * Row heights with `virtualScroll`. `'auto'`: one fixed height, unless the table has row
   * expansion, `groupBy` or the stacked layout, which need rows of different heights.
   * `'variable'`: rows of different heights always, for cell text on more than one line. The
   * table measures each rendered row and keeps the heights.
   */
  readonly virtualRowHeights = input<'auto' | 'variable'>('auto');
  /**
   * Renders only the columns in view (plus 2 on each side) for very wide tables: spacer cells keep
   * the width of the other columns. Pinned columns are always rendered. Each column gets a fixed
   * width: its resized width, else `width` in `px` or `rem`, else `virtualColumnWidth`. Works with
   * `virtualScroll`; the cells have `aria-colindex` and the table `aria-colcount`, so assistive
   * technology knows the full width. Ignite UI column virtualization, AG Grid column
   * virtualisation.
   */
  readonly virtualColumns = input(false, { transform: booleanAttribute });
  /** Width in pixels of a column without a `px` or `rem` width, with `virtualColumns`. */
  readonly virtualColumnWidth = input(160);
  readonly ariaLabel = input<string | null>(null);

  readonly paginator = input(false, { transform: booleanAttribute });
  readonly first = model(0);
  readonly rows = model(10);
  readonly rowsPerPageOptions = input<readonly number[]>(
    this.defaults.rowsPerPageOptions ?? [10, 25, 50],
  );

  readonly sortField = model<string | null>(null);
  readonly sortOrder = model<StarSortOrder>(1);
  /** Case- and accent-insensitive text search over all columns. */
  readonly globalFilter = input('');
  /**
   * Fields that the global filter searches (PrimeNG `globalFilterFields`). `null` or an empty
   * list (default): all columns.
   */
  readonly globalFilterFields = input<readonly string[] | null>(null);
  /**
   * How the global filter text matches (default `contains`). A row passes when one searched cell
   * matches; with `notContains`, when no searched cell has the text. The default comes from
   * `provideStarTableDefaults`, then `filterMatchMode` of `provideStarNg`.
   */
  readonly globalFilterMatchMode = input<StarFilterMatchMode>(
    this.defaults.filterMatchMode ?? 'contains',
  );
  /**
   * Locale of the text filters (PrimeNG `filterLocale`): with it, `Intl.Collator` compares the
   * folded texts, so letters that the locale treats as equal match. Default: `locale` of `provideStarNg`, else none.
   */
  readonly filterLocale = input<string | null>(
    this.defaults.filterLocale ?? this.defaults.locale ?? null,
  );
  /**
   * Where the column filters show (PrimeNG `filterDisplay`): `'row'` (default), a second header
   * row; `'menu'`, a filter button in each header cell that opens a filter menu with match modes,
   * "Match all" / "Match any" rules, Clear and Apply.
   */
  readonly filterDisplay = input<'row' | 'menu'>('row');
  /** Most rules per column in the filter menu (PrimeNG `maxConstraints`). */
  readonly filterMaxRules = input(2);
  /**
   * Apply button in the filter menu (PrimeNG `showApplyButton`). `false`: every change in the
   * menu filters at once.
   */
  readonly showApplyButton = input(true, { transform: booleanAttribute });
  /** Column filter values by column `field` (columns with `filter` set). Two-way. */
  readonly filters = model<StarColumnFilters>({});

  /** Server mode: the table only renders `value`; it emits `lazyLoad` for every change. */
  readonly lazy = input(false, { transform: booleanAttribute });
  /** Total rows on the server (lazy mode). */
  readonly totalRecords = input(0);

  /**
   * Selected rows. Two-way. Rows match by `dataKey`, so new row objects stay selected.
   *
   * In key mode (`selectionKeys` is an array), `selection` follows the keys. It can emit
   * `selectionChange` at the first render, when the keys resolve to the rows in `value`. Single
   * mode and a plain click replace the whole selection, including keys whose rows are not loaded
   * (for example rows of other lazy pages).
   */
  readonly selection = model<readonly T[]>([]);
  /**
   * Keys (`dataKey`) of the selected rows (PrimeNG `selectionKeys`). Two-way. Bind an array to
   * make the keys the source of the selection: it survives a lazy reload or an edit that gives
   * new row objects, and keys of rows that are not in `value` (other lazy pages) stay selected.
   * `selection` then follows the keys: it holds the row objects of the keys that are in `value`
   * (fresh objects), plus the objects it already had for the other keys. `exportCsv({
   * selectionOnly })` uses the same rows. `null` (default): the keys come from `selection`.
   *
   * Do not derive `selectionKeys` from `selection` in the owner: keys that are not resolved to a
   * loaded row would be lost. Single mode and a plain click replace the whole selection,
   * including keys whose rows are not loaded. `selection` can emit `selectionChange` at the first
   * render in key mode.
   */
  readonly selectionKeys = model<readonly unknown[] | null>(null);
  /**
   * State of the header check box when the owner decides what "all" means (PrimeNG `selectAll`),
   * for lazy data. Two-way. `null` (default): the table selects the rows itself. With a boolean,
   * the header check box shows it and a toggle only sets it and emits `headerCheckboxToggle`.
   */
  readonly selectAll = model<boolean | null>(null);
  /**
   * Meta-key selection (PrimeNG `metaKeySelection`): a click selects only that row, Ctrl / Cmd +
   * click toggles it, Shift + click selects a range. Rows become focusable (one tab stop): Arrow
   * Up / Down move, Space toggles, Shift + Space and Shift + Arrow extend the range (a range only
   * grows; Shift + Arrow back toward the anchor does not clear rows). The Arrow keys move between
   * rendered rows: with virtual scroll, only within the rendered window. Default off: only single
   * mode selects on a click.
   */
  readonly metaKeySelection = input(false, { transform: booleanAttribute });
  /**
   * Arrow Up / Down move the selection with the focus, as in a list box (`selectionMode`
   * `'single'`, when the rows take the focus: `metaKeySelection`, or `selectionColumn` off). Not
   * with cell navigation. Default off: the arrow keys only move the focus, and Space or Enter
   * selects.
   */
  readonly selectOnFocus = input(false, { transform: booleanAttribute });
  /**
   * The header check box selects the rows of the current page only (PrimeNG `selectionPageOnly`).
   * Default `true`, so a paginated table keeps its page-only header check box. Set it to `false`
   * to select every selectable row of the current filter result, on all pages. Without a
   * paginator the page holds all rows, so both values select the same rows.
   */
  readonly selectionPageOnly = input(true, { transform: booleanAttribute });
  /**
   * Rows that can be selected (PrimeNG `rowSelectable`). Other rows get a disabled check box and
   * are skipped by the header check box, ranges and clicks.
   */
  readonly rowSelectable = input<((row: T) => boolean) | null>(null);
  /**
   * Text that names a row in its check box ("Select row Order 1042"). Default: the text of the
   * first visible column.
   */
  readonly rowLabel = input<((row: T) => string) | null>(null);

  /**
   * Keys (`dataKey`) of the expanded rows. Two-way. Rows expand only when the table has an
   * `starRowExpansion` template.
   */
  readonly expandedKeys = model<readonly unknown[]>([]);
  /** `'single'`: opening a row closes the other rows. */
  readonly rowExpandMode = input<'single' | 'multiple'>('multiple');

  /** Shows a Columns button: the user can hide columns (and move them, with `reorderableColumns`). */
  readonly columnToggle = input(false, { transform: booleanAttribute });
  /** The user can move a column: drag its header, or use the Columns panel. */
  readonly reorderableColumns = input(false, { transform: booleanAttribute });
  /** The user can change a column width: drag the header edge, or use the arrow keys on it. */
  readonly resizableColumns = input(false, { transform: booleanAttribute });
  /** Column `field`s in display order. Columns not in the list keep their place after it. Two-way. */
  readonly columnOrder = model<readonly string[]>([]);
  /** `field`s of the hidden columns. Two-way. */
  readonly hiddenColumns = model<readonly string[]>([]);
  /** Column widths in pixels by `field`, set by the user. Two-way. */
  readonly columnWidths = model<Readonly<Record<string, number>>>({});
  /**
   * Pin buttons in the Columns panel: "Pin to start", "Pin to end" and "Unpin" for each column.
   * Pinned columns move to their side; with `reorderableColumns` they move within their side.
   */
  readonly pinnableColumns = input(false, { transform: booleanAttribute });
  /**
   * Runtime pins by column `field` (`'start'`, `'end'`, or `null` to unpin a column that the
   * column definition pins). Wins over `pinned` / `frozen`. Two-way. Ignite UI `pinned`,
   * AG Grid `applyColumnState({ pinned })`.
   */
  readonly pinnedColumns = model<StarColumnPins>({});
  /** The user (or `pinColumn()`) pinned or unpinned a column. AG Grid `columnPinned`. */
  readonly columnPin = output<StarColumnPinEvent>();
  /**
   * Column groups: header cells that span the columns of a group, in extra header rows above the
   * column headers (`{ header, children }`, children are column fields or nested groups). Columns
   * of a group stay together: a moved column stays inside its group, a hidden column shrinks the
   * group, and a group is pinned when all its columns are. Body cells name their group headers
   * with `headers`. PrimeNG header column groups, Ignite UI `igx-column-group`, AG Grid
   * `ColGroupDef`.
   */
  readonly columnGroups = input<readonly StarColumnGroup[]>([]);

  /**
   * Sort by more than one column: Shift + click (or Shift + Enter) on a header adds it as the
   * next sort column. A plain click sorts by that column only.
   */
  readonly multiSort = input(false, { transform: booleanAttribute });
  /** Sort columns in priority order with `multiSort`. Two-way. */
  readonly sortMeta = model<readonly StarSortState[]>([]);
  /**
   * Group heading of a row (property name or function). Rows with the same heading show
   * together under it, in the order in which the headings first appear after sorting.
   * With `virtualScroll`, the rows of a closed group take no space.
   */
  readonly groupBy = input<StarOptionKey<T> | null>(null);
  /** Headings of the closed groups. Two-way. */
  readonly collapsedGroups = model<readonly string[]>([]);
  /**
   * How `groupBy` shows the groups (PrimeNG `rowGroupMode`). `'subheader'` (default): a heading
   * row above each group, which closes the group. `'rowspan'`: no heading rows; the cells of the
   * `groupBy` column (a property name) and of the columns with `mergeCells` merge over the rows
   * with the same text (`rowspan`). Selection, keyboard and edit stay per row: a merged cell
   * belongs to the first row of its run. With `virtualScroll` the table uses `'subheader'`.
   */
  readonly rowGroupMode = input<'subheader' | 'rowspan'>('subheader');
  /**
   * With `groupBy`: a summary row below the rows of each group, with the column `summary` over
   * all filtered rows of the group (in lazy mode, the loaded rows). On a page that ends inside a
   * group the summary row shows at the end of the page. Ignite UI group summaries, PrimeNG
   * `groupfooter`.
   */
  readonly groupSummary = input(false, { transform: booleanAttribute });
  /**
   * Footer summary values by column `field` in lazy mode, where the table has one page only: the
   * owner computes them on the server. The table formats them (`summaryFormat`, `locale`).
   */
  readonly summaries = input<Readonly<Record<string, unknown>> | null>(null);
  /** Locale of the summary numbers and dates (default: the locale of the browser). */
  readonly locale = input<string | null>(null);
  /**
   * Adds "Move up" / "Move down" buttons to each row. The buttons work while the table shows
   * `value` in its own order (no sort, no filter, no groups).
   */
  readonly reorderableRows = input(false, { transform: booleanAttribute });
  /**
   * Remembers sort, filters, column order, hidden columns, column widths, pins, page size and
   * closed groups in the browser under this key, and restores them on the next visit.
   */
  readonly stateKey = input<string | null>(null);
  readonly stateStorage = input<'local' | 'session'>('local');

  /**
   * `'cell'`: each editable cell has its own edit button. `'row'`: an actions column has an Edit
   * button per row (F2 in a row does the same); all editable cells of the row show editors, with
   * Save and Cancel. Enter in an editor saves the row, Escape cancels. PrimeNG `editMode`, Ignite
   * `rowEditable`.
   */
  readonly editMode = input<'cell' | 'row'>('cell');
  /** Keys (`dataKey`) of the rows in edit with `editMode="row"`. Two-way. PrimeNG `editingRowKeys`. */
  readonly editingRowKeys = model<readonly unknown[]>([]);
  /**
   * Batch edit: saved edits, new rows and deleted rows collect in a pending change set instead of
   * single events. Changed cells are marked, deleted rows are struck through. `commitEdits()`
   * emits `batchSave`, `discardEdits()` drops the set, `undo()` / `redo()` (Ctrl+Z, Ctrl+Y,
   * Ctrl+Shift+Z in the table) step through it. With `lazy`, set `dataKey`: the change set keys
   * rows by `dataKey`, and a new page has new row objects. Ignite `batchEditing`.
   */
  readonly batchEdit = input(false, { transform: booleanAttribute });

  /**
   * Pinned rows: row keys (`dataKey` value, else the row object) at the `top` or the `bottom` of
   * the body. A pinned row leaves the paged rows and stays in view in its own part of the body
   * (below the sticky header, or above the footer), also with virtual scroll. It still follows the
   * filters; in lazy mode the table keeps the last row object it saw (from the loaded rows or
   * `pinRow()`), so the row shows on every page. A pinned row also shows while its group is closed.
   * With virtual scroll it has `aria-rowindex` (top pins after the header rows, bottom pins after
   * the body rows). Two-way. `pinRow()`,
   * `unpinRow()` and the context menu items `'pinRowTop'`, `'pinRowBottom'` and `'unpinRow'`
   * change it. Ignite UI `pinRow`, AG Grid `pinnedTopRowData` / `pinnedBottomRowData`.
   */
  readonly pinnedRows = model<StarRowPins>({});
  /** The user (or `pinRow()` / `unpinRow()`) pinned or unpinned a row. Ignite UI `rowPinned`. */
  readonly rowPin = output<StarRowPinEvent<T>>();

  /**
   * Delay in milliseconds before typed filter text applies: the text field of the filter row and
   * of the filter menu (without Apply), and `globalFilter`. `0` (default) applies at once.
   * PrimeNG `filterDelay`.
   */
  readonly filterDelay = input(0);

  /**
   * Shows an "Advanced filter" button above the table. It opens a dialog with `star-query-builder`
   * over all columns; Apply sets `advancedQuery`. Ignite UI advanced
   * filtering dialog.
   */
  readonly advancedFilter = input(false, { transform: booleanAttribute });
  /**
   * Rules of the advanced filter (`StarQueryGroup`), applied with `starQueryToPredicate` after
   * the column filters. Two-way; it works also without the `advancedFilter` button. In lazy mode
   * the table does not filter and `lazyLoad` does not carry it: the owner reads this model and
   * filters on the server.
   */
  readonly advancedQuery = model<StarQueryGroup>({ operator: 'and', rules: [] });

  /** Selected column fields with `selectionMode="column"`, in display order. Two-way. */
  readonly columnSelection = model<readonly string[]>([]);

  readonly rowClick = output<T>();
  readonly rowReorder = output<StarRowReorderEvent<T>>();
  /**
   * The user changed an editable cell (see `StarColumn.editable`). Not emitted with `batchEdit`.
   * PrimeNG `onEditComplete`, Ignite `cellEditDone`.
   */
  readonly cellEdit = output<StarCellEditEvent<T>>();
  /** A cell editor opened (cell mode). PrimeNG `onEditInit`, Ignite `cellEditEnter`. */
  readonly editInit = output<StarEditCellEvent<T>>();
  /** A cell editor closed without a save (Escape, or a choice list closed without a choice). PrimeNG `onEditCancel`. */
  readonly editCancel = output<StarEditCellEvent<T>>();
  /** A row entered edit (row mode). PrimeNG `initRowEdit`, Ignite `rowEditEnter`. */
  readonly rowEditInit = output<StarRowEvent<T>>();
  /**
   * The user saved a row in edit with valid values (row mode, not `batchEdit`). `changes` holds
   * the changed fields only. PrimeNG `saveRowEdit`, Ignite `rowEditDone`.
   */
  readonly rowEditSave = output<StarRowEditSaveEvent<T>>();
  /** The user canceled the edit of a row. PrimeNG `cancelRowEdit`, Ignite `rowEditExit`. */
  readonly rowEditCancel = output<StarRowEvent<T>>();
  /**
   * A new row to store (not `batchEdit`): from `addRow()` in cell mode at once, in row mode when
   * the user saves the new row (with the edited values). Ignite `rowAdded`.
   */
  readonly rowAdd = output<StarRowEvent<T>>();
  /** A row to delete, from `deleteRow()` (not `batchEdit`). Ignite `rowDeleted`. */
  readonly rowDelete = output<StarRowEvent<T>>();
  /** `commitEdits()` with `batchEdit`: all pending changes. Ignite `transactions.commit`. */
  readonly batchSave = output<StarBatchChanges<T>>();
  readonly lazyLoad = output<StarLazyLoadEvent>();
  /**
   * After each change of `filters` (filter row, filter menu or the owner) or of `globalFilter`, in
   * client mode: the filters and the rows that pass them (PrimeNG `onFilter`). A change of
   * `globalFilterFields`, `globalFilterMatchMode` or `filterLocale` does not emit it. In lazy
   * mode, `lazyLoad` carries the filters.
   */
  readonly filter = output<StarTableFilterEvent<T>>();
  /**
   * Fires before the selection changes, with the rows now and after. Call `cancel()` to keep the
   * old selection (Ignite UI grid `rowSelectionChanging`). It fires only for changes that the
   * user makes (check box, radio, row click, keyboard), not when the owner sets `selection`,
   * `selectionKeys` or `selectAll`, and not when the table puts a cancelled change back.
   */
  readonly selectionChanging = output<StarTableSelectionChangingEvent<T>>();
  /** A row joined the selection (PrimeNG `onRowSelect`). */
  readonly rowSelect = output<StarRowSelectEvent<T>>();
  /** A row left the selection (PrimeNG `onRowUnselect`). */
  readonly rowUnselect = output<StarRowSelectEvent<T>>();
  /** The header check box was toggled (PrimeNG `onHeaderCheckboxToggle`). */
  readonly headerCheckboxToggle = output<StarHeaderCheckboxToggleEvent>();

  /** The cell in edit mode: `<row key>|<field>` text, or `null`. */
  protected readonly editing = signal<string | null>(null);
  private readonly announcer = inject(StarAnnouncer);
  /** Editor values of the rows (or the cell) in edit. */
  private readonly drafts = new StarEditDrafts();
  /** Pending change set of `batchEdit`. */
  protected readonly batch = new StarEditBatch<T>((row) => this.trackKey(row));
  /** New rows in row edit that the user did not save yet (without `batchEdit`). */
  private readonly newRows = signal<readonly { row: T; position: 'top' | 'bottom' }[]>([]);
  private readonly editingRowSet = computed(() => new Set(this.editingRowKeys()));
  protected readonly rowEditMode = computed(() => this.editMode() === 'row');
  /** Pending changes of `batchEdit` (updated, added and deleted rows). Signal. */
  readonly pendingChanges = this.batch.changes;
  /** `true` when `undo()` can take back a batch change. Signal. */
  readonly canUndo = this.batch.canUndo;
  /** `true` when `redo()` can apply a batch change again. Signal. */
  readonly canRedo = this.batch.canRedo;
  private readonly cellTemplates = contentChildren(StarCellTemplate);
  private readonly slots = contentChildren(StarSlot, { descendants: true });
  protected readonly emptySlot = starSlot<StarEmptyContext>(this.slots, this, 'empty');
  protected readonly loadingSlot = starSlot<object>(this.slots, this, 'loading');
  protected readonly groupSlot = starSlot<StarGroupContext>(this.slots, this, 'group');
  protected readonly headerCellSlots = starSlotMap<StarHeaderCellContext<T>>(
    this.slots,
    this,
    'headerCell',
  );
  protected readonly rowEditActionsSlot = starSlot<StarRowEditActionsContext<T>>(
    this.slots,
    this,
    'rowEditActions',
  );
  protected readonly rowSlot = starSlot<StarRowSlotContext<T>>(this.slots, this, 'row');
  protected readonly footerRowSlot = starSlot<StarFooterRowContext<T>>(
    this.slots,
    this,
    'footerRow',
  );
  protected readonly groupFooterSlot = starSlot<StarGroupFooterContext<T>>(
    this.slots,
    this,
    'groupFooter',
  );
  protected readonly paginatorStartSlot = starSlot<StarTablePaginatorContext>(
    this.slots,
    this,
    'paginatorStart',
  );
  protected readonly paginatorEndSlot = starSlot<StarTablePaginatorContext>(
    this.slots,
    this,
    'paginatorEnd',
  );
  private readonly expansion = contentChild(StarRowExpansionTemplate);
  protected readonly expansionTemplate = computed(
    () => (this.expansion()?.template as TemplateRef<StarRowContext<T>> | undefined) ?? null,
  );
  protected readonly expandable = computed(() => !!this.expansion());
  protected readonly radioName = `star-table-${Math.random().toString(36).slice(2)}`;
  protected readonly clickable = computed(
    () =>
      this.selectionMode() === 'single' || (!!this.rowSelectionMode() && !this.selectionColumn()),
  );
  /**
   * The rows themselves select: `metaKeySelection`, or row selection without the selection
   * column. The rows (or, with cell navigation, the cells) then take the focus.
   */
  protected readonly rowFocusSelection = computed(
    () => this.metaKeySelection() || !this.selectionColumn(),
  );

  /** Groups above each column field (`columnGroups`). */
  private readonly groupPaths = computed(() => groupPaths(this.columnGroups()));

  /**
   * All columns in display order: start pins, then `columnOrder`, then end pins. The columns of a
   * group stay together within each side.
   */
  protected readonly orderedColumns = computed(() => {
    const pins = this.pinnedColumns();
    const sideOf = (column: StarColumn<T>) => pinSideOf(column, pins);
    const ordered = orderColumns(this.columns(), this.columnOrder(), sideOf);
    const paths = this.groupPaths();
    if (!paths.size) return ordered;
    return (['start', null, 'end'] as const).flatMap((side) =>
      clusterColumns(
        ordered.filter((column) => sideOf(column) === side),
        paths,
      ),
    );
  });

  protected readonly visibleColumns = computed(() => {
    const hidden = this.hiddenColumns();
    return this.orderedColumns().filter((column) => !hidden.includes(column.field));
  });

  protected readonly dragField = signal<string | null>(null);
  protected readonly dropField = signal<string | null>(null);
  private resizing = false;

  /** The second header row with the column filters (`filterDisplay="row"`). */
  protected readonly hasColumnFilters = computed(
    () =>
      this.filterDisplay() === 'row' &&
      this.visibleColumns().some((column) => column.filter && !column.excelFilter),
  );

  /** Columns that have a filter value now, with that value. */
  private readonly activeFilters = computed(() => {
    const filters = this.filters();
    return this.columns().flatMap((column) => {
      const query = filters[column.field];
      return column.filter && starIsActiveFilter(query) ? [{ column, query }] : [];
    });
  });

  /** `globalFilter` after `filterDelay`. */
  private readonly appliedGlobalFilter = signal('');
  private globalTimer: ReturnType<typeof setTimeout> | null = null;
  private readonly filterTimers = new Map<string, ReturnType<typeof setTimeout>>();

  /**
   * Fields of the advanced filter: every column. The type comes from the column `filter`
   * (`'number'`, `'date'`), else from the first value (a number), else text. Text fields test the
   * display text.
   */
  protected readonly queryFields = computed<StarQueryField<T>[]>(() => {
    const first = this.value()[0];
    return this.columns().map((column) => {
      const numeric =
        column.filter === 'number' ||
        (!column.filter &&
          first !== undefined &&
          typeof this.cellValue(first, column) === 'number');
      const type = numeric ? 'number' : column.filter === 'date' ? 'date' : 'text';
      return {
        field: column.field,
        label: column.header,
        type,
        value: (row: T) =>
          type === 'text' ? this.cellText(row, column) : this.cellValue(row, column),
      };
    });
  });

  private readonly advancedPredicate = computed(() => {
    const query = this.advancedQuery();
    if (!query.rules.length) return null;
    return starQueryToPredicate(query, this.queryFields(), this.filterService, this.filterLocale());
  });

  private readonly filtered = computed(() => {
    if (this.lazy()) return this.value();
    const query = this.appliedGlobalFilter();
    const active = this.activeFilters();
    const advanced = this.advancedPredicate();
    if (!query && !active.length && !advanced) return this.value();
    const fields = this.globalFilterFields();
    const searched = fields?.length
      ? this.columns().filter((column) => fields.includes(column.field))
      : this.columns();
    const mode = this.globalFilterMatchMode();
    const locale = this.filterLocale();
    return this.value().filter(
      (row) =>
        (!query ||
          starFilterMatchAny(
            searched.map((column) => this.cellText(row, column)),
            query,
            mode,
            locale,
          )) &&
        active.every(({ column, query: value }) => this.matchesColumnFilter(row, column, value)) &&
        (!advanced || advanced(row)),
    );
  });

  /** Sort columns in priority order. */
  private readonly sorts = computed<readonly StarSortState[]>(() =>
    ɵstarSortRules(this.multiSort(), this.sortMeta(), this.sortField(), this.sortOrder()),
  );

  private readonly sorted = computed(() => {
    let rows = this.filtered();
    if (this.lazy()) return rows;
    const sorts = this.sorts().flatMap((sort) => {
      const column = this.columns().find((c) => c.field === sort.field);
      return column ? [{ column, order: sort.order }] : [];
    });
    if (sorts.length) {
      rows = [...rows].sort((a, b) => {
        for (const { column, order } of sorts) {
          const result = ɵcompareValues(this.cellValue(a, column), this.cellValue(b, column));
          if (result) return order * result;
        }
        return 0;
      });
    }
    if (!this.groupBy()) return rows;
    // Keep each group together, in the order in which the groups first appear.
    const rank = new Map<string, number>();
    for (const row of rows) {
      const group = this.groupOf(row);
      if (!rank.has(group)) rank.set(group, rank.size);
    }
    return rows
      .map((row, index) => ({ row, index, rank: rank.get(this.groupOf(row)) ?? 0 }))
      .sort((a, b) => a.rank - b.rank || a.index - b.index)
      .map(({ row }) => row);
  });

  /** `rowGroupMode="rowspan"` is in effect (not with virtual scroll). */
  private readonly rowSpanMode = computed(
    () => this.rowGroupMode() === 'rowspan' && !this.virtualScroll(),
  );

  /** Row spans of the merged columns on the page, by field (`rowGroupMode="rowspan"`). */
  private readonly rowSpanMap = computed(() => {
    if (!this.rowSpanMode()) return null;
    const groupBy = this.groupBy();
    const columns = this.visibleColumns().filter(
      (column) => column.mergeCells || (typeof groupBy === 'string' && column.field === groupBy),
    );
    if (!columns.length) return null;
    const byField = new Map(columns.map((column) => [column.field, column]));
    const expandable = this.expandable();
    return rowSpans(
      this.pageRows(),
      columns.map((column) => column.field),
      {
        textOf: (row, field) => this.cellText(row, byField.get(field)!),
        groupOf: groupBy ? (row) => this.groupOf(row) : null,
        endsRun: (row) => expandable && this.isExpanded(row),
        breaks: (row) => this.isRowInEdit(row) || this.isDeleted(row),
      },
    );
  });

  /** `rowspan` of a body cell: `0` when a merged cell above covers it. */
  protected rowSpan(index: number, column: StarColumn<T>): number {
    return this.rowSpanMap()?.get(column.field)?.[index] ?? 1;
  }

  /** First row index of each group on the page, with the heading and the row count. */
  private readonly groupStarts = computed(() => {
    const starts = new Map<number, { label: string; count: number }>();
    if (!this.groupBy() || this.rowSpanMode()) return starts;
    let current: { label: string; count: number } | null = null;
    this.pageRows().forEach((row, index) => {
      const label = this.groupOf(row);
      if (!current || current.label !== label) {
        current = { label, count: 0 };
        starts.set(index, current);
      }
      current.count++;
    });
    return starts;
  });

  /**
   * The footer row exists when a column has a `footer` text, or a column has a `summary` with a
   * value to show. In lazy mode the values come from `summaries`: while the owner gives none
   * (null, or every value undefined), the row would be empty, so it is not drawn.
   */
  protected readonly hasFooter = computed(() => {
    if (this.footerRowSlot()) return true;
    const columns = this.visibleColumns();
    if (columns.some((column) => column.footer !== undefined)) return true;
    if (!columns.some((column) => column.summary)) return false;
    if (!this.lazy()) return true;
    for (const cell of this.footerSummaries().values()) if (cell) return true;
    return false;
  });

  /** Summary rows below the groups (`groupBy` with `groupSummary`). */
  private readonly groupFooters = computed(
    () => !!this.groupBy() && (this.groupSummary() || !!this.groupFooterSlot()),
  );

  /** Summary cell of a column over rows. */
  private summaryOf(column: StarColumn<T>, rows: readonly T[]): StarSummaryCell | null {
    return summaryCell(
      column,
      rows,
      (row) => this.cellValue(row, column),
      this.text,
      this.locale(),
    );
  }

  /** Footer summary cells by field (columns with `summary` and without `footer`). */
  protected readonly footerSummaries = computed(() => {
    const cells = new Map<string, StarSummaryCell | null>();
    const columns = this.visibleColumns().filter(
      (column) => column.summary && column.footer === undefined,
    );
    // No summary column: the footer does not read the rows.
    if (!columns.length) return cells;
    const lazy = this.lazy();
    const supplied = this.summaries() ?? {};
    const rows = lazy ? [] : this.sorted();
    for (const column of columns) {
      cells.set(
        column.field,
        lazy
          ? suppliedSummaryCell(column, supplied[column.field], this.text, this.locale())
          : this.summaryOf(column, rows),
      );
    }
    return cells;
  });

  /** Summary cells of each group by group label, then by field (`groupSummary`). */
  protected readonly groupSummaries = computed(() => {
    const groups = new Map<string, Map<string, StarSummaryCell | null>>();
    if (!this.groupFooters()) return groups;
    const byGroup = new Map<string, T[]>();
    for (const row of this.lazy() ? this.pageRows() : this.sorted()) {
      const label = this.groupOf(row);
      const rows = byGroup.get(label);
      if (rows) rows.push(row);
      else byGroup.set(label, [row]);
    }
    const columns = this.visibleColumns().filter((column) => column.summary);
    for (const [label, rows] of byGroup) {
      groups.set(label, new Map(columns.map((c) => [c.field, this.summaryOf(c, rows)])));
    }
    return groups;
  });

  /** Rows can move while the table shows `value` in its own order. */
  private readonly rowOrderIsOwn = computed(
    () =>
      !this.lazy() &&
      !this.sorts().length &&
      !this.appliedGlobalFilter() &&
      !this.advancedPredicate() &&
      !this.activeFilters().length &&
      !this.groupBy(),
  );
  private restoredKey: string | null = null;

  /** New rows (`addRow`) at the top and at the bottom, outside sort and filter. */
  private readonly addedRows = computed(() => {
    const fresh = this.newRows();
    return {
      top: [
        ...fresh.filter((added) => added.position === 'top').map((added) => added.row),
        ...this.batch.addedTop(),
      ],
      bottom: [
        ...this.batch.addedBottom(),
        ...fresh.filter((added) => added.position === 'bottom').map((added) => added.row),
      ],
    };
  });

  /** Sorted rows with the new rows. */
  protected readonly withAdded = computed(() => {
    const { top, bottom } = this.addedRows();
    const rows = this.sorted();
    return top.length || bottom.length ? [...top, ...rows, ...bottom] : rows;
  });

  /** The loaded rows split into the pinned top rows, the other rows and the pinned bottom rows. */
  private readonly loadedPinSplit = computed(() =>
    splitPinnedRows(this.withAdded(), this.pinnedRows(), (row) => this.trackKey(row)),
  );
  /**
   * Lazy mode: the row object of each pinned key, so a pinned row stays when its page is not
   * loaded (the last object seen for it). A pure derivation from the previous value: the pinned
   * rows of the loaded page give the current objects, and keys that are no longer pinned are
   * dropped, so a later pin of the same key does not show an old object. Limit: an unpin and a
   * re-pin of the same key with no read in between (one tick) keep the old object, because the
   * derivation sees only the final pins.
   */
  private readonly pinnedObjects = linkedSignal<
    { readonly pins: StarRowPins; readonly loaded: readonly T[] },
    ReadonlyMap<unknown, T>
  >({
    source: () => {
      const split = this.loadedPinSplit();
      return { pins: this.pinnedRows(), loaded: [...split.top, ...split.bottom] };
    },
    computation: ({ pins, loaded }, previous) => {
      const objects = new Map<unknown, T>();
      for (const key of [...(pins.top ?? []), ...(pins.bottom ?? [])]) {
        if (previous?.value.has(key)) objects.set(key, previous.value.get(key) as T);
      }
      for (const row of loaded) objects.set(this.trackKey(row), row);
      return objects;
    },
  });
  /** The rows split into the pinned top rows, the paged rows and the pinned bottom rows. */
  protected readonly pinSplit = computed(() => {
    const split = this.loadedPinSplit();
    if (!this.lazy()) return split;
    const pins = this.pinnedRows();
    const objects = this.pinnedObjects();
    const keep = (keys: readonly unknown[] | undefined) =>
      (keys ?? []).flatMap((key) => (objects.has(key) ? [objects.get(key) as T] : []));
    return { top: keep(pins.top), rest: split.rest, bottom: keep(pins.bottom) };
  });
  protected readonly pinnedTop = computed(() => this.pinSplit().top);
  protected readonly pinnedBottom = computed(() => this.pinSplit().bottom);

  protected readonly total = computed(() => {
    const { top, bottom } = this.addedRows();
    const split = this.pinSplit();
    const pinned = this.lazy() ? 0 : split.top.length + split.bottom.length;
    return (
      (this.lazy() ? this.totalRecords() : this.filtered().length) +
      top.length +
      bottom.length -
      pinned
    );
  });

  protected readonly pageRows = computed(() => {
    const rows = this.pinSplit().rest;
    if (this.lazy() || !this.paginator()) return rows;
    return rows.slice(this.first(), this.first() + this.rows());
  });

  private readonly scrollTop = signal(0);
  private readonly viewportHeight = signal(0);
  protected readonly scroller = viewChild<ElementRef<HTMLElement>>('scroller');
  protected readonly body = viewChild<ElementRef<HTMLElement>>('body');
  /** The choice editor of the cell in edit (one cell at a time). */
  private readonly selectEditor = viewChild('selectEditor', { read: StarSelect });

  /**
   * Rows of different heights: on with `virtualRowHeights="variable"`, and with the features that
   * cannot have one fixed height (row expansion, groups, stacked layout).
   */
  protected readonly variableHeights = computed(
    () =>
      this.virtualScroll() &&
      (this.virtualRowHeights() === 'variable' ||
        this.expandable() ||
        !!this.groupBy() ||
        this.responsiveLayout() === 'stack'),
  );

  /** Header rows: the group rows, the column headings, and the filter row when there is one. */
  private readonly headerRows = computed(
    () => this.headerLayout().length + (this.hasColumnFilters() ? 1 : 0),
  );

  /** Rows of header cells: group rows (`columnGroups`), then the column headers. */
  protected readonly headerLayout = computed(() =>
    headerRows(this.renderedColumns(), this.groupPaths()),
  );
  /** `rowspan` of the cells that span all header rows (selection, expander, actions). */
  protected readonly headRowSpan = computed(() => {
    const rows = this.headerLayout().length;
    return rows > 1 ? rows : null;
  });
  /** Ids of the header cells and the `headers` of each body cell, with column groups only. */
  protected readonly headerIds = computed(() =>
    this.columnGroups().length ? headerAssociations(this.headerLayout(), this.radioName) : null,
  );
  protected readonly groupHeaderSlots = starSlotMap<StarColumnGroupHeaderContext>(
    this.slots,
    this,
    'columnGroupHeader',
  );

  protected groupHeaderSlot(header: string) {
    const slots = this.groupHeaderSlots();
    return slots.get(header) ?? slots.get('') ?? null;
  }

  /** A group header cell is pinned when all its columns are pinned on one side. */
  protected groupPinOf(columns: readonly StarColumn<T>[]): StarPinPlacement | null {
    return spanPlacement(columns.map((column) => this.pinOf(column)));
  }

  /** `aria-rowcount` with virtual scroll: header, body (headings, rows, detail rows) and footer. */
  protected readonly ariaRowCount = computed(() => {
    if (!this.virtualScroll()) return null;
    const body = this.layout()?.bodyRows ?? this.pageRows().length;
    const pinned = this.pinnedTop().length + this.pinnedBottom().length;
    return this.headerRows() + pinned + body + (this.hasFooter() ? 1 : 0);
  });

  /** Expanded row keys, for a fast look-up per row. */
  private readonly expandedSet = computed(() => new Set(this.expandedKeys()));

  /**
   * Measured heights by row key (`dataKey` value, else the row object). A row with its detail
   * row open has its own entry, so closing it again needs no new measure. Group headings use
   * their item key. The maps are not signals: `measured` counts their changes.
   */
  private readonly rowHeights = new Map<unknown, number>();
  private readonly expandedHeights = new Map<unknown, number>();
  /** Counts up when a measured height changes the height tree. */
  private readonly measured = signal(0);
  /** Counts up when the measured heights are no longer valid (the table width changed). */
  private readonly heightEpoch = signal(0);
  /** Top of the table body in the scroll area (below the sticky header), in pixels. */
  private readonly bodyOffset = signal(0);

  /** Items (group headings and rows) and their heights, with rows of different heights. */
  protected readonly layout = computed<VirtualLayout<T> | null>(() => {
    if (!this.variableHeights() || this.loading()) return null;
    const rows = this.pageRows();
    const grouped = !!this.groupBy();
    const footers = this.groupFooters();
    const collapsed = new Set(this.collapsedGroups());
    const expandable = this.expandable();
    const expanded = this.expandedSet();
    const estimate = Math.max(1, this.virtualRowHeight());
    this.heightEpoch();
    return untracked(() => {
      // Keys of rows that left the data would stay in the maps forever: drop them now and then.
      if (this.rowHeights.size + this.expandedHeights.size > 4 * rows.length + 1000) {
        this.rowHeights.clear();
        this.expandedHeights.clear();
      }
      return buildVirtualLayout(rows, {
        groupOf: grouped ? (row) => this.groupOf(row) : null,
        groupFooters: footers,
        isCollapsed: (label) => collapsed.has(label),
        isExpanded: (row) => expandable && expanded.has(this.trackKey(row)),
        keyOf: (row) => this.trackKey(row),
        heightOf: (item) => this.estimateOf(item, estimate),
      });
    });
  });

  /** Measured height of an item, else the estimate (a row with its detail: two rows). */
  private estimateOf(item: VirtualItem<T>, estimate: number): number {
    if (item.kind !== 'row') return this.rowHeights.get(item.key) ?? estimate;
    if (!item.expanded) return this.rowHeights.get(item.key) ?? estimate;
    return (
      this.expandedHeights.get(item.key) ?? (this.rowHeights.get(item.key) ?? estimate) + estimate
    );
  }

  /** Last layout and scroll offset of `variableWindow`, to keep the view on a layout change. */
  private anchorMemo: { layout: VirtualLayout<T>; rows: readonly T[]; top: number } | null = null;
  /** Scroll offset that the next render must apply (see `variableWindow`). */
  private pendingScroll: number | null = null;

  /** Rendered items with rows of different heights. */
  private readonly variableWindow = computed(() => {
    const layout = this.layout();
    if (!layout) return null;
    this.measured();
    const rows = this.pageRows();
    let top = Math.max(0, this.scrollTop() - this.bodyOffset());
    // The items changed but not the rows nor the scroll offset (a group closed, a row opened
    // from code, the width changed): keep the item at the top of the view where it was.
    const memo = this.anchorMemo;
    if (memo && memo.layout !== layout && memo.rows === rows && memo.top === top) {
      const anchor = anchorOf(memo.layout.tree, top);
      const key = anchor ? memo.layout.items[anchor.index]?.key : undefined;
      const index = anchor ? layout.indexOfKey.get(key) : undefined;
      if (anchor && index !== undefined) {
        const kept = layout.tree.offsetOf(index) + anchor.inside;
        if (Math.abs(kept - top) > 0.5) {
          top = kept;
          this.pendingScroll = kept + untracked(this.bodyOffset);
        }
      }
    }
    this.anchorMemo = { layout, rows, top };
    const viewport = this.viewportHeight() || VIRTUAL_FALLBACK_VIEWPORT;
    return { layout, ...variableRange(layout.tree, top, viewport, VIRTUAL_BUFFER_ROWS) };
  });

  /** Key of the row (or heading) that has the focus, kept rendered outside the window. */
  private readonly focusedKey = signal<{ readonly key: unknown } | null>(null);

  /** Index of the focused item in the virtual list, or -1. */
  private readonly focusedIndex = computed(() => {
    const focused = this.focusedKey();
    if (!focused || !this.virtualScroll()) return -1;
    const layout = this.layout();
    if (layout) return layout.indexOfKey.get(focused.key) ?? -1;
    return this.pageRows().findIndex((row) => Object.is(this.trackKey(row), focused.key));
  });

  /** The lines of the body: spacers, group headings and rows, in display order. */
  protected readonly bodyEntries = computed<readonly BodyEntry<T>[]>(() => {
    const rows = this.pageRows();
    if (!this.virtualScroll()) {
      const footers = this.groupFooters();
      const entries: BodyEntry<T>[] = [];
      const starts = this.groupStarts();
      rows.forEach((row, index) => {
        const group = starts.get(index);
        if (group) {
          entries.push({
            kind: 'group',
            key: groupKey(group.label),
            ...group,
            aria: null,
            item: null,
          });
        }
        entries.push({ kind: 'row', key: this.trackKey(row), row, index, aria: null, item: null });
        const label = footers ? this.groupOf(row) : null;
        const next = rows[index + 1];
        if (label !== null && (next === undefined || this.groupOf(next) !== label)) {
          const key = groupFooterKey(label);
          entries.push({ kind: 'groupFooter', key, label, aria: null, item: null });
        }
      });
      return entries;
    }
    // Pinned top rows come between the header rows and the body rows.
    const header = this.headerRows() + this.pinnedTop().length;
    const focused = this.focusedIndex();
    const variable = this.variableWindow();
    if (variable) {
      const { layout } = variable;
      return this.windowEntries(
        variable,
        focused,
        layout.tree.total,
        (i) => layout.tree.offsetOf(i),
        (i) => {
          const item = layout.items[i];
          const aria = header + item.aria + 1;
          if (item.kind === 'groupFooter') {
            return { kind: 'groupFooter', key: item.key, label: item.label, aria, item: i };
          }
          return item.kind === 'group'
            ? { kind: 'group', key: item.key, label: item.label, count: item.count, aria, item: i }
            : { kind: 'row', key: item.key, row: item.row, index: item.index, aria, item: i };
        },
      );
    }
    const height = Math.max(1, this.virtualRowHeight());
    const window = this.virtualWindow();
    return this.windowEntries(
      window,
      focused,
      rows.length * height,
      (i) => i * height,
      (i) => ({
        kind: 'row',
        key: this.trackKey(rows[i]),
        row: rows[i],
        index: i,
        aria: header + i + 1,
        item: i,
      }),
    );
  });

  /**
   * Entries of the window `[start, end)` and of the focused item outside it, with a spacer for
   * each gap, so the body keeps the full height.
   */
  private windowEntries(
    window: { readonly start: number; readonly end: number },
    focused: number,
    total: number,
    offsetOf: (index: number) => number,
    entryAt: (index: number) => BodyEntry<T>,
  ): BodyEntry<T>[] {
    const indexes: number[] = [];
    if (focused >= 0 && focused < window.start) indexes.push(focused);
    for (let i = window.start; i < window.end; i++) indexes.push(i);
    if (focused >= window.end) indexes.push(focused);
    const entries: BodyEntry<T>[] = [];
    let cursor = 0;
    let spacers = 0;
    const spacer = (height: number) => {
      if (height > 0.01) entries.push({ kind: 'spacer', key: `\u0000spacer${spacers++}`, height });
    };
    for (const index of indexes) {
      spacer(offsetOf(index) - offsetOf(cursor));
      entries.push(entryAt(index));
      cursor = index + 1;
    }
    if (indexes.length) spacer(total - offsetOf(cursor));
    return entries;
  }

  /** First rendered row and the heights of the rows left out before and after the window. */
  protected readonly virtualWindow = computed(() => {
    const count = this.pageRows().length;
    if (!this.virtualScroll() || this.loading() || this.variableHeights())
      return { start: 0, end: count, before: 0, after: 0 };
    const height = Math.max(1, this.virtualRowHeight());
    const viewport = this.viewportHeight() || VIRTUAL_FALLBACK_VIEWPORT;
    const visible = Math.ceil(viewport / height);
    const first = Math.min(Math.floor(this.scrollTop() / height), Math.max(0, count - visible));
    const start = Math.max(0, first - VIRTUAL_BUFFER_ROWS);
    const end = Math.min(count, first + visible + VIRTUAL_BUFFER_ROWS);
    return { start, end, before: start * height, after: (count - end) * height };
  });

  protected onScroll(event: Event): void {
    const viewport = event.target as HTMLElement;
    if (this.virtualColumns()) {
      // Right-to-left scroll offsets run below zero.
      this.scrollLeft.set(Math.abs(viewport.scrollLeft));
      this.viewportWidth.set(viewport.clientWidth);
    }
    if (!this.virtualScroll()) return;
    this.scrollTop.set(viewport.scrollTop);
    this.viewportHeight.set(viewport.clientHeight);
  }

  /** Rendered rows that the ResizeObserver watches (rows of different heights only). */
  private readonly observedRows = new Set<Element>();
  private rowObserver: ResizeObserver | null = null;

  /**
   * Measures the rendered items, stores their heights, and moves the scroll offset by the change
   * of the items above the first item in view, so the rows in view do not move (scroll
   * anchoring). Runs after a render and when the ResizeObserver reports a row size change.
   */
  private measureRendered(): void {
    const layout = untracked(this.layout);
    const scroller = this.scroller()?.nativeElement;
    const body = this.body()?.nativeElement;
    // A hidden table (display: none, a closed tab) has no layout: keep the heights it has.
    if (!layout || !scroller || !body || !scroller.isConnected || !scroller.clientHeight) return;
    if (this.pendingScroll !== null) {
      scroller.scrollTop = this.pendingScroll;
      this.pendingScroll = null;
    }
    const area = scroller.getBoundingClientRect();
    const offset =
      body.getBoundingClientRect().top - area.top - scroller.clientTop + scroller.scrollTop;
    const heights = new Map<number, number>();
    for (const row of Array.from(body.children) as HTMLElement[]) {
      const item = row.dataset['vi'];
      if (item === undefined) continue;
      heights.set(
        Number(item),
        (heights.get(Number(item)) ?? 0) + row.getBoundingClientRect().height,
      );
    }
    const { tree, items } = layout;
    const anchor = tree.indexAt(scroller.scrollTop - offset);
    const changes: HeightChange[] = [];
    for (const [index, height] of heights) {
      const item = items[index];
      if (!item || height <= 0) continue;
      const from = tree.get(index);
      if (Math.abs(height - from) < MEASURE_TOLERANCE) continue;
      tree.set(index, height);
      changes.push({ index, from, to: height });
      (item.kind === 'row' && item.expanded ? this.expandedHeights : this.rowHeights).set(
        item.key,
        height,
      );
    }
    const shift = anchorShift(changes, anchor);
    if (Math.abs(shift) >= 0.5) scroller.scrollTop += shift;
    this.bodyOffset.set(offset);
    this.viewportHeight.set(scroller.clientHeight);
    this.scrollTop.set(scroller.scrollTop);
    if (changes.length) this.measured.update((count) => count + 1);
    this.observeRows(body);
  }

  /** Watches the rendered rows and the body for size changes (content, fonts, images). */
  private observeRows(body: HTMLElement): void {
    if (typeof ResizeObserver === 'undefined') return;
    this.rowObserver ??= new ResizeObserver(() => this.measureRendered());
    const rows = new Set<Element>([
      body,
      ...Array.from(body.querySelectorAll(':scope > tr[data-vi]')),
    ]);
    for (const row of this.observedRows) {
      if (!rows.has(row)) {
        this.rowObserver.unobserve(row);
        this.observedRows.delete(row);
      }
    }
    for (const row of rows) {
      if (!this.observedRows.has(row)) {
        this.rowObserver.observe(row);
        this.observedRows.add(row);
      }
    }
  }

  /** Index in the virtual list of the item that holds an element, or -1. */
  private itemOf(element: Element | null): number {
    const row = element?.closest<HTMLElement>('tr[data-vi]');
    return row && this.body()?.nativeElement.contains(row) ? Number(row.dataset['vi']) : -1;
  }

  /** Key of an item of the virtual list. */
  private keyOfItem(index: number): unknown {
    const layout = this.layout();
    if (layout) return layout.items[index]?.key;
    const row = this.pageRows()[index];
    return row === undefined ? undefined : this.trackKey(row);
  }

  protected onBodyFocusIn(event: FocusEvent): void {
    if (!this.virtualScroll()) return;
    const index = this.itemOf(event.target as Element);
    if (index < 0) return;
    const key = this.keyOfItem(index);
    if (!Object.is(this.focusedKey()?.key, key)) this.focusedKey.set({ key });
    // Chromium and WebKit scroll a focused row into view; Firefox does not for a table row that
    // Tab reaches. Scroll it the least amount that shows it (nothing when it is in view already).
    this.revealElement(event.target as HTMLElement);
    // Render the rows around the focused element now, so the next Tab finds the next row.
    const scroller = this.scroller()?.nativeElement;
    if (scroller) {
      this.scrollTop.set(scroller.scrollTop);
      if (scroller.clientHeight) this.viewportHeight.set(scroller.clientHeight);
    }
  }

  protected onBodyFocusOut(event: FocusEvent): void {
    if (!this.virtualScroll()) return;
    const body = this.body()?.nativeElement;
    const next = event.relatedTarget as Node | null;
    if (!body || (next && body.contains(next))) return;
    // The focus left the body (not only the window of the browser): the row may leave the DOM.
    setTimeout(() => {
      if (!body.contains(this.document.activeElement)) this.focusedKey.set(null);
    });
  }

  /**
   * Tab and Shift + Tab from a row to a row that is not rendered (the focused row is kept
   * outside the window): scroll that row in, then focus its first (or last) control.
   */
  protected onBodyKeydown(event: KeyboardEvent): void {
    this.onUndoKey(event);
    if (event.key !== 'Tab' || !this.virtualScroll() || event.defaultPrevented || this.cellMode()) {
      return;
    }
    const body = this.body()?.nativeElement;
    const index = this.itemOf(event.target as Element);
    if (!body || index < 0) return;
    const step = event.shiftKey ? -1 : 1;
    const target = index + step;
    const count = this.layout()?.items.length ?? this.pageRows().length;
    if (target < 0 || target >= count || body.querySelector(`:scope > tr[data-vi="${target}"]`)) {
      return;
    }
    const own = this.focusablesOf(body, index);
    const position = own.indexOf(event.target as HTMLElement);
    if (position < 0 || (step === 1 ? position < own.length - 1 : position > 0)) return;
    event.preventDefault();
    this.revealItem(target);
    afterNextRender(
      () => {
        // The first row after (or before) the focused one that has a control.
        for (let i = target; i >= 0 && i < count; i += step) {
          const controls = this.focusablesOf(body, i);
          if (!body.querySelector(`:scope > tr[data-vi="${i}"]`)) break;
          if (controls.length) {
            (step === 1 ? controls[0] : controls[controls.length - 1]).focus();
            return;
          }
        }
      },
      { injector: this.injector },
    );
    // Render now, not at the next scheduled change detection: the row is rendered and focused
    // before this key event ends. On a slow device the next Tab can arrive before a scheduled
    // render, and it would then start from the old row, so one Tab would be lost or repeated.
    this.appRef.tick();
  }

  private focusablesOf(body: HTMLElement, index: number): HTMLElement[] {
    return Array.from(
      body.querySelectorAll<HTMLElement>(`:scope > tr[data-vi="${index}"]`),
    ).flatMap((row) => Array.from(row.querySelectorAll<HTMLElement>(FOCUSABLE)));
  }

  /** Scrolls an item of the virtual list to the middle of the view. */
  protected revealItem(index: number): void {
    const scroller = this.scroller()?.nativeElement;
    if (!scroller) return;
    const layout = this.layout();
    const offset = layout
      ? layout.tree.offsetOf(index)
      : index * Math.max(1, this.virtualRowHeight());
    scroller.scrollTop = Math.max(0, this.bodyOffset() + offset - scroller.clientHeight / 2);
    this.scrollTop.set(scroller.scrollTop);
    if (scroller.clientHeight) this.viewportHeight.set(scroller.clientHeight);
  }

  protected readonly skeletonRows = computed(() =>
    Array.from({ length: Math.min(this.rows(), 8) }, (_, i) => i),
  );
  protected readonly colspan = computed(
    () =>
      this.renderedColumns().length +
      (this.columnWindow().first ? 1 : 0) +
      (this.columnWindow().last ? 1 : 0) +
      (this.selectionCellMode() ? 1 : 0) +
      (this.expandable() ? 1 : 0) +
      (this.reorderableRows() ? 1 : 0) +
      (this.rowEditMode() ? 1 : 0),
  );

  constructor() {
    super();
    // Key mode: `selection` follows the keys and `value` (owner key changes, a lazy reload, an
    // edit that gives new row objects).
    effect(() => {
      if (!this.selectionKeys()) return;
      const rows = this.select.rowsOfKeys();
      untracked(() => {
        const current = this.selection();
        if (rows.length !== current.length || rows.some((row, i) => row !== current[i])) {
          this.selection.set(rows);
        }
      });
    });
    let editingBefore = new Set<unknown>();
    effect(() => {
      const editing = this.editingRowSet();
      const removed = [...editingBefore].filter((key) => !editing.has(key));
      editingBefore = editing;
      untracked(() => removed.forEach((key) => this.drafts.clear(key)));
    });
    // A new filter goes back to page 1. Lazy tables also load the first page on init.
    let firstFilter = true;
    // `filterDelay`: the global filter text applies after the delay (the first value at once).
    let firstGlobal = true;
    effect(() => {
      const query = this.globalFilter();
      const delay = this.filterDelay();
      untracked(() => {
        if (this.globalTimer !== null) clearTimeout(this.globalTimer);
        this.globalTimer = null;
        if (firstGlobal || delay <= 0) this.appliedGlobalFilter.set(query);
        else {
          this.globalTimer = setTimeout(() => {
            this.globalTimer = null;
            this.appliedGlobalFilter.set(query);
          }, delay);
        }
        firstGlobal = false;
      });
    });
    inject(DestroyRef).onDestroy(() => {
      if (this.globalTimer !== null) clearTimeout(this.globalTimer);
      this.filterTimers.forEach((timer) => clearTimeout(timer));
    });
    effect(() => {
      this.appliedGlobalFilter();
      this.advancedQuery();
      this.filters();
      untracked(() => {
        this.first.set(0);
        this.emitLazy();
        if (!firstFilter && !this.lazy()) {
          this.filter.emit({ filters: this.filters(), filteredValue: this.filtered() });
        }
        firstFilter = false;
      });
    });
    afterRenderEffect({ read: () => this.measureHeader() });
    // Pinned top rows stick below the sticky header: measure its height.
    afterRenderEffect({
      read: () => {
        if (!this.pinnedTop().length || !this.stickyHeader()) return;
        const head =
          this.scroller()?.nativeElement.querySelector<HTMLElement>(':scope > table > thead');
        const height = head ? head.getBoundingClientRect().height : 0;
        untracked(() => this.headHeight.set(height));
      },
    });
    // Rows of different heights: measure the rendered rows after each render of the body.
    afterRenderEffect(() => {
      this.bodyEntries();
      this.expandedKeys();
      if (this.variableHeights()) untracked(() => this.measureRendered());
    });
    const destroyRef = inject(DestroyRef);
    if (typeof ResizeObserver !== 'undefined') {
      let width: number | null = null;
      const observer = new ResizeObserver((entries) => {
        this.resized.update((count) => count + 1);
        // A new width wraps text differently (or stacks the rows): the measured heights are
        // estimates again. The rendered rows are measured again right away.
        const next = Math.round(entries[entries.length - 1].contentRect.width);
        if (width !== null && next !== width && untracked(this.variableHeights)) {
          this.rowHeights.clear();
          this.expandedHeights.clear();
          this.heightEpoch.update((count) => count + 1);
        }
        width = next;
      });
      observer.observe(this.host.nativeElement);
      destroyRef.onDestroy(() => observer.disconnect());
    }
    destroyRef.onDestroy(() => this.rowObserver?.disconnect());
    if (isDevMode()) {
      effect(() => {
        if (this.virtualScroll() && !this.scrollHeight()) {
          console.warn(
            'star-table: virtualScroll needs scrollHeight. Without it the table does not scroll inside its own area, and rows after the first window are not rendered.',
          );
        }
        if (this.rowGroupMode() === 'rowspan' && this.virtualScroll()) {
          console.warn(
            'star-table: rowGroupMode="rowspan" does not work with virtualScroll; the table shows group heading rows.',
          );
        }
        if (this.virtualRowHeights() === 'variable' && !this.virtualScroll()) {
          console.warn('star-table: virtualRowHeights has no effect without virtualScroll.');
        }
        if (this.rowSlot() && this.virtualColumns()) {
          console.warn(
            'star-table: a starRow template does not support virtualColumns; its cells do not line up with the header. Use the built-in cells (starCell) with virtualColumns.',
          );
        }
      });
    }
    // Saved state: restore once per key, then save every change.
    effect(() => {
      const key = this.stateKey();
      if (!key) return;
      if (this.restoredKey !== key) {
        this.restoredKey = key;
        untracked(() => this.restoreState(key));
      }
      const state: StarTableState = {
        sortField: this.sortField(),
        sortOrder: this.sortOrder(),
        sortMeta: this.sortMeta(),
        filters: this.filters(),
        columnOrder: this.columnOrder(),
        hiddenColumns: this.hiddenColumns(),
        columnWidths: this.columnWidths(),
        pinnedColumns: this.pinnedColumns(),
        rows: this.rows(),
        collapsedGroups: this.collapsedGroups(),
      };
      try {
        this.storage()?.setItem(key, JSON.stringify(state));
      } catch {
        // Storage can be full or blocked: the table then works without saved state.
      }
    });
  }

  private storage(): Storage | null {
    const view = this.document.defaultView;
    try {
      return (
        (this.stateStorage() === 'session' ? view?.sessionStorage : view?.localStorage) ?? null
      );
    } catch {
      return null;
    }
  }

  private restoreState(key: string): void {
    let state: StarTableState;
    try {
      state = JSON.parse(this.storage()?.getItem(key) ?? 'null') as StarTableState;
    } catch {
      return;
    }
    if (!state || typeof state !== 'object') return;
    if (state.sortField !== undefined) this.sortField.set(state.sortField);
    if (state.sortOrder === 1 || state.sortOrder === -1) this.sortOrder.set(state.sortOrder);
    if (Array.isArray(state.sortMeta)) this.sortMeta.set(state.sortMeta);
    if (state.filters && typeof state.filters === 'object') {
      this.cancelFilterTimers();
      this.filters.set(state.filters);
    }
    if (Array.isArray(state.columnOrder)) this.columnOrder.set(state.columnOrder);
    if (Array.isArray(state.hiddenColumns)) this.hiddenColumns.set(state.hiddenColumns);
    if (state.columnWidths && typeof state.columnWidths === 'object') {
      this.columnWidths.set(state.columnWidths);
    }
    if (state.pinnedColumns && typeof state.pinnedColumns === 'object') {
      this.pinnedColumns.set(state.pinnedColumns);
    }
    if (typeof state.rows === 'number' && state.rows > 0) this.rows.set(state.rows);
    if (Array.isArray(state.collapsedGroups)) this.collapsedGroups.set(state.collapsedGroups);
  }

  /** Removes the saved state of this table (`stateKey`). The current view does not change. */
  clearState(): void {
    const key = this.stateKey();
    if (key) this.storage()?.removeItem(key);
  }

  protected groupOf(row: T): string {
    const key = this.groupBy();
    const group = key ? ɵreadOption(row, key) : null;
    return group === null || group === undefined ? '' : String(group);
  }

  /** The summary row of a group is hidden: its group is closed (not in rowspan mode). */
  protected isGroupFooterHidden(label: string): boolean {
    return !this.rowSpanMode() && this.isGroupCollapsed(label);
  }

  protected isGroupCollapsed(label: string): boolean {
    return this.collapsedGroups().includes(label);
  }

  protected isRowCollapsed(row: T): boolean {
    if (this.rowSpanMode()) return false;
    // A pinned row shows in its pinned part also when its group is closed.
    if (this.pinnedTop().length + this.pinnedBottom().length && this.rowPinOf(row)) return false;
    return !!this.groupBy() && this.isGroupCollapsed(this.groupOf(row));
  }

  protected toggleGroup(label: string): void {
    this.collapsedGroups.update((groups) =>
      groups.includes(label) ? groups.filter((group) => group !== label) : [...groups, label],
    );
  }

  protected footerText(column: StarColumn<T>): string {
    const footer = column.footer;
    if (footer === undefined) return '';
    return typeof footer === 'function' ? footer(this.sorted()) : footer;
  }

  protected canMoveRow(row: T, step: 1 | -1): boolean {
    if (!this.rowOrderIsOwn()) return false;
    const from = this.value().indexOf(row);
    // A new row (`addRow`) is not in `value` yet: it cannot move.
    if (from < 0) return false;
    const to = from + step;
    return to >= 0 && to < this.value().length;
  }

  protected moveRow(row: T, step: 1 | -1): void {
    if (!this.canMoveRow(row, step)) return;
    const from = this.value().indexOf(row);
    this.rowReorder.emit({ row, from, to: from + step });
  }

  protected trackKey(row: T): unknown {
    const key = ɵreadOption(row, this.dataKey());
    // A new row (`addRow`) can have no key yet: its object is the key.
    return key === null || key === undefined ? row : key;
  }

  protected cellTemplate(field: string): TemplateRef<StarCellContext<T>> | null {
    return this.cellTemplates().find((t) => t.starCell() === field)?.template ?? null;
  }

  /** Cell value, or the pending value of `batchEdit`. */
  protected cellValue(row: T, column: StarColumn<T>): unknown {
    const pending = this.batch.pending(row, column.field);
    return pending ? pending.value : this.rawValue(row, column);
  }

  /** Cell value in the row (`value`), without pending changes. */
  protected rawValue(row: T, column: StarColumn<T>): unknown {
    return column.value
      ? column.value(row)
      : (row as Record<string, unknown> | null)?.[column.field];
  }

  protected cellText(row: T, column: StarColumn<T>): string {
    const pending = column.format ? this.batch.pending(row, column.field) : null;
    if (pending) return column.format!({ ...row, [column.field]: pending.value } as T);
    if (column.format) return column.format(row);
    const value = this.cellValue(row, column);
    return value === null || value === undefined ? '' : String(value);
  }

  protected isHidden(column: StarColumn<T>): boolean {
    return this.hiddenColumns().includes(column.field);
  }

  /** A column can hide unless it is locked or it is the last visible column. */
  protected canHide(column: StarColumn<T>): boolean {
    if (column.hideable === false) return false;
    return this.isHidden(column) || this.visibleColumns().length > 1;
  }

  protected setColumnVisible(column: StarColumn<T>, visible: boolean): void {
    this.hiddenColumns.update((hidden) =>
      visible ? hidden.filter((field) => field !== column.field) : [...hidden, column.field],
    );
  }

  /**
   * Moves a column to the place of another column. A pinned column moves within its side only,
   * and a column of a group within its group: a move to a column of another side or group does
   * nothing.
   */
  moveColumn(field: string, targetField: string): void {
    if (!this.canMoveTo(field, targetField)) return;
    const fields = this.orderedColumns().map((column) => column.field);
    const from = fields.indexOf(field);
    const to = fields.indexOf(targetField);
    fields.splice(to, 0, ...fields.splice(from, 1));
    this.columnOrder.set(fields);
  }

  /** A column can take the place of another column: both exist, and they have the same pin side. */
  private canMoveTo(field: string, targetField: string): boolean {
    const columns = this.orderedColumns();
    const from = columns.find((column) => column.field === field);
    const to = columns.find((column) => column.field === targetField);
    const paths = this.groupPaths();
    return (
      !!from &&
      !!to &&
      from !== to &&
      this.sideOf(from) === this.sideOf(to) &&
      parentGroupOf(field, paths) === parentGroupOf(targetField, paths)
    );
  }

  /** The neighbour column in the panel list, when the column can take its place. */
  protected canMoveBy(column: StarColumn<T>, delta: 1 | -1): boolean {
    const columns = this.orderedColumns();
    const target = columns[columns.indexOf(column) + delta];
    return !!target && this.canMoveTo(column.field, target.field);
  }

  protected moveColumnBy(column: StarColumn<T>, delta: 1 | -1): void {
    const columns = this.orderedColumns();
    const target = columns[columns.indexOf(column) + delta];
    if (!target || !this.canMoveBy(column, delta)) return;
    this.moveColumn(column.field, target.field);
    // The list in the Columns panel moves the button in the DOM, which drops the focus (and a
    // button at the end of the list becomes disabled). Keep the focus in the panel: on the same
    // button, or on the one for the other direction when that one is now disabled.
    this.focusPanel([this.moveKey(column, delta), this.moveKey(column, delta === 1 ? -1 : 1)]);
  }

  /** Identifies a move or pin button of the Columns panel, for `focusPanel`. */
  protected moveKey(column: StarColumn<T>, action: 1 | -1 | string): string {
    return `${this.radioName}|${column.field}|${action}`;
  }

  /** Focuses the first enabled panel button of `keys` after the next render. */
  private focusPanel(keys: readonly string[]): void {
    afterNextRender(
      () => {
        // The panel is in the overlay container, not inside the table element.
        for (const key of keys) {
          const escaped = CSS.escape(key);
          const button = this.document.querySelector<HTMLButtonElement>(
            `[data-move="${escaped}"], [data-pin="${escaped}"]`,
          );
          if (button && !button.disabled) {
            button.focus();
            return;
          }
        }
      },
      { injector: this.injector },
    );
  }

  protected onDragStart(column: StarColumn<T>, event: DragEvent): void {
    if (this.resizing || !this.reorderableColumns()) {
      event.preventDefault();
      return;
    }
    this.dragField.set(column.field);
    event.dataTransfer?.setData('text/plain', column.field);
    if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move';
  }

  protected onDragOver(column: StarColumn<T>, event: DragEvent): void {
    const field = this.dragField();
    if (!field || !this.canMoveTo(field, column.field)) return;
    event.preventDefault();
    this.dropField.set(column.field);
  }

  protected onDrop(column: StarColumn<T>, event: DragEvent): void {
    const field = this.dragField();
    if (!field) return;
    event.preventDefault();
    this.moveColumn(field, column.field);
    this.endDrag();
  }

  protected endDrag(): void {
    this.dragField.set(null);
    this.dropField.set(null);
  }

  protected widthOf(column: StarColumn<T>): string | null {
    return this.resizedWidth(column) ?? column.width ?? null;
  }

  protected resizedWidth(column: StarColumn<T>): string | null {
    if (this.virtualColumns()) return `${this.columnPixels(column)}px`;
    const width = this.columnWidths()[column.field];
    return width ? `${width}px` : null;
  }

  /** Rendered widths of the header cells (pinned or resizable tables only). */
  protected readonly headerWidths = signal<StarHeaderWidths>(NO_WIDTHS);
  /** The scroll area has content outside its box, so it must take the focus to scroll by key. */
  protected readonly scrollable = signal(false);
  protected readonly minColumnWidth = ɵSTAR_MIN_COLUMN_WIDTH;

  /** `aria-valuenow` of a resize handle: the width of the column in pixels. */
  protected resizeNow(column: StarColumn<T>): number | null {
    const width = this.columnWidths()[column.field] ?? this.headerWidths().columns[column.field];
    return width === undefined ? null : Math.round(width);
  }

  protected resizeMax(column: StarColumn<T>): number {
    return ɵstarResizeMax(this.resizeNow(column));
  }
  /** Counts up when the table element changes size, so the pinned columns are measured again. */
  private readonly resized = signal(0);

  /** Measures the header cells after a render that can change their width. */
  private measureHeader(): void {
    // Read what can change a width, so the effect runs again when it does.
    this.columnWidths();
    this.value();
    this.size();
    this.resized();
    const scroller = this.scroller()?.nativeElement;
    if (scroller) {
      this.scrollable.set(
        scroller.scrollWidth > scroller.clientWidth + 1 ||
          scroller.scrollHeight > scroller.clientHeight + 1,
      );
    }
    if (scroller && this.virtualColumns() && scroller.clientWidth) {
      this.viewportWidth.set(scroller.clientWidth);
    }
    const sides = this.pinnedSides();
    if (!sides.start && !sides.end && !this.resizableColumns() && !this.virtualColumns()) return;
    const next = measureHeaderCells(this.host.nativeElement);
    if (!sameHeaderWidths(next, untracked(this.headerWidths))) this.headerWidths.set(next);
  }

  /** Pin side of a column. */
  protected sideOf(column: StarColumn<T>): StarPinSide | null {
    return pinSideOf(column, this.pinnedColumns());
  }

  /** The visible columns have start pins, end pins. */
  protected readonly pinnedSides = computed(() => {
    const columns = this.visibleColumns();
    return {
      start: columns.some((column) => this.sideOf(column) === 'start'),
      end: columns.some((column) => this.sideOf(column) === 'end'),
    };
  });

  /** Sticky placement of each pinned visible column, by field. */
  private readonly pinPlacements = computed(() => {
    const widths = this.headerWidths();
    return pinPlacements(
      this.visibleColumns(),
      (column) => this.sideOf(column),
      widths.columns,
      (column) => this.widthOf(column),
      widths,
    );
  });

  protected readonly scrollLeft = signal(0);
  protected readonly viewportWidth = signal(0);

  /** Width in pixels of a column with `virtualColumns`. */
  protected columnPixels(column: StarColumn<T>): number {
    return (
      this.columnWidths()[column.field] ??
      cssPixels(column.width) ??
      Math.max(ɵSTAR_MIN_COLUMN_WIDTH, this.virtualColumnWidth())
    );
  }

  /** The rendered columns and the spacers (`virtualColumns`); all visible columns without it. */
  protected readonly columnWindow = computed<StarColumnWindow<StarColumn<T>>>(
    () => {
      const columns = this.visibleColumns();
      if (!this.virtualColumns()) return { columns, first: null, last: null, before: 0, after: 0 };
      const widths = this.headerWidths();
      return columnWindow({
        columns,
        isPinned: (column) => !!this.sideOf(column),
        widthOf: (column) => this.columnPixels(column),
        scroll: this.scrollLeft(),
        viewport: this.viewportWidth() || COLUMN_FALLBACK_VIEWPORT,
        fixed: widths.start + widths.end,
      });
    },
    // A scroll inside the same range keeps the window: nothing renders again.
    { equal: sameWindow },
  );

  protected readonly renderedColumns = computed(() => this.columnWindow().columns);

  /** Position of each visible column among all cells of a row, by field (`virtualColumns`). */
  private readonly colIndexes = computed(() => {
    if (!this.virtualColumns()) return null;
    const lead =
      (this.reorderableRows() ? 1 : 0) +
      (this.expandable() ? 1 : 0) +
      (this.selectionCellMode() ? 1 : 0);
    return new Map(this.visibleColumns().map((column, index) => [column.field, lead + index + 1]));
  });

  /** `aria-colcount` with `virtualColumns`: all columns, rendered or not. */
  protected readonly ariaColCount = computed(() => {
    const indexes = this.colIndexes();
    if (!indexes) return null;
    const lead = this.colspan() - this.renderedColumns().length - (this.rowEditMode() ? 1 : 0);
    const spacers = (this.columnWindow().first ? 1 : 0) + (this.columnWindow().last ? 1 : 0);
    return lead - spacers + this.visibleColumns().length + (this.rowEditMode() ? 1 : 0);
  });

  protected colIndex(column: StarColumn<T>): number | null {
    return this.colIndexes()?.get(column.field) ?? null;
  }

  /** The header cell holds `column` as its first (or last) column. */
  protected cellHas(
    cell: StarHeaderCell<StarColumn<T>>,
    column: StarColumn<T> | null,
    end: 'first' | 'last',
  ): boolean {
    if (!column) return false;
    if (cell.kind === 'column') return cell.column === column;
    return cell.columns[end === 'first' ? 0 : cell.columns.length - 1] === column;
  }

  protected pinOf(column: StarColumn<T>): StarPinPlacement | null {
    return this.pinPlacements().get(column.field) ?? null;
  }

  protected readonly pinActions = PIN_ACTIONS;

  /**
   * Pins a column to the inline start or end, or unpins it (`null`), and emits `columnPin`.
   * Ignite UI `pinColumn` / `unpinColumn`, AG Grid `setColumnsPinned`.
   */
  // ---------------------------------------------------------------- row pinning

  /** Edge where a row is pinned, or `null`. */
  protected rowPinOf(row: T): StarRowPinSide | null {
    return rowPinSide(this.pinnedRows(), this.trackKey(row));
  }

  /**
   * Pins a row at the `top` or the `bottom` of the body (`pinnedRows`), after the rows pinned
   * there before, and emits `rowPin`. Ignite UI `pinRow`.
   */
  pinRow(row: T, side: StarRowPinSide): void {
    if (this.rowPinOf(row) === side) return;
    // Lazy mode: remember the object now, before the page can change. The next value of
    // `pinnedObjects` keeps it while the key stays pinned.
    if (this.lazy())
      this.pinnedObjects.update((objects) => new Map(objects).set(this.trackKey(row), row));
    this.pinnedRows.set(withRowPin(this.pinnedRows(), this.trackKey(row), side));
    this.rowPin.emit({ row, side });
  }

  /** Unpins a row (`pinnedRows`) and emits `rowPin` with `side: null`. Ignite UI `unpinRow`. */
  unpinRow(row: T): void {
    if (!this.rowPinOf(row)) return;
    this.pinnedRows.set(withRowPin(this.pinnedRows(), this.trackKey(row), null));
    this.rowPin.emit({ row, side: null });
  }

  // ---------------------------------------------------------------- custom rows (`starRow`)

  /** Context of the `starRow` slot for a row (`index` is `-1` for a pinned row). */
  protected rowSlotContext(row: T, index: number): StarRowSlotContext<T> {
    return {
      $implicit: row,
      row,
      index,
      columns: this.renderedColumns(),
      selected: this.isSelected(row),
      expanded: this.expandable() && this.isExpanded(row),
      editing: this.isRowInEdit(row),
      pinned: this.rowPinOf(row),
    };
  }

  /** Grid attributes of a `starTableCell`. Internal (`ɵSTAR_TABLE_CELL_HOST`). */
  ɵcellState(row: unknown, field: string): ɵStarTableCellState {
    const item = row as T;
    const column = this.visibleColumns().find((candidate) => candidate.field === field);
    const keys = this.cellKeys();
    if (!column) {
      return {
        field: keys ? field : null,
        tabindex: null,
        colindex: null,
        selected: null,
        columnSelected: false,
        label: null,
      };
    }
    return {
      field: keys ? field : null,
      tabindex: this.cellTabIndex(item, column),
      colindex: this.colIndex(column),
      selected:
        this.cellMode() && this.cellSelectionMode() ? this.isCellSelected(item, column) : null,
      columnSelected: this.isColumnSelected(column),
      label: column.header,
      pin: this.pinOf(column),
    };
  }

  /** Context of the `starFooterRow` slot. */
  protected readonly footerRowContext = computed<StarFooterRowContext<T>>(() => {
    const columns = this.renderedColumns();
    return { $implicit: columns, columns, rows: this.lazy() ? this.pageRows() : this.sorted() };
  });

  /** Rows of each group by label, for the `starGroupFooter` slot. */
  private readonly groupRows = computed(() => {
    const groups = new Map<string, T[]>();
    if (!this.groupFooterSlot()) return groups;
    // Pinned rows show in their own part, not in their group.
    for (const row of this.lazy() ? this.pageRows() : this.pinSplit().rest) {
      const label = this.groupOf(row);
      const rows = groups.get(label);
      if (rows) rows.push(row);
      else groups.set(label, [row]);
    }
    return groups;
  });

  /** Context of the `starGroupFooter` slot for a group. */
  protected groupFooterContext(label: string): StarGroupFooterContext<T> {
    return {
      $implicit: label,
      rows: this.groupRows().get(label) ?? [],
      columns: this.renderedColumns(),
    };
  }

  // ---------------------------------------------------------------- column selection

  /** Column selected last without Shift: the fixed end of a Shift range. */
  private columnAnchor: string | null = null;

  /** `selectionMode="column"`. */
  protected readonly columnSelectionMode = computed(() => this.selectionMode() === 'column');

  private readonly selectedColumnSet = computed(() =>
    this.columnSelectionMode() ? new Set(this.columnSelection()) : new Set<string>(),
  );

  /** The column is in `columnSelection` (with `selectionMode="column"`). */
  protected isColumnSelected(column: StarColumn<T>): boolean {
    return this.selectedColumnSet().has(column.field);
  }

  /**
   * A click on the select button (or the header cell) of a column: selects only it, Ctrl / Cmd
   * adds or removes it, Shift selects from the last clicked column.
   */
  protected onColumnSelect(column: StarColumn<T>, event: MouseEvent): void {
    if (!this.columnSelectionMode()) return;
    const fields = this.visibleColumns().map((item) => item.field);
    const next = nextColumnSelection(
      this.columnSelection(),
      fields,
      column.field,
      this.columnAnchor,
      { shift: event.shiftKey, toggle: event.ctrlKey || event.metaKey },
    );
    if (!event.shiftKey) this.columnAnchor = column.field;
    this.columnSelection.set(next);
  }

  // ---------------------------------------------------------------- advanced filter

  /** The advanced filter dialog is open. */
  protected readonly advancedOpen = signal(false);
  /** The rules in the dialog, before Apply. */
  protected readonly advancedDraft = signal<StarQueryGroup>({ operator: 'and', rules: [] });

  /**
   * The query builder component, loaded the first time the dialog opens: the table route does
   * not carry it (and its date picker and number field) until the advanced filter is used.
   */
  private readonly queryBuilderType = signal<Type<StarQueryBuilder> | null>(null);
  private readonly pendingTasks = inject(PendingTasks);
  private readonly queryBuilderHost = viewChild('queryBuilderHost', { read: ViewContainerRef });

  protected async openAdvanced(): Promise<void> {
    if (!this.queryBuilderType()) {
      try {
        await this.pendingTasks.run(async () => {
          const { StarQueryBuilder } = await import('@star-ng/ui/query-builder');
          this.queryBuilderType.set(StarQueryBuilder);
        });
      } catch (error) {
        // The chunk did not load (offline, stale deploy): keep the dialog closed.
        this.advancedOpen.set(false);
        if (isDevMode()) {
          console.error('star-table: the advanced filter could not load the query builder.', error);
        }
        return;
      }
    }
    this.advancedDraft.set(this.advancedQuery());
    this.advancedOpen.set(true);
  }

  /**
   * Creates the query builder in the open dialog with the bindings `[fields]="queryFields()"`
   * and `[(value)]="advancedDraft"` (Angular `inputBinding` and `twoWayBinding`).
   */
  private readonly renderQueryBuilder = effect(() => {
    const host = this.queryBuilderHost();
    const builder = this.queryBuilderType();
    if (!host || !builder) return;
    untracked(() => {
      host.clear();
      const ref = host.createComponent(builder, {
        bindings: [
          inputBinding('fields', this.queryFields),
          twoWayBinding('value', this.advancedDraft),
        ],
      });
      // The dialog took its focus before the builder existed (a footer button). Move it in.
      afterNextRender(
        () => {
          const focusable = (ref.location.nativeElement as HTMLElement).querySelector<HTMLElement>(
            'input:not([disabled]), select:not([disabled]), textarea:not([disabled]), button:not([disabled]), [tabindex]:not([tabindex="-1"])',
          );
          focusable?.focus();
        },
        { injector: this.injector },
      );
    });
  });

  protected applyAdvanced(): void {
    this.advancedQuery.set(this.advancedDraft());
    this.advancedOpen.set(false);
  }

  protected clearAdvanced(): void {
    const empty: StarQueryGroup = { operator: 'and', rules: [] };
    this.advancedDraft.set(empty);
    this.advancedQuery.set(empty);
    this.advancedOpen.set(false);
  }

  /** The advanced filter has rules. */
  protected readonly advancedActive = computed(() => this.advancedQuery().rules.length > 0);

  pinColumn(field: string, side: StarPinSide | null): void {
    const column = this.columns().find((item) => item.field === field);
    if (!column || this.sideOf(column) === side) return;
    this.pinnedColumns.update((pins) => ({ ...pins, [field]: side }));
    this.columnPin.emit({ field, side });
  }

  /** A pin button of the Columns panel. The list moves the item: keep the focus on the button. */
  protected pinFromPanel(column: StarColumn<T>, side: StarPinSide | null): void {
    const current = this.sideOf(column);
    if (side === null && !current) return;
    // A pressed pin button is a toggle: the second click unpins the column.
    this.pinColumn(column.field, side !== null && side === current ? null : side);
    this.focusPanel([this.moveKey(column, side ?? 'unpin')]);
  }

  private setWidth(column: StarColumn<T>, width: number): void {
    const next = ɵstarClampColumnWidth(width);
    this.columnWidths.update((widths) => ({ ...widths, [column.field]: next }));
  }

  protected startResize(column: StarColumn<T>, event: PointerEvent): void {
    const started = ɵstarStartColumnResize(
      event,
      (width) => this.setWidth(column, width),
      () => (this.resizing = false),
    );
    if (started) this.resizing = true;
  }

  protected onResizeKey(column: StarColumn<T>, event: KeyboardEvent): void {
    const width = ɵstarResizeByKey(event, this.columnWidths()[column.field]);
    if (width !== null) this.setWidth(column, width);
  }

  protected editKey(row: T, column: StarColumn<T>): string {
    return `${this.rowKeyText(row)}|${column.field}`;
  }

  /** DOM ids of rows whose key is an object (no `dataKey`, or a new row without a key). */
  private readonly objectIds = new WeakMap<object, number>();
  private nextObjectId = 0;

  /**
   * Row key as text, for the `data-*` attributes that find the edit controls of a row. A text or
   * number key is used as is; an object key gets its own number, so two rows never share it.
   */
  protected rowKeyText(row: T): string {
    const key = this.trackKey(row);
    if ((typeof key !== 'object' && typeof key !== 'function') || key === null) return String(key);
    let id = this.objectIds.get(key);
    if (id === undefined) {
      id = ++this.nextObjectId;
      this.objectIds.set(key, id);
    }
    return `star-row-${id}`;
  }

  protected isEditable(row: T, column: StarColumn<T>): boolean {
    if (this.batch.isDeleted(row)) return false;
    return typeof column.editable === 'function' ? column.editable(row) : !!column.editable;
  }

  protected isEditing(row: T, column: StarColumn<T>): boolean {
    return this.editing() === this.editKey(row, column);
  }

  /** Text in the editor: the raw value, so a formatted cell (date, currency) edits its data. */
  protected editText(row: T, column: StarColumn<T>): string {
    return ɵstarEditText(this.cellValue(row, column));
  }

  /**
   * The user typed in an editor: keep the raw text (what the editor shows) and the parsed value
   * (what validation and Save use), so its error shows at once. Text that is not a number (or
   * `validity.badInput`) gives `NaN`, which shows a message and blocks Save.
   */
  protected setDraft(
    row: T,
    column: StarColumn<T>,
    editor: HTMLInputElement | HTMLSelectElement,
  ): void {
    const key = this.trackKey(row);
    const value = editor.validity?.badInput
      ? Number.NaN
      : parseEditorText(column.editor, editor.value);
    this.drafts.set(key, column.field, value);
    this.drafts.setText(key, column.field, editor.value);
  }

  /** Editor value: the draft, else the cell value. */
  private draftValue(row: T, column: StarColumn<T>): unknown {
    const key = this.trackKey(row);
    return this.drafts.has(key, column.field)
      ? this.drafts.get(key, column.field)
      : this.cellValue(row, column);
  }

  /**
   * Editor text in row edit: the raw text the user typed, as typed ("-0", "1e2", "abc"). The bound
   * value is what the editor already shows, so the table never writes over the user's typing, and
   * an editor that is rendered again (page change, virtual scroll, a column shown again, undo)
   * shows the same text. A field the user has not typed in shows the current cell value, so it
   * follows a batch undo, redo or discard. Validation and Save use the parsed value (`draftValue`).
   */
  protected draftText(row: T, column: StarColumn<T>): string {
    return this.drafts.text(this.trackKey(row), column.field) ?? this.editText(row, column);
  }

  /** Validators get the row with the editor values, so a rule can compare fields. */
  private errorOf(row: T, column: StarColumn<T>, value: unknown): string | null {
    const draft = this.drafts.values(this.trackKey(row));
    return starCellError(column, value, draft ? ({ ...row, ...draft } as T) : row, this.text);
  }

  /** Message of an editor, once the user changed it or tried to save. */
  protected editorError(row: T, column: StarColumn<T>): string | null {
    if (!this.drafts.shown(this.trackKey(row), column.field)) return null;
    return this.errorOf(row, column, this.draftValue(row, column));
  }

  protected errorId(index: number, column: StarColumn<T>): string {
    return `${this.radioName}-error-${index}-${this.visibleColumns().indexOf(column)}`;
  }

  /** The cell has a pending change (`batchEdit`). */
  protected isChanged(row: T, column: StarColumn<T>): boolean {
    return !!this.batch.pending(row, column.field);
  }

  /** The classes of `rowTone` and `rowClass` for a body row; null without the inputs. */
  protected rowClasses(row: T, index: number): string[] | null {
    const tone = this.rowTone();
    const extra = this.rowClass();
    if (!tone && !extra) return null;
    return starRowClasses(tone?.(row), extra?.(row, index < 0 ? -1 : index));
  }

  /** The row is deleted in the pending change set (`batchEdit`). */
  protected isDeleted(row: T): boolean {
    return this.batch.isDeleted(row);
  }

  protected startEdit(row: T, column: StarColumn<T>): void {
    this.drafts.clear(this.trackKey(row));
    this.editing.set(this.editKey(row, column));
    this.editInit.emit({ row, field: column.field });
    if (column.editor !== 'select') {
      this.focusAfterRender('.star-table__editor', true);
      return;
    }
    // A choice editor opens its list at once, with the focus on the field.
    afterNextRender(
      () => {
        const editor = this.selectEditor();
        editor?.focus();
        editor?.openPanel();
      },
      { injector: this.injector },
    );
  }

  /**
   * The list of a choice editor closed. A choice has already committed (and closed the editor);
   * else the edit ends without a change. The focus goes back to the cell only when it is still
   * on the editor, so Tab or a click elsewhere keeps the focus where the user moved it.
   */
  protected onEditorClosed(row: T, column: StarColumn<T>): void {
    if (!this.isEditing(row, column)) return;
    this.editCancel.emit({ row, field: column.field });
    const editor = this.host.nativeElement.querySelector('.star-table__editor');
    const focused = this.document.activeElement;
    if (editor && focused && editor.contains(focused)) this.closeEditor(row, column);
    else this.endCellEdit(row);
  }

  protected commitEdit(row: T, column: StarColumn<T>, text: string, badInput = false): void {
    // Enter removes the editor, which also fires `blur`: only the first event commits.
    if (!this.isEditing(row, column)) return;
    const previous = this.rawValue(row, column);
    // Text that is not a number: the browser gives '' (`validity.badInput`). The value is NaN,
    // which fails validation: the editor stays open with its message.
    const value = badInput ? Number.NaN : parseEditorText(column.editor, text);
    const error = this.errorOf(row, column, value);
    if (error) {
      // A text or number editor stays open with its message; the value is not saved.
      const key = this.trackKey(row);
      this.drafts.set(key, column.field, value);
      this.drafts.attempt(key);
      this.announce(error);
      if (column.editor === 'select') this.closeEditor(row, column);
      return;
    }
    this.closeEditor(row, column);
    if (this.batchEdit()) {
      this.batch.change(row, [{ field: column.field, value, original: previous }]);
      return;
    }
    if (ɵstarUnchangedEdit(value, previous)) return;
    this.cellEdit.emit({ row, field: column.field, value, previous });
  }

  protected cancelEdit(event: Event, row: T, column: StarColumn<T>): void {
    event.stopPropagation();
    const key = this.editing();
    this.endCellEdit(row);
    this.editCancel.emit({ row, field: column.field });
    if (key) this.focusAfterRender(`[data-edit="${CSS.escape(key)}"]`);
  }

  private endCellEdit(row: T): void {
    this.editing.set(null);
    this.drafts.clear(this.trackKey(row));
  }

  private closeEditor(row: T, column: StarColumn<T>): void {
    const key = this.editKey(row, column);
    this.endCellEdit(row);
    this.focusAfterRender(`[data-edit="${CSS.escape(key)}"]`);
  }

  protected announce(message: string): void {
    void this.announcer.announce(message, 'polite');
  }

  // Row edit mode.

  /** The row is in edit (`editMode="row"`). */
  protected isRowInEdit(row: T): boolean {
    return this.rowEditMode() && this.editingRowSet().has(this.trackKey(row));
  }

  /** All editors of the row hold valid values. */
  protected rowValid(row: T): boolean {
    return this.visibleColumns().every(
      (column) =>
        !this.isEditable(row, column) || !this.errorOf(row, column, this.draftValue(row, column)),
    );
  }

  /** Context of the `starRowEditActions` slot. */
  protected rowActionsContext(row: T): StarRowEditActionsContext<T> {
    return {
      $implicit: row,
      row,
      valid: this.rowValid(row),
      save: () => this.saveRowEdit(row),
      cancel: () => this.cancelRowEdit(row),
    };
  }

  /** Opens the editors of a row (`editMode="row"`). PrimeNG `initRowEdit`. */
  initRowEdit(row: T): void {
    if (!this.rowEditMode() || this.isRowInEdit(row) || this.isDeleted(row)) return;
    const key = this.trackKey(row);
    // No raw texts yet: an editor shows the current cell value until the user types in it, so a
    // batch undo, redo or discard while the row is open shows the new value (and Save keeps it).
    this.drafts.clear(key);
    this.editingRowKeys.update((keys) => [...keys, key]);
    this.rowEditInit.emit({ row });
    this.focusAfterRender(`[data-row-editor="${CSS.escape(this.rowKeyText(row))}"]`, true);
  }

  /**
   * Saves a row in edit. Blocked while a value is not valid: the messages show and the focus goes
   * to the first invalid editor. PrimeNG `saveRowEdit`.
   */
  saveRowEdit(row: T): void {
    if (!this.isRowInEdit(row)) return;
    const key = this.trackKey(row);
    const keyText = CSS.escape(this.rowKeyText(row));
    if (!this.rowValid(row)) {
      this.drafts.attempt(key);
      this.announce(this.text.editInvalid);
      this.focusAfterRender(`[data-row-editor="${keyText}"][aria-invalid="true"]`);
      return;
    }
    const cells = this.columns()
      .filter((column) => this.drafts.has(key, column.field))
      .map((column) => ({
        field: column.field,
        value: this.drafts.get(key, column.field),
        original: this.rawValue(row, column),
      }));
    const added = this.isNewRow(row);
    const position = this.positionOf(row);
    this.endRowEdit(row);
    this.focusAfterRender(`[data-row-edit="${keyText}"]`);
    if (this.batchEdit()) {
      // A new row joins the change set on its first valid save, with its values, as one step.
      if (added) {
        this.dropNewRow(row);
        this.batch.add(row, position, cells);
      } else {
        this.batch.change(row, cells);
      }
      this.announce(this.text.changeAdded);
      return;
    }
    this.announce(this.text.editSaved);
    const changes: Record<string, unknown> = {};
    const previous: Record<string, unknown> = {};
    for (const cell of cells) {
      if (sameEditValue(cell.value, cell.original)) continue;
      changes[cell.field] = cell.value;
      previous[cell.field] = cell.original;
    }
    if (added) {
      this.dropNewRow(row);
      this.rowAdd.emit({ row: { ...row, ...changes } as T });
      return;
    }
    this.rowEditSave.emit({ row, changes, previous });
  }

  /**
   * Closes the editors of a row without a save. A new row that was never saved goes away.
   * PrimeNG `cancelRowEdit`.
   */
  cancelRowEdit(row: T): void {
    if (!this.isRowInEdit(row)) return;
    this.endRowEdit(row);
    this.dropNewRow(row);
    this.rowEditCancel.emit({ row });
    this.announce(this.text.editCanceled);
    this.focusAfterRender(`[data-row-edit="${CSS.escape(this.rowKeyText(row))}"]`);
  }

  private endRowEdit(row: T): void {
    const key = this.trackKey(row);
    this.drafts.clear(key);
    if (this.editingRowSet().has(key)) {
      this.editingRowKeys.update((keys) => keys.filter((other) => !Object.is(other, key)));
    }
  }

  private isNewRow(row: T): boolean {
    return this.newRows().some((added) => added.row === row);
  }

  private positionOf(row: T): 'top' | 'bottom' {
    return this.newRows().find((added) => added.row === row)?.position ?? 'bottom';
  }

  private dropNewRow(row: T): void {
    if (this.isNewRow(row))
      this.newRows.update((rows) => rows.filter((added) => added.row !== row));
  }

  /** Enter in a row editor saves the row, Escape cancels. */
  protected onRowEditorKey(row: T, event: KeyboardEvent): void {
    if (event.key === 'Enter') {
      event.preventDefault();
      this.saveRowEdit(row);
    } else if (event.key === 'Escape') {
      event.stopPropagation();
      this.cancelRowEdit(row);
    }
  }

  /** F2 in a row opens its editors (`editMode="row"`). */
  protected onRowKey(row: T, event: KeyboardEvent): void {
    if (event.key !== 'F2' || !this.rowEditMode() || this.isRowInEdit(row)) return;
    // In a grid, F2 on a lead cell enters (or leaves) its controls; on the actions cell it edits.
    const lead = 'td[data-field^="$"]:not([data-field="$actions"])';
    if (this.cellMode() && (event.target as Element).closest(lead)) return;
    event.preventDefault();
    this.initRowEdit(row);
  }

  // Add, delete and batch edit.

  /**
   * Adds a new row and returns it. In row mode it opens in edit, and it is only kept on its first
   * valid save: then `rowAdd` is emitted, or with `batchEdit` the row joins the pending change
   * set. Cancel drops it. In cell mode, `batchEdit` adds it to the change set at once (`commitEdits`
   * checks its values), else `rowAdd` is emitted at once. New rows show at the top or the bottom, outside sort
   * and filter. Ignite `beginAddRowByIndex` and `addRow`.
   */
  addRow(partial: Partial<T> = {}, position: 'top' | 'bottom' = 'bottom'): T {
    const row = { ...partial } as T;
    if (this.rowEditMode()) {
      // Row mode (with or without batch): the row stays outside the data until a valid save.
      this.newRows.update((rows) => [...rows, { row, position }]);
    } else if (this.batchEdit()) {
      this.batch.add(row, position);
      this.announce(this.text.rowAdded);
    } else {
      this.rowAdd.emit({ row });
      return row;
    }
    if (this.paginator() && !this.lazy()) {
      const size = Math.max(1, this.rows());
      this.first.set(position === 'top' ? 0 : Math.floor((this.total() - 1) / size) * size);
    }
    this.initRowEdit(row);
    return row;
  }

  /**
   * Deletes a row. With `batchEdit` the row stays, struck through, until `commitEdits()`, and
   * `undo()` restores it; a new row goes away. Without it the table emits `rowDelete`, and a new
   * row that was never saved goes away. Ignite `deleteRow`.
   */
  deleteRow(row: T): void {
    if (this.isNewRow(row)) {
      this.endRowEdit(row);
      this.dropNewRow(row);
    } else if (this.batchEdit()) {
      this.endRowEdit(row);
      if (this.editing()?.startsWith(`${this.rowKeyText(row)}|`)) this.endCellEdit(row);
      this.batch.remove(row);
      this.announce(this.text.rowRemoved);
    } else {
      this.endRowEdit(row);
      this.rowDelete.emit({ row });
    }
  }

  /**
   * Emits `batchSave` with all pending changes, then empties the set and its history. First it
   * checks the new and changed rows with the column rules: with an invalid value it emits nothing,
   * announces it, and opens the editor of the first invalid cell on the page with its message.
   * When the invalid rows are all on other pages, it only blocks and announces (no editor opens);
   * with `lazy` that is the only option, as the table holds one page. In row mode, a new row that
   * is open and was never saved is not part of the change set, so the commit leaves it out.
   */
  commitEdits(): void {
    const changes = this.batch.changes();
    if (!changes.updated.length && !changes.added.length && !changes.deleted.length) return;
    if (!this.batchValid()) return;
    this.batch.reset();
    this.batchSave.emit(changes);
    this.announce(this.text.editSaved);
  }

  /**
   * Checks the new and the changed rows of the batch (editable, visible columns). On the first
   * invalid cell: announces it, opens its editor with the message and focuses it.
   */
  private batchValid(): boolean {
    const rows = this.shownRows();
    const seen = new Set<unknown>();
    for (const row of rows) {
      const key = this.trackKey(row);
      if (seen.has(key) || this.isDeleted(row)) continue;
      seen.add(key);
      if (!this.batch.isAdded(row) && !this.visibleColumns().some((c) => this.isChanged(row, c))) {
        continue;
      }
      const column = this.visibleColumns().find(
        (c) => this.isEditable(row, c) && this.errorOf(row, c, this.cellValue(row, c)),
      );
      if (!column) continue;
      this.announce(this.text.editInvalid);
      if (this.rowEditMode()) {
        this.initRowEdit(row);
        this.drafts.attempt(key);
        this.focusAfterRender(
          `[data-row-editor="${CSS.escape(this.rowKeyText(row))}"][aria-invalid="true"]`,
        );
      } else {
        this.startEdit(row, column);
        this.drafts.attempt(key);
      }
      return false;
    }
    // Rows on other pages: a check without an editor.
    const changes = this.batch.changes();
    const invalid = [...changes.added, ...changes.updated.map((change) => change.row)].some((row) =>
      this.visibleColumns().some(
        (c) => this.isEditable(row, c) && this.errorOf(row, c, this.cellValue(row, c)),
      ),
    );
    if (invalid) this.announce(this.text.editInvalid);
    return !invalid;
  }

  /** Drops all pending changes and their history. Ignite `transactions.clear`. */
  discardEdits(): void {
    this.batch.reset();
    this.pruneEditing();
    this.announce(this.text.editsDiscarded);
  }

  /** Takes back the last batch change. Ctrl+Z in the table. Ignite `transactions.undo`. */
  undo(): void {
    if (!this.batch.undo()) return;
    this.pruneEditing();
    this.announce(this.text.editUndone);
  }

  /** Applies the last undone batch change again. Ctrl+Y or Ctrl+Shift+Z in the table. */
  redo(): void {
    if (!this.batch.redo()) return;
    this.pruneEditing();
    this.announce(this.text.editRedone);
  }

  /** Ends the edit of rows that left the table (an undone or discarded new row). */
  private pruneEditing(): void {
    // All rows the table holds, also rows that a filter or a page hides: their edits stay open.
    const present = new Set(
      [
        ...this.value(),
        ...this.newRows().map((added) => added.row),
        ...this.batch.addedTop(),
        ...this.batch.addedBottom(),
      ].map((row) => this.trackKey(row)),
    );
    const gone = this.editingRowKeys().filter((key) => !present.has(key));
    for (const key of gone) this.drafts.clear(key);
    if (gone.length) this.editingRowKeys.update((keys) => keys.filter((key) => present.has(key)));
  }

  /** Ctrl+Z, Ctrl+Y and Ctrl+Shift+Z with `batchEdit`. A text field keeps its own undo. */
  private onUndoKey(event: KeyboardEvent): void {
    if (!this.batchEdit() || !(event.ctrlKey || event.metaKey) || event.altKey) return;
    if (isTextEntry(event.target)) return;
    const key = event.key.toLowerCase();
    if (key === 'z' && !event.shiftKey) {
      event.preventDefault();
      this.undo();
    } else if (key === 'y' || (key === 'z' && event.shiftKey)) {
      event.preventDefault();
      this.redo();
    }
  }

  private focusAfterRender(selector: string, select = false): void {
    afterNextRender(
      () => {
        const target = this.host.nativeElement.querySelector<HTMLElement>(selector);
        target?.focus();
        if (select && target instanceof HTMLInputElement && target.type === 'text') target.select();
      },
      { injector: this.injector },
    );
  }

  protected isExpanded(row: T): boolean {
    return this.expandedSet().has(this.trackKey(row));
  }

  protected detailId(index: number): string {
    return `${this.radioName}-detail-${index}`;
  }

  /** Opens or closes the detail of one row. */
  toggleExpansion(row: T): void {
    const key = this.trackKey(row);
    if (this.isExpanded(row)) {
      this.expandedKeys.update((keys) => keys.filter((expanded) => !Object.is(expanded, key)));
    } else {
      this.expandedKeys.update((keys) =>
        this.rowExpandMode() === 'single' ? [key] : [...keys, key],
      );
    }
  }

  /** Opens the detail of every row on the current page. */
  expandAll(): void {
    this.expandedKeys.set(this.pageRows().map((row) => this.trackKey(row)));
  }

  /** Closes every row detail. */
  collapseAll(): void {
    this.expandedKeys.set([]);
  }

  private matchesColumnFilter(row: T, column: StarColumn<T>, value: StarFilterValue): boolean {
    const cell = { raw: this.cellValue(row, column), text: this.cellText(row, column) };
    return starMatchesFilter(
      cell,
      column.filter,
      value,
      column.filterMatchMode,
      this.filterLocale(),
      (name) => this.filterService.get(name)?.fn,
    );
  }

  protected filterValue(field: string): string {
    const value = this.filters()[field];
    return typeof value === 'string' ? value : '';
  }

  protected filterList(field: string): readonly string[] {
    const value = this.filters()[field];
    return Array.isArray(value) ? value : [];
  }

  protected filterBound(field: string, bound: 'min' | 'max'): string {
    const value = this.filters()[field];
    const side = isRange(value) ? value[bound] : null;
    return hasBound(side) ? String(side) : '';
  }

  protected setBound(column: StarColumn<T>, bound: 'min' | 'max', text: string): void {
    const current = this.filters()[column.field];
    const side = text === '' ? null : column.filter === 'number' ? Number(text) : text;
    this.setFilter(column.field, { ...(isRange(current) ? current : {}), [bound]: side });
  }

  protected filterChoices(column: StarColumn<T>): readonly string[] {
    return column.filterOptions ?? this.filterChoiceMap().get(column.field) ?? [];
  }

  /**
   * The distinct display texts of each select / multiselect filter column without
   * `filterOptions`, sorted. Computed once per `value` and `columns`, not on every check.
   */
  private readonly filterChoiceMap = computed(() => {
    const rows = this.value();
    const map = new Map<string, readonly string[]>();
    for (const column of this.columns()) {
      if (column.filterOptions) continue;
      if (column.filter !== 'select' && column.filter !== 'multiselect') continue;
      const texts = new Set(rows.map((row) => this.cellText(row, column)));
      texts.delete('');
      map.set(
        column.field,
        [...texts].sort((a, b) => ɵcompareValues(a, b)),
      );
    }
    return map;
  });

  protected setFilter(field: string, value: StarFilterValue): void {
    const timer = this.filterTimers.get(field);
    if (timer !== undefined) clearTimeout(timer);
    this.filterTimers.delete(field);
    this.filters.update((filters) => ({ ...filters, [field]: value }));
    this.ownFilters = this.filters();
  }

  /** The `filters` object that the table wrote last (a pending delayed filter builds on it). */
  private ownFilters: StarColumnFilters | null = null;

  /** Drops the delayed filter text that has not applied yet. */
  private cancelFilterTimers(): void {
    this.filterTimers.forEach((timer) => clearTimeout(timer));
    this.filterTimers.clear();
  }

  /** `setFilter` after `filterDelay` (typed text); a newer value restarts the delay. */
  protected setFilterDelayed(field: string, value: StarFilterValue): void {
    const delay = this.filterDelay();
    if (delay <= 0) {
      this.setFilter(field, value);
      return;
    }
    const timer = this.filterTimers.get(field);
    if (timer !== undefined) clearTimeout(timer);
    if (!this.filterTimers.size) this.ownFilters = this.filters();
    this.filterTimers.set(
      field,
      setTimeout(() => {
        // The owner, `clearFilters()` or a state restore wrote the filters in the meantime:
        // that write wins over the old typed text.
        if (this.filters() !== this.ownFilters) {
          this.cancelFilterTimers();
          return;
        }
        this.setFilter(field, value);
      }, delay),
    );
  }

  /** Removes every column filter. */
  clearFilters(): void {
    this.cancelFilterTimers();
    this.filters.set({});
  }

  /** Columns and rows of an export: visible columns in display order, without `exportable: false`. */
  private exportData(options: StarExportOptions<T>): {
    readonly columns: readonly StarColumn<T>[];
    readonly rows: readonly T[];
  } {
    return {
      columns: this.visibleColumns().filter((column) => column.exportable !== false),
      rows: options.rows ?? (options.selectionOnly ? this.select.rowsOfKeys() : this.sorted()),
    };
  }

  /** Export text of a cell: `exportValue`, else the display text (`format` / `value`). */
  private exportText(row: T, column: StarColumn<T>): string {
    return column.exportValue ? String(column.exportValue(row) ?? '') : this.cellText(row, column);
  }

  /** A number cell stays a number in a spreadsheet when the column has no text format. */
  private exportCell(row: T, column: StarColumn<T>): StarExportCell {
    const custom = column.exportValue?.(row);
    if (typeof custom === 'number') return custom;
    const value = this.cellValue(row, column);
    return !column.exportValue && !column.format && typeof value === 'number'
      ? value
      : this.exportText(row, column);
  }

  /**
   * CSV text of the table: a header row, then the filtered rows in the current sort order
   * (all pages), or the selected rows, with the visible columns in display order. Cells use
   * the column `exportValue`, else the display text (`format` / `value`); custom cell
   * templates are not exported. In lazy mode only the loaded rows are available: pass all
   * rows with `options.rows`.
   *
   * Text that a spreadsheet would read as a formula (it starts with `=`, `+`, `-` or `@`)
   * gets a leading apostrophe, so exported user data cannot run as a formula.
   */
  toCsv(options: StarCsvOptions<T> = {}): string {
    const separator = options.separator ?? ',';
    const { columns, rows } = this.exportData(options);
    const escape = (text: string) =>
      text.includes(separator) || /["\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
    const cell = (row: T, column: StarColumn<T>) => {
      const value = this.exportCell(row, column);
      const text = String(value);
      return escape(typeof value !== 'number' && /^[=+\-@\t\r]/.test(text) ? `'${text}` : text);
    };
    return [
      columns.map((column) => escape(column.header)).join(separator),
      ...rows.map((row) => columns.map((column) => cell(row, column)).join(separator)),
    ].join('\r\n');
  }

  /** Downloads `toCsv()` as `<fileName>.csv` (UTF-8 with a byte order mark, for Excel). */
  exportCsv(options: StarCsvOptions<T> = {}): void {
    this.download(
      new Blob(['﻿', this.toCsv(options)], { type: 'text/csv;charset=utf-8' }),
      `${options.fileName ?? 'export'}.csv`,
    );
  }

  /**
   * Excel workbook (`.xlsx`) bytes of the table: same columns and rows as `toCsv()`. Number
   * cells stay numbers; text cells are plain text, never formulas.
   */
  toXlsx(options: StarExportOptions<T> = {}): Uint8Array {
    const { columns, rows } = this.exportData(options);
    return buildXlsx(
      columns.map((column) => column.header),
      rows.map((row) => columns.map((column) => this.exportCell(row, column))),
      options.title ?? this.ariaLabel() ?? undefined,
    );
  }

  /** Downloads `toXlsx()` as `<fileName>.xlsx`. */
  exportExcel(options: StarExportOptions<T> = {}): void {
    const bytes = this.toXlsx(options);
    this.download(
      new Blob([bytes.buffer as ArrayBuffer], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      }),
      `${options.fileName ?? 'export'}.xlsx`,
    );
  }

  /**
   * Opens the browser print dialog with a plain table of the same columns and rows. The user
   * can print it or choose "Save as PDF". The table always fits the paper the user chooses: a
   * table that is too wide wraps its text, then gets smaller text (down to 6 pt), and last breaks
   * long words inside a cell. No column is cut off.
   */
  print(options: StarExportOptions<T> = {}): void {
    const { columns, rows } = this.exportData(options);
    const frame = this.document.createElement('iframe');
    frame.setAttribute('aria-hidden', 'true');
    frame.style.cssText = 'position:fixed;width:0;height:0;border:0;visibility:hidden';
    frame.srcdoc = buildPrintDocument(
      options.title ?? this.ariaLabel() ?? '',
      columns.map((column) => column.header),
      rows.map((row) => columns.map((column) => this.exportCell(row, column))),
      {
        // The column definition decides the alignment, not the type of the formatted text.
        align: columns.map((column) =>
          printColumnAlign(
            column.align,
            rows.map((row) => {
              const cell = this.exportCell(row, column);
              return typeof cell === 'number' ? cell : this.cellValue(row, column);
            }),
          ),
        ),
        ...printContext(this.host.nativeElement, this.document),
      },
    );
    frame.addEventListener('load', () => {
      const view = frame.contentWindow;
      if (!view) return;
      // The document has no style element and no style attribute, so that a policy without
      // 'unsafe-inline' in style-src does not unstyle it: the styles are constructed sheets.
      stylePrintDocument(view.document);
      // The paper is not known yet. The table gets the rules that wrap it, shrink its text or
      // break its words when the paper is too narrow, so that no column is cut off.
      fitPrintDocument(view.document);
      view.addEventListener('afterprint', () => frame.remove());
      view.focus();
      view.print();
    });
    this.document.body.append(frame);
  }

  private download(blob: Blob, fileName: string): void {
    const url = URL.createObjectURL(blob);
    const link = this.document.createElement('a');
    link.href = url;
    link.download = fileName;
    link.click();
    URL.revokeObjectURL(url);
  }

  /** Sorts by a column. With `multiSort`, `event.shiftKey` adds the column to the sort. */
  sortBy(column: StarColumn<T>, event?: MouseEvent | KeyboardEvent): void {
    const { meta, first } = ɵstarNextSort(
      this.sorts(),
      column.field,
      this.multiSort(),
      !!event?.shiftKey,
    );
    this.sortMeta.set(meta);
    // `sortField` / `sortOrder` always hold the first sort column.
    this.sortField.set(first.field);
    this.sortOrder.set(first.order);
    this.first.set(0);
    this.emitLazy();
  }

  /**
   * Shift + Enter on a sort button. Firefox gives the click that Enter makes no `shiftKey`, so
   * the key is handled here and its click is cancelled: every browser adds the column the same
   * way.
   */
  protected sortByKey(column: StarColumn<T>, event: Event): void {
    event.preventDefault();
    this.sortBy(column, event as KeyboardEvent);
  }

  /** `aria-sort` goes on one column only: the first sort column. */
  protected ariaSort(column: StarColumn<T>): string | null {
    return ɵstarAriaSort(column.sortable, this.sorts(), column.field);
  }

  protected sortIcon(column: StarColumn<T>): string {
    return ɵstarSortIcon(this.sorts(), column.field);
  }

  /** Position of a column in a sort by two or more columns, else `null`. */
  protected sortRank(column: StarColumn<T>): number | null {
    return ɵstarSortRank(this.sorts(), column.field);
  }

  /** Selection logic (`table-selection.ts`). */
  private readonly select = new StarTableSelection<T>({
    mode: this.rowSelectionMode,
    selection: this.selection,
    selectionKeys: this.selectionKeys,
    selectAll: this.selectAll,
    metaKeySelection: this.rowFocusSelection,
    rowOnly: computed(() => !this.selectionColumn()),
    selectOnFocus: computed(() => this.selectOnFocus() && !this.cellMode()),
    pageOnly: this.selectionPageOnly,
    rowSelectable: this.rowSelectable,
    keyOf: (row) => this.trackKey(row),
    gridCell: (tr) => (this.cellMode() ? tr.querySelector('td[data-field="$select"]') : null),
    // The pinned rows are in view too: the page check box covers them.
    rows: computed(() => (this.lazy() ? this.shownRows() : this.withAdded())),
    pageRows: computed(() => this.shownRows()),
    knownRows: this.value,
    changing: this.selectionChanging,
    rowSelect: this.rowSelect,
    rowUnselect: this.rowUnselect,
    headerToggle: this.headerCheckboxToggle,
  });
  protected readonly headerState = this.select.headerState;
  protected readonly headerEnabled = this.select.headerEnabled;
  /** Rows in the DOM now (the virtual window with the focused row). */
  protected readonly renderedRows = computed(() => [
    ...this.pinnedTop(),
    ...this.bodyEntries().flatMap((entry) => (entry.kind === 'row' ? [entry.row] : [])),
    ...this.pinnedBottom(),
  ]);

  /** Height of the sticky header, for the pinned top rows. */
  protected readonly headHeight = signal(0);
  /**
   * Row entry of a pinned row: no virtual item; with virtual scroll an `aria-rowindex` after the
   * header rows (top) or after the body rows (bottom).
   */
  protected pinnedEntryAt(side: StarRowPinSide, position: number) {
    if (!this.virtualScroll()) return { aria: null, item: null };
    const header = this.headerRows();
    if (side === 'top') return { aria: header + position + 1, item: null };
    const body = this.layout()?.bodyRows ?? this.pageRows().length;
    return { aria: header + this.pinnedTop().length + body + position + 1, item: null };
  }

  /** Pinned top rows, page rows, pinned bottom rows: the rows that the keys move between. */
  protected readonly shownRows = computed(() => {
    const top = this.pinnedTop();
    const bottom = this.pinnedBottom();
    const rows = this.pageRows();
    return top.length || bottom.length ? [...top, ...rows, ...bottom] : rows;
  });
  /** Key of the row that is the tab stop when the rows select (default: the first row). */
  private readonly activeRow = signal<{ readonly key: unknown } | null>(null);

  protected isSelected(row: T): boolean {
    return this.select.isSelected(row);
  }

  protected canSelect(row: T): boolean {
    return this.select.selectable(row);
  }

  /** Name of the check box or radio of a row: "Select row Order 1042". */
  protected selectRowLabel(row: T): string {
    const custom = this.rowLabel();
    const first = this.visibleColumns()[0];
    const label = custom ? custom(row) : first ? this.cellText(row, first) : '';
    return label ? this.text.selectRowOf(label) : this.text.selectRow;
  }

  /**
   * `tabindex` of a row: rows are one tab stop when they select (`metaKeySelection`, or no
   * selection column), else not focusable.
   */
  protected rowTabIndex(row: T): number | null {
    const stop = this.tabStop();
    if (!stop) return null;
    return Object.is(stop.key, this.trackKey(row)) ? 0 : -1;
  }

  /**
   * The row that is the tab stop: the last focused row while it is rendered, else the first
   * rendered row (with virtual scroll, the first row of the window).
   */
  private readonly tabStop = computed<{ readonly key: unknown } | null>(() => {
    if (!this.rowFocusSelection() || !this.rowSelectionMode() || this.cellMode()) return null;
    const rows = this.renderedRows();
    const active = this.activeRow();
    if (active && rows.some((row) => Object.is(this.trackKey(row), active.key))) return active;
    return { key: rows.length ? this.trackKey(rows[0]) : undefined };
  });

  protected onRowFocus(row: T): void {
    if (this.rowFocusSelection()) this.activeRow.set({ key: this.trackKey(row) });
  }

  /** True while a cancelled change puts a check box back: its `checkedChange` is not a toggle. */
  private restoring = false;
  /**
   * The click on a check box: it comes before `checkedChange`, which has no event, and becomes
   * the `originalEvent` of the selection events.
   */
  protected boxEvent: Event | null = null;

  private takeBoxEvent(): Event | null {
    const event = this.boxEvent;
    this.boxEvent = null;
    return event;
  }

  protected toggleRow(row: T, box?: StarCheckbox): void {
    if (this.restoring) {
      this.boxEvent = null;
      return;
    }
    if (this.select.toggle(row, this.takeBoxEvent()) || !box) return;
    // A cancelled change: the box shows the selection again (its model and its element).
    this.restore(() => box.checked.set(this.isSelected(row)));
    const input = this.body()?.nativeElement.querySelector<HTMLInputElement>(
      `tr[data-select-key="${CSS.escape(this.rowKeyText(row))}"] td.star-table__select input`,
    );
    if (input) input.checked = this.isSelected(row);
  }

  protected selectOnly(row: T, event: Event): void {
    const radio = event.target as HTMLInputElement;
    if (this.select.selectOnly(row, event)) return;
    // A cancelled change: the radios show the selection again.
    radio.checked = false;
    const body = this.body()?.nativeElement;
    for (const item of this.pageRows()) {
      const input = body?.querySelector<HTMLInputElement>(
        `input.star-table__radio[data-select-key="${CSS.escape(this.rowKeyText(item))}"]`,
      );
      if (input) input.checked = this.isSelected(item);
    }
  }

  protected togglePage(checked: boolean, box?: StarCheckbox): void {
    if (this.restoring) {
      this.boxEvent = null;
      return;
    }
    if (this.select.toggleAll(checked, this.takeBoxEvent()) || !box) return;
    const state = this.headerState();
    this.restore(() => {
      box.checked.set(state === true);
      box.indeterminate.set(state === 'mixed');
    });
    const input = this.host.nativeElement.querySelector<HTMLInputElement>(
      'thead th.star-table__select input',
    );
    if (input) {
      input.checked = state === true;
      input.indeterminate = state === 'mixed';
    }
  }

  /** Runs `change` (it sets a check box model, which emits `checkedChange`) as a restore. */
  private restore(change: () => void): void {
    this.restoring = true;
    try {
      change();
    } finally {
      this.restoring = false;
    }
  }

  protected onRowClick(row: T, event: MouseEvent): void {
    // A click on a control, or in the list of a choice editor, is not a click on the row.
    const control = 'button, a, input, select, textarea, .star-table__editor';
    if ((event.target as HTMLElement).closest(control)) return;
    this.select.click(row, event);
    this.rowClick.emit(row);
  }

  /** Space, Shift + Space and the Arrow keys on a row or on its selection control. */
  protected onSelectionKey(row: T, event: KeyboardEvent): void {
    if (this.cellMode() && !this.selectionColumn()) {
      if (!this.rowSelectionMode()) return;
      this.onCellSelectionKey(row, event);
      return;
    }
    this.select.keydown(row, event, (tr) => {
      const key = tr.dataset['selectKey'];
      const next = this.pageRows().find((item) => this.rowKeyText(item) === key);
      if (next !== undefined && this.rowFocusSelection()) {
        this.activeRow.set({ key: this.trackKey(next) });
      }
      return next;
    });
  }

  /**
   * Cell navigation without the selection column: Space on a focused cell (not on a control in
   * it) selects the row of the cell, Shift + Space extends the range.
   */
  private onCellSelectionKey(row: T, event: KeyboardEvent): void {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key !== ' ' && event.key !== 'Spacebar') return;
    const target = event.target as HTMLElement;
    if (!target.matches('td[data-field]') || target.dataset['field']?.startsWith('$')) return;
    event.preventDefault();
    this.select.keyToggle(row, event, event.shiftKey);
  }

  protected emitLazy(): void {
    if (!this.lazy()) return;
    this.lazyLoad.emit({
      first: this.first(),
      rows: this.rows(),
      field: this.sortField(),
      order: this.sortOrder(),
      filter: this.appliedGlobalFilter(),
      filters: this.filters(),
      sorts: this.sorts(),
    });
  }
}
