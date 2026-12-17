import { InjectionToken, Provider } from '@angular/core';

/**
 * Built-in texts of the StarNG UI controls (screen-reader labels, empty states, reports).
 * Defaults are English. Override them once at app level:
 * - `provideStarUiTextFromTransloco()` reads them from the active Transloco language (`ui.*` keys)
 *   and updates the controls live when the language changes.
 * - `provideStarUiText({...})` sets fixed texts.
 *
 * Function entries take values (for example a count) and return the full sentence, so word order
 * can change per language. Their parameter names are listed in `STAR_UI_TEXT_PARAMS`.
 */
export interface StarUiText {
  // General
  readonly close: string;
  /** Hides a notice, for example the dismiss button of `star-banner`. */
  readonly dismiss: string;
  readonly clear: string;
  readonly loading: string;
  readonly actions: string;
  readonly moreActions: string;
  readonly bottomSheet: string;
  // Dialog
  readonly maximize: string;
  readonly restore: string;
  readonly moveDialog: string;
  readonly resizeDialog: string;
  readonly ofTotal: (index: number, total: number) => string;
  readonly expandItem: (label: string) => string;
  readonly collapseItem: (label: string) => string;
  readonly removeItem: (label: string) => string;
  /** Label of the "+N" entry for items that are not shown (avatar group). */
  readonly moreCount: (count: number) => string;
  // Clipboard (`starCopy`)
  readonly copied: string;
  readonly copyFailed: string;
  /** Validation message of `starKeyFilter` with `validateOnly`. */
  readonly keyFilterInvalid: string;
  /** Polite screen-reader message of `starKeyFilter` with `announceRefused`: typed or pasted text was refused. */
  readonly keyFilterRefused: string;
  /**
   * Polite status of `star-field` while an async validator runs (`pending()`). Screen readers
   * announce it; most of them do not announce `aria-busy`.
   */
  readonly fieldPending: string;
  // Tags field
  readonly tagsHint: string;
  readonly tagAdded: (label: string) => string;
  readonly tagRemoved: (label: string) => string;
  readonly tagInvalid: (label: string) => string;
  readonly tagDuplicate: (label: string) => string;
  readonly tagLimit: (max: number) => string;
  /** Live announcement of an invalid chip that `keepInvalid` added. */
  readonly tagAddedInvalid: (label: string) => string;
  /** Visually hidden state text after the text of an invalid chip. */
  readonly tagNotValid: string;
  /** Live announcement when Backspace puts the text of an invalid chip back into the field. */
  readonly tagEdit: (label: string) => string;
  readonly notifications: string;
  readonly accept: string;
  readonly reject: string;
  /** The one button of `StarConfirmService.alert()`. */
  readonly alertAccept: string;
  // Select, listbox, autocomplete
  readonly selectPlaceholder: string;
  readonly filterPlaceholder: string;
  readonly emptyMessage: string;
  readonly emptyFilterMessage: string;
  readonly selectAll: string;
  readonly selectedItems: (count: number) => string;
  readonly searching: string;
  /** The autocomplete `suggestionLoader` failed (its promise rejected). */
  readonly searchFailed: string;
  readonly showOptions: string;
  /** The row that adds typed text as a new value (multi-select, multiple autocomplete). */
  readonly addCustomValue: (label: string) => string;
  readonly resultsAvailable: (count: number) => string;
  // Table, paginator, data view
  readonly pagination: string;
  readonly firstPage: string;
  readonly previousPage: string;
  readonly nextPage: string;
  readonly lastPage: string;
  readonly page: (page: number) => string;
  readonly rowsPerPage: string;
  /** Label of the jump-to-page field and select of the paginator. */
  readonly goToPage: string;
  /** Name of the upper of two paginators of one list, for example "Pagination, top". */
  readonly paginationTop: (label: string) => string;
  /** Name of the lower of two paginators of one list. */
  readonly paginationBottom: (label: string) => string;
  readonly pageReport: (first: number, last: number, total: number) => string;
  readonly noData: string;
  /** Short label of a missing value: a sparkline without values, the map legend entry of shapes without a value. */
  readonly missingData: string;
  /** Placeholder of an empty value in `star-description-list` (default "—"). Hidden from screen readers. */
  readonly emptyValue: string;
  /** What screen readers read for an empty value in `star-description-list`. */
  readonly noValue: string;
  readonly selectRow: string;
  readonly selectAllRows: string;
  /** Name of a row check box or radio, with the row text: "Select row Order 1042". */
  readonly selectRowOf: (label: string) => string;
  /** Header check box with `selectionPageOnly`. */
  readonly selectPageRows: string;
  readonly filterBy: (column: string) => string;
  readonly filterAll: string;
  readonly filterMin: (column: string) => string;
  readonly filterMax: (column: string) => string;
  readonly filterMinShort: string;
  readonly filterMaxShort: string;
  /** Filter menu of a table column (`filterDisplay="menu"`). */
  readonly filterMenu: (column: string) => string;
  readonly filterMenuActive: (column: string) => string;
  readonly filterOperator: string;
  readonly matchAll: string;
  readonly matchAny: string;
  readonly matchMode: string;
  readonly filterRule: (index: number) => string;
  readonly addRule: string;
  readonly removeRule: (index: number) => string;
  readonly matchContains: string;
  readonly matchStartsWith: string;
  readonly matchEndsWith: string;
  readonly matchEquals: string;
  readonly matchNotContains: string;
  readonly matchNotEquals: string;
  readonly matchLt: string;
  readonly matchLte: string;
  readonly matchGt: string;
  readonly matchGte: string;
  readonly matchBetween: string;
  readonly matchDateIs: string;
  readonly matchDateIsNot: string;
  readonly matchDateBefore: string;
  readonly matchDateAfter: string;
  readonly matchIn: string;
  readonly expandRow: string;
  readonly collapseRow: string;
  readonly rowDetails: string;
  readonly reorderRows: string;
  readonly sortMultiHint: string;
  readonly terminalCommand: string;
  readonly compareImages: string;
  readonly editCell: (column: string) => string;
  readonly editRow: string;
  readonly rowActions: string;
  readonly cellChanged: string;
  readonly rowDeleted: string;
  readonly valueRequired: string;
  readonly valueMin: (min: number) => string;
  readonly valueMax: (max: number) => string;
  readonly valuePattern: string;
  readonly valueNumber: string;
  readonly changeAdded: string;
  readonly editSaved: string;
  readonly editCanceled: string;
  readonly editInvalid: string;
  readonly editUndone: string;
  readonly editRedone: string;
  readonly editsDiscarded: string;
  readonly rowAdded: string;
  readonly rowRemoved: string;
  /** Table context menu: copy with the column headers. */
  readonly copyWithHeaders: string;
  /** Table context menu: sort the column ascending. */
  readonly sortAscending: string;
  /** Table context menu: sort the column descending. */
  readonly sortDescending: string;
  /** Table context menu: hide a column. */
  readonly hideColumn: (column: string) => string;
  /** Table context menu: download the rows as CSV. */
  readonly exportCsv: string;
  /** Table: announced when Ctrl+V left out cells with a value that is not valid. */
  readonly skippedCells: (count: number) => string;
  /** Table: announced after Ctrl+C (or Copy) put cells on the clipboard. */
  readonly copiedCells: (count: number) => string;
  /** Table: announced after Ctrl+V wrote cells. */
  readonly pastedCells: (count: number) => string;
  readonly columns: string;
  readonly resizeColumn: (column: string) => string;
  readonly moveColumnEarlier: (column: string) => string;
  readonly moveColumnLater: (column: string) => string;
  /** Table Columns panel: pin a column to the inline start. */
  readonly pinColumnStart: (column: string) => string;
  /** Table Columns panel: pin a column to the inline end. */
  readonly pinColumnEnd: (column: string) => string;
  /** Table Columns panel: unpin a column. */
  readonly unpinColumn: (column: string) => string;
  /** Table context menu: pin the row at the top. */
  readonly pinRowTop: string;
  /** Table context menu: pin the row at the bottom. */
  readonly pinRowBottom: string;
  /** Table context menu: unpin the row. */
  readonly unpinRow: string;
  /** Table: button and dialog title of the advanced filter. */
  readonly advancedFilter: string;
  /** Table `selectionMode="column"`: select button of a column header. */
  readonly selectColumn: (column: string) => string;
  /** Table filter check list: only the first values show. */
  readonly moreChoices: (shown: number, total: number) => string;
  /** Table summary labels. */
  readonly summarySum: string;
  readonly summaryAverage: string;
  readonly summaryMinimum: string;
  readonly summaryMaximum: string;
  readonly summaryCount: string;
  readonly layout: string;
  readonly layoutList: string;
  readonly layoutGrid: string;
  // Tile layout
  /** Hint of a reorderable tile. */
  readonly tileMoveHint: string;
  /** Hint of a resizable tile. */
  readonly tileResizeHint: string;
  /** Announcement after a tile resize. */
  readonly tileSize: (label: string, columns: number, rows: number) => string;
  // Command palette
  readonly commandPalette: string;
  readonly commandPlaceholder: string;
  /** Heading of the recent commands. */
  readonly recentCommands: string;
  /** Default name of the `<nav>` landmark of `star-app-sidebar`. */
  readonly mainNavigation: string;
  /** Default name of the `<nav>` landmark of `star-page-outline`. */
  readonly onThisPage: string;
  // Window
  readonly minimize: string;
  /** Keyboard hint of the title bar of `star-window`. */
  readonly windowHint: string;
  // Order list, pick list
  readonly moveSelectedItem: string;
  readonly orderListHint: string;
  readonly moveTop: string;
  readonly moveUp: string;
  readonly moveDown: string;
  readonly moveBottom: string;
  readonly itemPosition: (label: string, position: number, total: number) => string;
  // Tree: move a node (drag and drop, Ctrl+Shift+arrow keys)
  readonly treeMoveHint: string;
  readonly treeMovedBefore: (label: string, target: string) => string;
  readonly treeMovedAfter: (label: string, target: string) => string;
  readonly treeMovedInside: (label: string, target: string) => string;
  readonly treeMoveNotAllowed: (label: string) => string;
  readonly transfer: string;
  readonly moveSelectedToTarget: string;
  readonly moveAllToTarget: string;
  readonly moveSelectedToSource: string;
  readonly moveAllToSource: string;
  readonly pickListSource: string;
  readonly pickListTarget: string;
  /** Live message after a pick list move: the count and the name of the list it went to. */
  readonly itemsMoved: (count: number, list: string) => string;
  // Dates
  readonly chooseDate: string;
  readonly chooseMonth: string;
  readonly chooseYear: string;
  readonly previousMonth: string;
  readonly nextMonth: string;
  readonly previousYears: string;
  readonly nextYears: string;
  readonly today: string;
  readonly time: string;
  readonly startTime: string;
  readonly weekNumber: string;
  readonly weekShort: string;
  readonly endTime: string;
  readonly done: string;
  readonly chooseTime: string;
  readonly hour: string;
  readonly minute: string;
  readonly second: string;
  readonly dayPeriod: string;
  /** Kinds of a special date in the calendar (`specialDates`). */
  readonly holiday: string;
  readonly event: string;
  /** A special date without a kind. */
  readonly specialDate: string;
  /** Name of the precision choice of `star-partial-date-picker`, and its three options. */
  readonly datePrecision: string;
  readonly precisionDay: string;
  readonly precisionMonth: string;
  readonly precisionYear: string;
  /**
   * Description of an empty date field for screen readers, when the keyboard shortcuts of
   * `star-date-picker` and `star-partial-date-picker` are on. `keys` is the list of the keys, for
   * example `P yesterday, T today, N tomorrow` (the day names are the next three texts).
   */
  readonly dateShortcutsHint: (keys: string) => string;
  readonly dateShortcutYesterday: string;
  readonly dateShortcutToday: string;
  readonly dateShortcutTomorrow: string;
  /** Live message when the day of a date shortcut is not allowed (limits, disabled days). */
  readonly dateYesterdayUnavailable: string;
  readonly dateTodayUnavailable: string;
  readonly dateTomorrowUnavailable: string;
  // Inputs
  readonly increase: string;
  readonly decrease: string;
  readonly showPassword: string;
  readonly hidePassword: string;
  readonly passwordWeak: string;
  readonly passwordFair: string;
  readonly passwordGood: string;
  readonly passwordStrong: string;
  readonly passwordRuleLength: (min: number) => string;
  readonly passwordRuleUpper: string;
  readonly passwordRuleLower: string;
  readonly passwordRuleNumber: string;
  readonly passwordRuleSymbol: string;
  readonly ruleMet: string;
  readonly ruleNotMet: string;
  readonly otpLabel: string;
  readonly otpCharacter: (position: number, total: number) => string;
  readonly ratingLabel: string;
  readonly sliderMinimum: (label: string) => string;
  readonly sliderMaximum: (label: string) => string;
  readonly colorLabel: string;
  readonly customColor: string;
  /** Button of the color picker that picks a color from the screen (EyeDropper API). */
  readonly eyeDropper: string;
  readonly hexValue: (label: string) => string;
  readonly colorArea: string;
  readonly colorAreaValue: (saturation: number, brightness: number) => string;
  readonly hue: string;
  readonly hueValue: (degrees: number) => string;
  // File upload
  readonly chooseFiles: string;
  readonly dropFiles: string;
  readonly fileMaxSize: (size: string) => string;
  readonly fileUpTo: (count: number) => string;
  readonly uploadingFile: (name: string) => string;
  readonly uploaded: string;
  readonly fileTypeNotAllowed: (name: string) => string;
  readonly fileTooLarge: (name: string, max: string) => string;
  readonly fileLimitReached: (limit: number) => string;
  // Editor
  readonly editorLabel: string;
  readonly editorFormatting: (label: string) => string;
  readonly editorBold: string;
  readonly editorItalic: string;
  readonly editorUnderline: string;
  readonly editorHeading: string;
  readonly editorBulletList: string;
  readonly editorNumberedList: string;
  readonly editorClearFormatting: string;
  readonly editorLink: string;
  readonly editorLinkPrompt: string;
  readonly tabClose: (label: string) => string;
  readonly tabCloseHint: string;
  readonly tabReorderHint: string;
  /** Hint of a chip in `star-chips-area`. */
  readonly chipsMoveHint: string;
  /** Hint of a chip in a `removable` `star-chips-area`. */
  readonly chipsMoveRemoveHint: string;
  readonly editorStrikethrough: string;
  readonly editorCode: string;
  readonly editorQuote: string;
  readonly editorTextStyle: string;
  readonly editorParagraph: string;
  readonly editorHeadingLevel: (level: number) => string;
  readonly editorAlignStart: string;
  readonly editorAlignCenter: string;
  readonly editorAlignEnd: string;
  readonly editorLinkNewTab: string;
  readonly editorLinkRemove: string;
  readonly editorLinkInvalid: string;
  readonly editorCharacterCount: (count: number, max: number) => string;
  readonly editorCharactersLeft: (count: number) => string;
  readonly editorSubscript: string;
  readonly editorSuperscript: string;
  readonly editorTextColor: string;
  readonly editorHighlight: string;
  /** Button of the color panel that removes the color. */
  readonly editorNoColor: string;
  readonly editorFontSize: string;
  readonly editorSizeSmall: string;
  readonly editorSizeNormal: string;
  readonly editorSizeLarge: string;
  readonly editorSizeLarger: string;
  readonly editorSizeLargest: string;
  readonly editorJustify: string;
  readonly editorIndent: string;
  readonly editorOutdent: string;
  readonly editorChecklist: string;
  readonly editorHorizontalRule: string;
  readonly editorImage: string;
  readonly editorImageAddress: string;
  readonly editorImageFile: string;
  readonly editorImageInvalid: string;
  readonly editorImageUploading: string;
  /** Field of the image panel: the alternative text of the image. */
  readonly editorAltText: string;
  readonly editorAltRequired: string;
  readonly editorDecorative: string;
  readonly editorCaption: string;
  /** Name of the resize handle of a selected image (a slider of its width). */
  readonly editorResizeImage: string;
  readonly editorEmbed: string;
  readonly editorEmbedAddress: string;
  readonly editorEmbedNotAllowed: string;
  /** The source view button and the name of its text field. */
  readonly editorSource: string;
  readonly editorSourceChanged: string;
  /** Error of the source view: an element that is opened and never closed; `name` is the tag name. */
  readonly editorSourceUnclosed: (name: string) => string;
  readonly editorTable: string;
  /** Field of the insert table panel: the number of rows. */
  readonly editorRows: string;
  readonly editorHeaderRow: string;
  readonly editorRowAbove: string;
  readonly editorRowBelow: string;
  readonly editorColumnBefore: string;
  readonly editorColumnAfter: string;
  readonly editorDeleteRow: string;
  readonly editorDeleteColumn: string;
  readonly editorDeleteTable: string;
  readonly editorMergeNext: string;
  readonly editorMergeBelow: string;
  readonly editorSplitCell: string;
  readonly editorTableProperties: string;
  readonly editorBorders: string;
  readonly editorBordersAll: string;
  readonly editorBordersRows: string;
  readonly editorBordersNone: string;
  readonly editorTableAlign: string;
  readonly editorFindReplace: string;
  readonly editorFind: string;
  readonly editorReplaceWith: string;
  readonly editorReplace: string;
  readonly editorReplaceAll: string;
  readonly editorMatchCase: string;
  readonly editorWholeWord: string;
  /** Status of the find panel: the current match and the number of matches. */
  readonly editorMatchCount: (current: number, total: number) => string;
  readonly editorReplaced: (count: number) => string;
  readonly editorWordCount: (words: number, characters: number) => string;
  readonly editorShortcuts: string;
  readonly editorPastePlain: string;
  readonly editorCheckItem: string;
  readonly editorNextCell: string;
  readonly editorTableMenu: string;
  readonly editorColumnWidth: string;
  /** Line of the shortcut help about the Markdown input rules. */
  readonly editorMarkdownHint: string;
  readonly editorAccessibility: string;
  readonly editorIssueCount: (count: number) => string;
  readonly editorIssueAlt: string;
  readonly editorIssueEmptyLink: string;
  /** A heading skips a level: `from` is the level before (0 at the start), `to` the level of the heading. */
  readonly editorIssueHeading: (from: number, to: number) => string;
  readonly editorIssueTableHeader: string;
  readonly editorIssueContrast: (ratio: number) => string;
  readonly editorGoTo: string;
  readonly editorFix: string;
  /** Name of the font select of the editor. */
  readonly editorFontFamily: string;
  /** Option of the font select that removes the font. */
  readonly editorFontDefault: string;
  /** Name of the menu bar of the editor; `label` is the name of the editor. */
  readonly editorMenubar: (label: string) => string;
  readonly editorMenuEdit: string;
  readonly editorMenuView: string;
  readonly editorMenuInsert: string;
  readonly editorMenuFormat: string;
  readonly editorMenuTools: string;
  readonly editorSpecialCharacter: string;
  readonly editorCharacterSearch: string;
  readonly editorCharacterGroup: string;
  readonly editorCharsRecent: string;
  readonly editorCharsPunctuation: string;
  readonly editorCharsCurrency: string;
  readonly editorCharsMath: string;
  readonly editorCharsArrows: string;
  readonly editorCharsLatin: string;
  readonly editorCharsGreek: string;
  readonly editorAnchor: string;
  readonly editorAnchorName: string;
  /** Error of the anchor name: the rule of the name. */
  readonly editorAnchorInvalid: string;
  readonly editorAnchorTaken: string;
  readonly editorAnchorRemove: string;
  readonly editorDateTime: string;
  readonly editorShowBlocks: string;
  readonly editorPreview: string;
  readonly chartPoints: (title: string) => string;
  readonly chartPointsHint: string;
  readonly chartPointLabel: (series: string, label: string, value: string) => string;
  readonly chartLegend: string;
  /** Name of the doughnut and pie legend, whose rows highlight and select a slice. */
  readonly chartSliceLegend: string;
  readonly chartSecondaryAxis: (label: string) => string;
  // Navigation and layout
  readonly breadcrumb: string;
  readonly stepperLabel: string;
  readonly stepCompleted: string;
  readonly resizePanes: string;
  readonly dock: string;
  readonly scrollToTop: string;
  readonly theme: string;
  readonly themeSystem: string;
  readonly themeLight: string;
  readonly themeDark: string;
  // Media
  readonly pauseSlides: string;
  readonly playSlides: string;
  readonly previousSlides: string;
  readonly nextSlides: string;
  readonly galleryLabel: string;
  readonly previousImage: string;
  readonly nextImage: string;
  readonly showImage: (alt: string) => string;
  readonly previewImage: (alt: string) => string;
  readonly zoomIn: string;
  readonly zoomOut: string;
  // Charts and meters
  readonly chartView: string;
  readonly tableView: string;
  readonly chartTotal: string;
  readonly chartOther: string;
  readonly chartCategory: string;
  readonly chartValue: string;
  readonly chartShare: string;
  readonly chartSeries: string;
  readonly chartX: string;
  readonly chartY: string;
  readonly chartTypeBar: string;
  readonly chartTypeStackedBar: string;
  readonly chartTypeLine: string;
  readonly chartTypeArea: string;
  readonly chartTypeDoughnut: string;
  readonly chartTypePie: string;
  readonly chartTypeRadar: string;
  readonly chartTypePolarArea: string;
  readonly chartTypeScatter: string;
  readonly chartDescription: (
    kind: string,
    series: number,
    items: number,
    min: string,
    max: string,
  ) => string;
  /** Chart: the labelled annotations, read after the description (`items`: "Target: 50; …"). */
  readonly chartAnnotations: (items: string) => string;
  /** Chart: the name of a selected data point (`name`: "Sales, March: 30"). */
  readonly chartPointSelected: (name: string) => string;
  readonly meterValue: (value: string, total: number) => string;
  // Query builder
  /** Name of a group whose rules must all match. */
  readonly queryGroupAll: string;
  /** Name of a group where one rule must match. */
  readonly queryGroupAny: string;
  readonly queryField: string;
  readonly queryValue: string;
  readonly addGroup: string;
  readonly removeGroup: string;
  /** Hint of a focused rule row. */
  readonly queryRuleHint: string;
  readonly queryRuleRemoved: (rule: string) => string;
  readonly queryRuleRestored: (rule: string) => string;
  readonly queryTrue: string;
  readonly queryFalse: string;
  /** Words that join the rules in the summary text. */
  readonly queryAnd: string;
  readonly queryOr: string;
  /** Summary of a query without rules. */
  readonly queryEmpty: string;
  /** One rule in the summary text, for example "Total greater than 100". */
  readonly queryRuleSummary: (field: string, mode: string, value: string) => string;
  /** The two values of a `between` rule in the summary text. */
  readonly queryRange: (min: string, max: string) => string;
  /** Error of a query with rules that have no value. */
  readonly queryIncomplete: string;
  // Kanban board
  /** Name of a column (or a column in a swimlane) without a limit. */
  readonly kanbanColumnLabel: (title: string, count: number) => string;
  /** Name of a column with a work-in-progress limit. */
  readonly kanbanColumnLimit: (title: string, count: number, limit: number) => string;
  /** Hint of a card. */
  readonly kanbanCardHint: string;
  readonly kanbanPickedUp: (card: string, column: string) => string;
  // Drag and drop directives (`starDraggable`, `starDroppable`)
  /** Description of a draggable element: how to move it with the keyboard. */
  readonly dragHint: string;
  readonly dragPickedUp: (label: string) => string;
  readonly dragOver: (target: string) => string;
  readonly dragDropped: (label: string, target: string) => string;
  readonly dragCanceled: (label: string) => string;
  /** No drop zone on the page accepts the item that the keyboard picked up. */
  readonly dragNoTarget: string;
  readonly kanbanMoved: (column: string, position: number, total: number) => string;
  readonly kanbanDropped: (card: string, column: string, position: number, total: number) => string;
  readonly kanbanCanceled: (card: string, column: string) => string;
  readonly kanbanLimitReached: (column: string) => string;
  // Sparkline
  /** Label of a sparkline: the trend word and the formatted first, last, lowest and highest value. */
  readonly sparklineSummary: (
    first: string,
    last: string,
    min: string,
    max: string,
    trend: string,
  ) => string;
  readonly sparklineTrendUp: string;
  readonly sparklineTrendDown: string;
  readonly sparklineTrendFlat: string;
  /** Label of a win-loss sparkline. */
  readonly sparklineWinLoss: (wins: number, losses: number) => string;
  // Barcode
  /** Error of a barcode whose value cannot be encoded; `type` is the symbology, for example "EAN-13". */
  readonly barcodeInvalid: (type: string) => string;
  // QR code
  /** Default label of a QR code; `value` is the encoded text, shortened when it is long. */
  readonly qrCodeLabel: (value: string) => string;
  /** Error of a QR code whose value does not fit in version 40. */
  readonly qrCodeTooLong: string;
  // Signature pad
  /** Default name of the `star-signature-pad` group. */
  readonly signaturePad: string;
  /** Name of the drawing area of `star-signature-pad` while it is empty. */
  readonly signatureArea: string;
  /** Name of the drawing area while it holds a signature. */
  readonly signatureAreaSigned: string;
  readonly signatureHint: string;
  /** Second hint sentence when the pad also takes a typed name (`allowTyped`). */
  readonly signatureTypedHint: string;
  readonly clearSignature: string;
  readonly undo: string;
  /** Mode button: draw the signature. */
  readonly drawSignature: string;
  /** Mode button: type the name instead of drawing. */
  readonly typeSignature: string;
  readonly typeYourName: string;
  readonly signatureCleared: string;
  readonly strokeUndone: string;
  // Mention
  /** Name of the suggestion list of `starMention`. */
  readonly mentionSuggestions: string;
  // Chat
  /** Default name of the message area of `star-chat`. */
  readonly chatMessages: string;
  /** Shown while `star-chat` has no message. */
  readonly chatEmpty: string;
  /** Label and placeholder of the composer field. */
  readonly message: string;
  readonly send: string;
  /** Screen-reader prefix of a message: author and time. */
  readonly messageFrom: (name: string, time: string) => string;
  /** Live announcement of a new message from someone else. */
  readonly newMessage: (name: string, text: string) => string;
  readonly messageSending: string;
  readonly messageSent: string;
  readonly messageNotSent: string;
  /** Typing indicator for one person. */
  readonly isTyping: (name: string) => string;
  /** Typing indicator for several people. `names` is a list such as "Ana and Jonas". */
  readonly areTyping: (names: string) => string;
  // AI prompt
  /** Label of the prompt field of `star-ai-prompt`. */
  readonly aiPrompt: string;
  readonly aiPromptPlaceholder: string;
  /** Name of the group of prompt suggestion chips. */
  readonly promptSuggestions: string;
  readonly generate: string;
  /** Name of the list of responses. */
  readonly aiResponses: string;
  readonly aiGenerating: string;
  readonly aiResponseReady: string;
  readonly aiResponseFailed: string;
  readonly copy: string;
  readonly retry: string;
  readonly stop: string;
  /** Live announcement when several messages from others arrive at once. */
  readonly newMessages: (count: number) => string;
  /** Visible hint under the prompt field of `star-ai-prompt`. */
  readonly aiPromptShortcutHint: string;
  // Image editor
  /** Default name of the `star-image-editor` group. */
  readonly imageEditor: string;
  /** Name of the toolbar of `star-image-editor`. */
  readonly imageTools: string;
  /** Default name of the image (canvas) of `star-image-editor`. */
  readonly imageCanvas: string;
  readonly imageEmpty: string;
  /** Text description of the image: its size and the list of edits. */
  readonly imageDescription: (width: number, height: number, edits: string) => string;
  readonly imageNoEdits: string;
  readonly imageEditList: (edits: string) => string;
  readonly imageEditCrop: (width: number, height: number) => string;
  readonly imageEditRotate: (degrees: number) => string;
  readonly imageEditFlipHorizontal: string;
  readonly imageEditFlipVertical: string;
  readonly imageEditResize: (width: number, height: number) => string;
  readonly imageEditAdjust: string;
  readonly imageEditAnnotations: (count: number) => string;
  readonly imageCrop: string;
  readonly imageRotate: string;
  readonly imageRotateLeft: string;
  readonly imageRotateRight: string;
  readonly imageFlipHorizontal: string;
  readonly imageFlipVertical: string;
  readonly imageResize: string;
  readonly imageAdjust: string;
  readonly imageAnnotate: string;
  readonly imageReset: string;
  readonly imageResetDone: string;
  readonly imageZoomFit: string;
  readonly imageZoomActual: string;
  /** Button that applies the settings of a tool panel. */
  readonly apply: string;
  readonly imageApplied: (tool: string) => string;
  readonly imageAspectRatio: string;
  readonly imageAspectFree: string;
  /** Name of the crop box, and its announcement after a key. */
  readonly imageCropArea: (width: number, height: number, x: number, y: number) => string;
  readonly imageCropHint: string;
  /** Description of the crop box of the crop mode, which has no Apply step. */
  readonly imageCropLiveHint: string;
  readonly imageAngle: string;
  readonly imageWidth: string;
  readonly imageHeight: string;
  readonly imageKeepRatio: string;
  readonly imageBrightness: string;
  readonly imageContrast: string;
  readonly imageSaturation: string;
  readonly imageGrayscale: string;
  readonly imageSepia: string;
  readonly imageShape: string;
  readonly imagePen: string;
  readonly imageRectangle: string;
  readonly imageEllipse: string;
  readonly imageArrow: string;
  readonly imageText: string;
  readonly imageStrokeWidth: string;
  readonly imageColor: (index: number) => string;
  readonly imageAnnotationText: string;
  readonly imageAddAnnotation: string;
  readonly imageAnnotations: string;
  readonly imageAnnotationsEmpty: string;
  readonly imageAnnotationItem: (kind: string, index: number) => string;
  readonly imageDeleteAnnotation: string;
  readonly imageAnnotationDeleted: (label: string) => string;
  readonly imageAnnotateHint: string;
  // Map
  /** Default name of `star-map`, and the button that shows the map again after the table. */
  readonly map: string;
  /** Keyboard hint of `star-map` (the description of the map). */
  readonly mapHint: string;
  readonly mapResetView: string;
  /** Column header of the features in the data table of `star-map`. */
  readonly mapFeature: string;
  readonly mapLayer: string;
  readonly mapLegend: string;
  /** A class of the legend: its smallest and largest value, formatted. */
  readonly mapRange: (min: string, max: string) => string;
  /** Name of a feature with a value, and the default tooltip. */
  readonly mapFeatureValue: (label: string, value: string) => string;
  /** Announcement after a zoom with the keyboard or a button. */
  readonly mapZoomLevel: (zoom: number) => string;
  // Spreadsheet
  /** Default name of the `star-spreadsheet` grid. */
  readonly spreadsheet: string;
  /** Keyboard hint of the grid. */
  readonly spreadsheetHint: string;
  readonly spreadsheetFormulaBar: string;
  readonly spreadsheetFormatting: string;
  readonly spreadsheetSheets: string;
  /** The active cell: address, shown value and the formula as words (empty without one). */
  readonly spreadsheetCellInfo: (address: string, value: string, formula: string) => string;
  /** The value of an empty cell in `spreadsheetCellInfo`. */
  readonly spreadsheetBlank: string;
  /** A function call read as words: "SUM of A1 to A5". */
  readonly spreadsheetFunction: (name: string, args: string) => string;
  /** A range read as words: "A1 to A5". */
  readonly spreadsheetRange: (from: string, to: string) => string;
  readonly spreadsheetSelected: (range: string) => string;
  readonly spreadsheetEditing: (address: string) => string;
  readonly spreadsheetCleared: (range: string) => string;
  readonly spreadsheetFilled: (range: string) => string;
  readonly spreadsheetPasted: (range: string) => string;
  /** Announcement of a keyboard column resize. */
  readonly spreadsheetColumnWidth: (column: string, size: number) => string;
  /** Announcement of a keyboard row resize. */
  readonly spreadsheetRowHeight: (row: number, size: number) => string;
  readonly spreadsheetNumberFormat: string;
  readonly spreadsheetFormatGeneral: string;
  readonly spreadsheetFormatNumber: string;
  readonly spreadsheetFormatPercent: string;
  readonly spreadsheetFormatCurrency: string;
  readonly spreadsheetFormatDate: string;
  readonly spreadsheetMoreDecimals: string;
  readonly spreadsheetFewerDecimals: string;
  readonly spreadsheetBackground: string;
  readonly spreadsheetNoBackground: string;
  /** Names of the theme palette colors (spreadsheet cell backgrounds, editor text colors). */
  readonly colorBlue: string;
  readonly colorGreen: string;
  readonly colorAmber: string;
  readonly colorRed: string;
  readonly colorGrey: string;
  // Document viewer
  readonly documentToolbar: string;
  /** Name of the page area when the viewer has no `title`. */
  readonly documentDefaultTitle: string;
  /** Name of a page, and the announcement of a page change. */
  readonly documentPageOf: (page: number, total: number) => string;
  /** Name of the page number field. */
  readonly documentPageInput: string;
  /** Text after the page number field: "of 12". */
  readonly documentPageCount: (total: number) => string;
  readonly documentZoom: string;
  readonly documentFitWidth: string;
  readonly documentFitPage: string;
  readonly documentRotate: string;
  readonly documentThumbnails: string;
  readonly documentSinglePage: string;
  /** Full screen button (document viewer, editor). */
  readonly fullScreen: string;
  readonly documentDownload: string;
  readonly documentPrint: string;
  readonly documentSearch: string;
  /** Search results: previous, next, none (document viewer, editor find). */
  readonly previousResult: string;
  readonly nextResult: string;
  readonly noResults: string;
  readonly documentSearchResults: (count: number, pages: number) => string;
  readonly documentLoadError: string;
  /** Text of a page that could not be drawn. */
  readonly documentPageError: string;
  // Ribbon
  /** Name of the tab list of `star-ribbon`. */
  readonly ribbon: string;
  /** Default label of the backstage (file) button of `star-ribbon`. */
  readonly ribbonFile: string;
  readonly ribbonCollapse: string;
  readonly ribbonExpand: string;
  /** Screen-reader hint of the ribbon tab list. */
  readonly ribbonKeyTipsHint: string;
  readonly ribbonKeyTipsShown: string;
  /** Name of the dialog launcher button of a ribbon group. */
  readonly ribbonGroupOptions: (label: string) => string;
  /** Name of the menu part of a ribbon split button. */
  readonly ribbonSplitMenu: (label: string) => string;
  // File manager
  /** Name of `star-file-manager`. */
  readonly fileManager: string;
  /** Name of the folder tree. */
  readonly fileFolders: string;
  readonly fileContent: string;
  readonly fileToolbar: string;
  readonly newFolder: string;
  readonly upload: string;
  readonly download: string;
  readonly open: string;
  readonly rename: string;
  readonly delete: string;
  readonly cut: string;
  readonly paste: string;
  readonly cancel: string;
  readonly create: string;
  readonly search: string;
  readonly sortBy: string;
  readonly fileViewDetails: string;
  readonly fileViewIcons: string;
  readonly fileSize: string;
  readonly fileModified: string;
  readonly fileType: string;
  /** Type text of a folder. */
  readonly fileFolderType: string;
  readonly folderName: string;
  readonly fileEmptyFolder: string;
  readonly fileNoResults: string;
  readonly fileDetailsPane: string;
  readonly fileNoSelection: string;
  readonly fileMoveNotAllowed: string;
  readonly fileManagerHint: string;
  /** Question of the delete confirmation of `star-file-manager`. */
  readonly fileDeleteConfirm: (count: number) => string;
  readonly fileItemsCut: (count: number) => string;
  readonly fileItemsCopied: (count: number) => string;
  /** Announcement after a move to the folder `name`. */
  readonly fileItemsMoved: (count: number, name: string) => string;
  readonly fileItemsCopiedTo: (count: number, name: string) => string;
  /** Default name of the top folder of `star-file-manager`. */
  readonly fileRoot: string;
  // Diagram
  /** Name of the canvas of `star-diagram`. */
  readonly diagram: string;
  readonly diagramHint: string;
  readonly diagramNodes: string;
  readonly diagramConnections: string;
  readonly diagramEditLabel: string;
  readonly zoomToFit: string;
  readonly redo: string;
  /** A connection in the list of connections. */
  readonly diagramConnection: (from: string, to: string) => string;
  readonly diagramConnected: (from: string, to: string) => string;
  readonly diagramNodeMoved: (label: string, x: number, y: number) => string;
  readonly diagramNodeResized: (label: string, width: number, height: number) => string;
  readonly diagramDeleted: (count: number) => string;
  readonly diagramZoom: (percent: number) => string;
  // File manager errors
  /** Error state of the file manager listing. */
  readonly fileLoadError: string;
  /** Announcement when a provider operation fails. */
  readonly fileOperationError: string;
  // Scheduler
  /** Default name of `star-scheduler`. */
  readonly scheduler: string;
  /** Name of the group of view buttons. */
  readonly schedulerView: string;
  readonly viewDay: string;
  readonly viewWeek: string;
  readonly viewWorkWeek: string;
  readonly viewMonth: string;
  readonly viewAgenda: string;
  readonly viewTimeline: string;
  /** Pages one day, week or month back (scheduler toolbar). */
  readonly previousPeriod: string;
  readonly nextPeriod: string;
  readonly allDay: string;
  /** Button of a month cell with events that are not shown. */
  readonly moreEvents: (count: number) => string;
  readonly noEvents: string;
  /** A time span in an accessible name: "10:00 to 11:00". */
  readonly timeRange: (start: string, end: string) => string;
  /** Marks an occurrence of a recurring event. */
  readonly repeats: string;
  /** Follows the title of a cancelled event in its accessible name: "(cancelled)". */
  readonly eventCancelled: string;
  /** Keyboard hint of a movable event or task bar. */
  readonly eventMoveHint: string;
  /** Live announcement after a keyboard move: `when` is the new time span. */
  readonly eventMoved: (label: string, when: string) => string;
  /** Live announcement after a keyboard resize. */
  readonly eventResized: (label: string, when: string) => string;
  /** Live announcement when the owner canceled a change. */
  readonly changeCanceled: string;
  readonly currentTime: string;
  /** Header of the event editor. */
  readonly newEvent: string;
  readonly editEvent: string;
  readonly title: string;
  readonly start: string;
  readonly end: string;
  readonly resource: string;
  readonly save: string;
  readonly deleteEvent: string;
  /** Error of the editor when the end is not after the start. */
  readonly endBeforeStart: string;
  /** Live announcement when a read-only event or task cannot move. */
  readonly readOnly: string;
  // Gantt
  /** Default name of the task tree grid of `star-gantt`. */
  readonly ganttTasks: string;
  readonly name: string;
  readonly duration: string;
  readonly progress: string;
  readonly durationDays: (count: number) => string;
  readonly percentComplete: (value: number) => string;
  readonly milestone: string;
  readonly summaryTask: string;
  /** Dependency types of a Gantt task: finish to start, start to start, and so on. */
  readonly dependencyFS: string;
  readonly dependencySS: string;
  readonly dependencyFF: string;
  readonly dependencySF: string;
  /** Text summary of the dependencies of a task: `label` lists the tasks and their types. */
  readonly dependsOn: (label: string) => string;
  /** Keyboard hint of a movable Gantt task row. */
  readonly ganttMoveHint: string;
  // Pivot grid
  /** Default name of `star-pivot-grid`. */
  readonly pivotGrid: string;
  readonly pivotGrandTotal: string;
  /** Header of the subtotal column of a member. */
  readonly pivotTotalOf: (label: string) => string;
  /** Label of a member without a value. */
  readonly pivotBlank: string;
  /** Name of the field list of the pivot configurator. */
  readonly pivotFields: string;
  readonly pivotRows: string;
  readonly pivotValues: string;
  readonly pivotFilters: string;
  /** Name of the pivot configurator panel. */
  readonly pivotSettings: string;
  /** Text of an empty area of the pivot configurator. */
  readonly pivotDropHere: string;
  /** Name of the move menu button of a field. */
  readonly pivotMoveField: (label: string) => string;
  /** A move menu item: `area` is Rows, Columns, Values, Filters or Fields. */
  readonly pivotMoveTo: (area: string) => string;
  readonly pivotMoved: (label: string, area: string) => string;
  readonly pivotDistinctCount: string;
  /** Name of the aggregate select of a value field. */
  readonly pivotAggregate: (label: string) => string;
  /** Keyboard hint of the pivot table. */
  readonly pivotHint: string;
  /** Quarter label of a date hierarchy, for example "Q1". */
  readonly pivotQuarter: (quarter: number) => string;
  readonly expandAll: string;
  readonly collapseAll: string;
  // Hierarchical grid
  /** Default name of `star-hierarchical-grid`. */
  readonly hierarchicalGrid: string;
  /** Error row of a child grid whose rows did not load. */
  readonly hierarchicalLoadError: string;
  /** Name of a child grid: the island label and the label of the parent row. */
  readonly hierarchicalChildGrid: (label: string, parent: string) => string;
  // Clock, timer and stopwatch
  /** Default name of `star-stopwatch`. */
  readonly stopwatch: string;
  /** Default name of `star-timer`. */
  readonly timer: string;
  readonly timerStart: string;
  readonly timerPause: string;
  readonly timerResume: string;
  readonly timerReset: string;
  readonly stopwatchLap: string;
  /** Name of the list of laps. */
  readonly stopwatchLaps: string;
  /** One lap in the list: its number, its own time and the total time. */
  readonly stopwatchLapLabel: (lap: number, time: string, total: string) => string;
  /** Live announcement when a countdown reaches zero. */
  readonly timerDone: string;
}

export const STAR_UI_TEXT_DEFAULTS: StarUiText = {
  close: 'Close',
  dismiss: 'Dismiss',
  clear: 'Clear',
  loading: 'Loading',
  actions: 'Actions',
  moreActions: 'More actions',
  bottomSheet: 'Bottom sheet',
  maximize: 'Maximize',
  restore: 'Restore',
  moveDialog: 'Move dialog',
  resizeDialog: 'Resize dialog',
  ofTotal: (index, total) => `${index} of ${total}`,
  expandItem: (label) => `Expand ${label}`,
  collapseItem: (label) => `Collapse ${label}`,
  removeItem: (label) => `Remove ${label}`,
  moreCount: (count) => `${count} more`,
  copied: 'Copied',
  copyFailed: 'Copy failed',
  keyFilterInvalid: 'The value has a character that is not allowed.',
  keyFilterRefused: 'A character that is not allowed was left out.',
  fieldPending: 'Checking…',
  tagsHint: 'Press Enter or comma to add. Backspace removes the last item.',
  tagAdded: (label) => `${label} added`,
  tagRemoved: (label) => `${label} removed`,
  tagInvalid: (label) => `${label} is not valid.`,
  tagDuplicate: (label) => `${label} is already added.`,
  tagLimit: (max) => `You can add up to ${max} items.`,
  tagAddedInvalid: (label) => `${label} added, not valid`,
  tagNotValid: 'not valid',
  tagEdit: (label) => `${label} moved to the field to edit`,
  notifications: 'Notifications',
  accept: 'Confirm',
  reject: 'Cancel',
  alertAccept: 'OK',

  selectPlaceholder: 'Select',
  filterPlaceholder: 'Search',
  emptyMessage: 'No options available',
  emptyFilterMessage: 'No results found',
  selectAll: 'Select all',
  selectedItems: (count) => `${count} items selected`,
  searching: 'Searching…',
  searchFailed: 'The search failed. Type again to retry.',
  showOptions: 'Show options',
  addCustomValue: (label) => `Add “${label}”`,
  resultsAvailable: (count) => (count === 1 ? '1 result available' : `${count} results available`),

  pagination: 'Pagination',
  firstPage: 'First page',
  previousPage: 'Previous page',
  nextPage: 'Next page',
  lastPage: 'Last page',
  page: (page) => `Page ${page}`,
  rowsPerPage: 'Rows per page',
  pageReport: (first, last, total) => `${first}–${last} of ${total}`,
  goToPage: 'Go to page',
  paginationTop: (label) => `${label}, top`,
  paginationBottom: (label) => `${label}, bottom`,
  noData: 'No records found',
  missingData: 'No data',
  emptyValue: '—',
  noValue: 'No value',
  selectRow: 'Select row',
  selectAllRows: 'Select all rows',
  selectRowOf: (label) => `Select row ${label}`,
  selectPageRows: 'Select all rows on this page',
  filterBy: (column) => `Filter by ${column}`,
  filterAll: 'All',
  filterMin: (column) => `${column} from`,
  filterMax: (column) => `${column} to`,
  filterMinShort: 'Min',
  filterMaxShort: 'Max',
  filterMenu: (column) => `Filter ${column}`,
  filterMenuActive: (column) => `Filter ${column}, active`,
  filterOperator: 'Combine rules',
  matchAll: 'Match all',
  matchAny: 'Match any',
  matchMode: 'Match mode',
  filterRule: (index) => `Rule ${index}`,
  addRule: 'Add rule',
  removeRule: (index) => `Remove rule ${index}`,
  matchContains: 'Contains',
  matchStartsWith: 'Starts with',
  matchEndsWith: 'Ends with',
  matchEquals: 'Equals',
  matchNotContains: 'Does not contain',
  matchNotEquals: 'Not equals',
  matchLt: 'Less than',
  matchLte: 'Less than or equal to',
  matchGt: 'Greater than',
  matchGte: 'Greater than or equal to',
  matchBetween: 'Between',
  matchDateIs: 'Date is',
  matchDateIsNot: 'Date is not',
  matchDateBefore: 'Date is before',
  matchDateAfter: 'Date is after',
  matchIn: 'Is one of',
  expandRow: 'Expand row',
  collapseRow: 'Collapse row',
  rowDetails: 'Details',
  reorderRows: 'Order',
  sortMultiHint: 'Shift + click adds this column to the sort',
  terminalCommand: 'Command',
  compareImages: 'Compare images',
  editCell: (column) => `Edit ${column}`,
  editRow: 'Edit row',
  rowActions: 'Row actions',
  cellChanged: 'changed',
  rowDeleted: 'deleted',
  valueRequired: 'Enter a value.',
  valueMin: (min) => `Enter ${min} or more.`,
  valueMax: (max) => `Enter ${max} or less.`,
  valuePattern: 'Enter the value in the expected format.',
  valueNumber: 'Enter a number.',
  changeAdded: 'Change added.',
  editSaved: 'Changes saved.',
  editCanceled: 'Edit canceled.',
  editInvalid: 'Correct the errors, then save.',
  editUndone: 'Change undone.',
  editRedone: 'Change redone.',
  editsDiscarded: 'Changes discarded.',
  rowAdded: 'Row added.',
  rowRemoved: 'Row deleted.',
  copyWithHeaders: 'Copy with headers',
  sortAscending: 'Sort ascending',
  sortDescending: 'Sort descending',
  hideColumn: (column) => `Hide ${column}`,
  exportCsv: 'Export CSV',
  skippedCells: (count) =>
    count === 1
      ? '1 cell not pasted: value not valid'
      : `${count} cells not pasted: value not valid`,
  copiedCells: (count) => (count === 1 ? 'Copied 1 cell' : `Copied ${count} cells`),
  pastedCells: (count) => (count === 1 ? 'Pasted 1 cell' : `Pasted ${count} cells`),
  columns: 'Columns',
  resizeColumn: (column) => `Resize ${column}`,
  moveColumnEarlier: (column) => `Move ${column} earlier`,
  moveColumnLater: (column) => `Move ${column} later`,
  pinColumnStart: (column) => `Pin ${column} to start`,
  pinColumnEnd: (column) => `Pin ${column} to end`,
  unpinColumn: (column) => `Unpin ${column}`,
  pinRowTop: 'Pin row to top',
  pinRowBottom: 'Pin row to bottom',
  unpinRow: 'Unpin row',
  advancedFilter: 'Advanced filter',
  selectColumn: (column) => `Select column ${column}`,
  moreChoices: (shown, total) =>
    `Showing ${shown} of ${total} values. Refine the search to see more.`,
  summarySum: 'Sum',
  summaryAverage: 'Average',
  summaryMinimum: 'Minimum',
  summaryMaximum: 'Maximum',
  summaryCount: 'Count',
  layout: 'Layout',
  layoutList: 'List',
  layoutGrid: 'Grid',
  tileMoveHint: 'Press Control and an arrow key to move the tile.',
  tileResizeHint: 'Press Control, Shift and an arrow key to resize the tile.',
  tileSize: (label, columns, rows) =>
    `${label}: ${columns} ${columns === 1 ? 'column' : 'columns'}, ${rows} ${rows === 1 ? 'row' : 'rows'}`,
  commandPalette: 'Command palette',
  commandPlaceholder: 'Type a command or search',
  recentCommands: 'Recent',
  mainNavigation: 'Main navigation',
  onThisPage: 'On this page',
  minimize: 'Minimize',
  windowHint: 'Alt and the arrow keys move the window. Shift and the arrow keys resize it.',

  moveSelectedItem: 'Move selected item',
  orderListHint: 'Use Alt and the arrow keys to move the selected item.',
  moveTop: 'Move to top',
  moveUp: 'Move up',
  moveDown: 'Move down',
  moveBottom: 'Move to bottom',
  itemPosition: (label, position, total) => `${label}, position ${position} of ${total}`,
  treeMoveHint: 'Use Control, Shift and the arrow keys to move the node.',
  treeMovedBefore: (label, target) => `${label} moved before ${target}`,
  treeMovedAfter: (label, target) => `${label} moved after ${target}`,
  treeMovedInside: (label, target) => `${label} moved into ${target}`,
  treeMoveNotAllowed: (label) => `${label} cannot move there`,
  transfer: 'Transfer',
  moveSelectedToTarget: 'Move selected to target',
  moveAllToTarget: 'Move all to target',
  moveSelectedToSource: 'Move selected to source',
  moveAllToSource: 'Move all to source',
  pickListSource: 'Available',
  pickListTarget: 'Selected',
  itemsMoved: (count, list) => `${count} ${count === 1 ? 'item' : 'items'} moved to ${list}`,

  chooseDate: 'Choose date',
  chooseMonth: 'Choose month',
  chooseYear: 'Choose year',
  previousMonth: 'Previous month',
  nextMonth: 'Next month',
  previousYears: 'Previous years',
  nextYears: 'Next years',
  today: 'Today',
  time: 'Time',
  startTime: 'Start time',
  weekNumber: 'Week number',
  weekShort: 'Wk',
  endTime: 'End time',
  done: 'Done',
  chooseTime: 'Choose time',
  hour: 'Hour',
  minute: 'Minute',
  second: 'Second',
  dayPeriod: 'AM or PM',
  holiday: 'Holiday',
  event: 'Event',
  specialDate: 'Special date',
  datePrecision: 'Precision',
  precisionDay: 'Full date',
  precisionMonth: 'Month and year',
  precisionYear: 'Year only',
  dateShortcutsHint: (keys) => `Shortcuts in an empty field: ${keys}`,
  dateShortcutYesterday: 'yesterday',
  dateShortcutToday: 'today',
  dateShortcutTomorrow: 'tomorrow',
  dateYesterdayUnavailable: 'Yesterday is not available',
  dateTodayUnavailable: 'Today is not available',
  dateTomorrowUnavailable: 'Tomorrow is not available',

  increase: 'Increase',
  decrease: 'Decrease',
  showPassword: 'Show password',
  hidePassword: 'Hide password',
  passwordWeak: 'Password strength: weak',
  passwordFair: 'Password strength: fair',
  passwordGood: 'Password strength: good',
  passwordStrong: 'Password strength: strong',
  passwordRuleLength: (min) => `At least ${min} characters`,
  passwordRuleUpper: 'An uppercase letter',
  passwordRuleLower: 'A lowercase letter',
  passwordRuleNumber: 'A number',
  passwordRuleSymbol: 'A symbol',
  ruleMet: 'met',
  ruleNotMet: 'not met',
  otpLabel: 'Verification code',
  otpCharacter: (position, total) => `Character ${position} of ${total}`,
  ratingLabel: 'Rating',
  sliderMinimum: (label) => `${label} minimum`.trim(),
  sliderMaximum: (label) => `${label} maximum`.trim(),
  colorLabel: 'Color',
  customColor: 'Custom color',
  eyeDropper: 'Pick a color from the screen',
  hexValue: (label) => `${label} hex value`,
  colorArea: 'Saturation and brightness',
  colorAreaValue: (saturation, brightness) =>
    `Saturation ${saturation}%, brightness ${brightness}%`,
  hue: 'Hue',
  hueValue: (degrees) => `${degrees} degrees`,

  chooseFiles: 'Choose files',
  dropFiles: 'Drag files here, or',
  fileMaxSize: (size) => `max ${size}`,
  fileUpTo: (count) => `up to ${count} files`,
  uploadingFile: (name) => `Uploading ${name}`,
  uploaded: 'Uploaded',
  fileTypeNotAllowed: (name) => `${name}: this file type is not allowed.`,
  fileTooLarge: (name, max) => `${name}: the file is larger than ${max}.`,
  fileLimitReached: (limit) => `You can add up to ${limit} files.`,

  editorLabel: 'Editor',
  editorFormatting: (label) => `${label} formatting`,
  editorBold: 'Bold',
  editorItalic: 'Italic',
  editorUnderline: 'Underline',
  editorHeading: 'Heading',
  editorBulletList: 'Bulleted list',
  editorNumberedList: 'Numbered list',
  editorClearFormatting: 'Clear formatting',
  editorLink: 'Link',
  editorLinkPrompt: 'Link address (https://…)',

  tabClose: (label) => `Close ${label}`,
  tabCloseHint: 'Press Delete to close the tab.',
  tabReorderHint: 'Press Control+Shift and an arrow key to move the tab.',
  chipsMoveHint: 'Press Control+Shift and an arrow key to move the item.',
  chipsMoveRemoveHint:
    'Press Control+Shift and an arrow key to move the item, or Delete to remove it.',
  editorStrikethrough: 'Strikethrough',
  editorCode: 'Code',
  editorQuote: 'Quote',
  editorTextStyle: 'Text style',
  editorParagraph: 'Paragraph',
  editorHeadingLevel: (level) => `Heading ${level}`,
  editorAlignStart: 'Align to the start',
  editorAlignCenter: 'Center',
  editorAlignEnd: 'Align to the end',
  editorLinkNewTab: 'Open in a new tab',
  editorLinkRemove: 'Remove link',
  editorLinkInvalid:
    'Enter a web address (https://…), an e-mail address (mailto:…) or a phone number (tel:…).',
  editorCharacterCount: (count, max) => `${count} of ${max} characters`,
  editorCharactersLeft: (count) => (count === 1 ? '1 character left' : `${count} characters left`),
  editorSubscript: 'Subscript',
  editorSuperscript: 'Superscript',
  editorTextColor: 'Text color',
  editorHighlight: 'Highlight color',
  editorNoColor: 'No color',
  editorFontSize: 'Font size',
  editorSizeSmall: 'Small',
  editorSizeNormal: 'Normal',
  editorSizeLarge: 'Large',
  editorSizeLarger: 'Larger',
  editorSizeLargest: 'Largest',
  editorJustify: 'Justify',
  editorIndent: 'Increase indent',
  editorOutdent: 'Decrease indent',
  editorChecklist: 'Checklist',
  editorHorizontalRule: 'Horizontal line',
  editorImage: 'Image',
  editorImageAddress: 'Image address (https://…)',
  editorImageFile: 'Or choose an image file',
  editorImageInvalid: 'Enter an image address (https://…) or choose an image file.',
  editorImageUploading: 'Uploading the image…',
  editorAltText: 'Alternative text',
  editorAltRequired: 'Describe the image, or mark it as decorative.',
  editorDecorative: 'Decorative image (no alternative text)',
  editorCaption: 'Caption',
  editorResizeImage: 'Image width',
  editorEmbed: 'Embed',
  editorEmbedAddress: 'Video or page address',
  editorEmbedNotAllowed: 'This address is not on the list of allowed embeds.',
  editorSource: 'HTML source',
  editorSourceChanged: 'Some markup is not allowed: it was removed or changed to current markup.',
  editorSourceUnclosed: (name) => `The element <${name}> is not closed.`,
  editorTable: 'Table',
  editorRows: 'Rows',
  editorHeaderRow: 'Header row',
  editorRowAbove: 'Insert row above',
  editorRowBelow: 'Insert row below',
  editorColumnBefore: 'Insert column before',
  editorColumnAfter: 'Insert column after',
  editorDeleteRow: 'Delete row',
  editorDeleteColumn: 'Delete column',
  editorDeleteTable: 'Delete table',
  editorMergeNext: 'Merge with the next cell',
  editorMergeBelow: 'Merge with the cell below',
  editorSplitCell: 'Split cell',
  editorTableProperties: 'Table properties',
  editorBorders: 'Borders',
  editorBordersAll: 'All borders',
  editorBordersRows: 'Lines between rows',
  editorBordersNone: 'No borders',
  editorTableAlign: 'Table alignment',
  editorFindReplace: 'Find and replace',
  editorFind: 'Find',
  editorReplaceWith: 'Replace with',
  editorReplace: 'Replace',
  editorReplaceAll: 'Replace all',
  editorMatchCase: 'Match case',
  editorWholeWord: 'Whole words only',
  editorMatchCount: (current, total) => `${current} of ${total}`,
  editorReplaced: (count) => (count === 1 ? '1 match replaced' : `${count} matches replaced`),
  editorWordCount: (words, characters) =>
    `${words} ${words === 1 ? 'word' : 'words'}, ${characters} ${characters === 1 ? 'character' : 'characters'}`,
  editorShortcuts: 'Keyboard shortcuts',
  editorPastePlain: 'Paste as plain text',
  editorCheckItem: 'Check or uncheck a checklist item',
  editorNextCell: 'Next or previous table cell',
  editorTableMenu: 'Table menu',
  editorColumnWidth: 'Narrower or wider column',
  editorMarkdownHint: 'Type # , ## , > , - , 1. or [] at the start of a paragraph, or **text**',
  editorAccessibility: 'Accessibility check',
  editorIssueCount: (count) =>
    count === 0
      ? 'No problems found.'
      : count === 1
        ? '1 problem found.'
        : `${count} problems found.`,
  editorIssueAlt: 'An image has no alternative text.',
  editorIssueEmptyLink: 'A link has no text.',
  editorIssueHeading: (from, to) =>
    `Heading ${to} follows ${from ? `heading ${from}` : 'the start'}: a level is skipped.`,
  editorIssueTableHeader: 'A table has no header cells.',
  editorIssueContrast: (ratio) =>
    `A text color has low contrast (${ratio}:1, at least 4.5:1 is needed).`,
  editorGoTo: 'Go to',
  editorFix: 'Fix',
  editorFontFamily: 'Font',
  editorFontDefault: 'Default font',
  editorMenubar: (label) => `${label} menu`,
  editorMenuEdit: 'Edit',
  editorMenuView: 'View',
  editorMenuInsert: 'Insert',
  editorMenuFormat: 'Format',
  editorMenuTools: 'Tools',
  editorSpecialCharacter: 'Special character',
  editorCharacterSearch: 'Search characters',
  editorCharacterGroup: 'Character group',
  editorCharsRecent: 'Recent',
  editorCharsPunctuation: 'Punctuation',
  editorCharsCurrency: 'Currency',
  editorCharsMath: 'Math',
  editorCharsArrows: 'Arrows',
  editorCharsLatin: 'Latin accents',
  editorCharsGreek: 'Greek',
  editorAnchor: 'Anchor',
  editorAnchorName: 'Anchor name',
  editorAnchorInvalid: 'Start with a letter; then use letters, digits, - or _ (up to 64).',
  editorAnchorTaken: 'Another anchor has this name.',
  editorAnchorRemove: 'Remove anchor',
  editorDateTime: 'Date and time',
  editorShowBlocks: 'Show blocks',
  editorPreview: 'Preview',
  chartPoints: (title) => `${title}: data points`,
  chartPointsHint: 'Arrow keys move between the points and the series. Enter selects a point.',
  chartPointLabel: (series, label, value) => `${series}, ${label}: ${value}`,
  chartLegend: 'Legend: show or hide a series',
  chartSliceLegend: 'Legend: highlight or select a slice',
  chartSecondaryAxis: (label) => `${label} (right axis)`,
  breadcrumb: 'Breadcrumb',
  stepperLabel: 'Progress',
  stepCompleted: '(completed)',
  resizePanes: 'Resize panes',
  dock: 'Dock',
  scrollToTop: 'Scroll to top',
  theme: 'Theme',
  themeSystem: 'System',
  themeLight: 'Light',
  themeDark: 'Dark',

  pauseSlides: 'Pause slides',
  playSlides: 'Play slides',
  previousSlides: 'Previous slides',
  nextSlides: 'Next slides',
  galleryLabel: 'Gallery',
  previousImage: 'Previous image',
  nextImage: 'Next image',
  showImage: (alt) => `Show ${alt}`,
  previewImage: (alt) => `Preview: ${alt}`,
  zoomIn: 'Zoom in',
  zoomOut: 'Zoom out',

  chartView: 'Chart',
  tableView: 'Table',
  chartTotal: 'Total',
  chartOther: 'Other',
  chartCategory: 'Category',
  chartValue: 'Value',
  chartShare: 'Share',
  chartSeries: 'Series',
  chartX: 'X',
  chartY: 'Y',
  chartTypeBar: 'Bar chart',
  chartTypeStackedBar: 'Stacked bar chart',
  chartTypeLine: 'Line chart',
  chartTypeArea: 'Area chart',
  chartTypeDoughnut: 'Doughnut chart',
  chartTypePie: 'Pie chart',
  chartTypeRadar: 'Radar chart',
  chartTypePolarArea: 'Polar area chart',
  chartTypeScatter: 'Scatter chart',
  chartDescription: (kind, series, items, min, max) =>
    `${kind} with ${series} series and ${items} ${items === 1 ? 'item' : 'items'}, values from ${min} to ${max}. The same data is in the table.`,
  chartAnnotations: (items) => `Marked: ${items}.`,
  chartPointSelected: (name) => `${name}, selected`,
  meterValue: (value, total) => `${value} of ${total}`,

  queryGroupAll: 'Match all of',
  queryGroupAny: 'Match any of',
  queryField: 'Field',
  queryValue: 'Value',
  addGroup: 'Add group',
  removeGroup: 'Remove group',
  queryRuleHint: 'Delete removes the rule. Alt and the up or down arrow move it.',
  queryRuleRemoved: (rule) => `${rule} removed. Press Control and Z to undo.`,
  queryRuleRestored: (rule) => `${rule} restored.`,
  queryTrue: 'Yes',
  queryFalse: 'No',
  queryAnd: 'and',
  queryOr: 'or',
  queryEmpty: 'No conditions',
  // Only the first letter is lowered: "Is IBAN" reads "is IBAN".
  queryRuleSummary: (field, mode, value) =>
    `${field} ${mode.charAt(0).toLocaleLowerCase('en')}${mode.slice(1)} ${value}`,
  queryRange: (min, max) => `${min} and ${max}`,
  queryIncomplete: 'Complete or remove the rules without a value.',

  kanbanColumnLabel: (title, count) => `${title}, ${count} ${count === 1 ? 'item' : 'items'}`,
  kanbanColumnLimit: (title, count, limit) =>
    `${title}, ${count} ${count === 1 ? 'item' : 'items'}, limit ${limit}`,
  kanbanCardHint:
    'Press Space to pick up the card. The arrow keys move it, Space drops it and Escape cancels.',
  kanbanPickedUp: (card, column) => `Picked up ${card} in ${column}`,
  dragHint:
    'Press Space to pick up. The arrow keys move between the drop zones, Space drops and Escape cancels.',
  dragPickedUp: (label) => `Picked up ${label}`,
  dragOver: (target) => `Over ${target}`,
  dragDropped: (label, target) => `${label} dropped on ${target}`,
  dragCanceled: (label) => `Drag cancelled. ${label} did not move`,
  dragNoTarget: 'No drop zone accepts this item',
  kanbanMoved: (column, position, total) => `Moved to ${column}, position ${position} of ${total}`,
  kanbanDropped: (card, column, position, total) =>
    `${card} dropped in ${column}, position ${position} of ${total}`,
  kanbanCanceled: (card, column) => `Move cancelled. ${card} is back in ${column}`,
  kanbanLimitReached: (column) => `${column} is at its limit`,
  sparklineSummary: (first, last, min, max, trend) =>
    `${trend}: first ${first}, last ${last}, lowest ${min}, highest ${max}`,
  sparklineTrendUp: 'Trend up',
  sparklineTrendDown: 'Trend down',
  sparklineTrendFlat: 'No change',
  sparklineWinLoss: (wins, losses) =>
    `${wins} ${wins === 1 ? 'win' : 'wins'}, ${losses} ${losses === 1 ? 'loss' : 'losses'}`,
  barcodeInvalid: (type) => `The value cannot be encoded as ${type}.`,
  qrCodeLabel: (value) => `QR code: ${value}`,
  qrCodeTooLong: 'The value is too long for a QR code.',
  signaturePad: 'Signature',
  signatureArea: 'Signature drawing area, empty',
  signatureAreaSigned: 'Signature drawing area, signed',
  signatureHint: 'Draw with a mouse, a pen or a finger.',
  signatureTypedHint: 'Or choose Type to type your name.',
  clearSignature: 'Clear signature',
  undo: 'Undo',
  drawSignature: 'Draw',
  typeSignature: 'Type',
  typeYourName: 'Type your name',
  signatureCleared: 'Signature cleared',
  strokeUndone: 'Last stroke removed',
  mentionSuggestions: 'Suggestions',
  chatMessages: 'Messages',
  chatEmpty: 'No messages yet',
  message: 'Message',
  send: 'Send',
  messageFrom: (name, time) => `${name} at ${time}:`,
  newMessage: (name, text) => `New message from ${name}: ${text}`,
  messageSending: 'Sending',
  messageSent: 'Sent',
  messageNotSent: 'Not sent',
  isTyping: (name) => `${name} is typing`,
  areTyping: (names) => `${names} are typing`,
  aiPrompt: 'Prompt',
  aiPromptPlaceholder: 'Ask or describe what you need',
  promptSuggestions: 'Prompt suggestions',
  generate: 'Generate',
  aiResponses: 'Responses',
  aiGenerating: 'Generating',
  aiResponseReady: 'Response ready',
  aiResponseFailed: 'The response failed.',
  copy: 'Copy',
  retry: 'Retry',
  stop: 'Stop',
  newMessages: (count) => `${count} new messages`,
  aiPromptShortcutHint: 'Press Control+Enter to send.',
  imageEditor: 'Image editor',
  imageTools: 'Image tools',
  imageCanvas: 'Edited image',
  imageEmpty: 'No image loaded.',
  imageDescription: (width, height, edits) => `Image ${width} × ${height} pixels. ${edits}`,
  imageNoEdits: 'No edits.',
  imageEditList: (edits) => `Edits: ${edits}.`,
  imageEditCrop: (width, height) => `cropped to ${width} × ${height}`,
  imageEditRotate: (degrees) => `rotated by ${degrees}°`,
  imageEditFlipHorizontal: 'flipped horizontally',
  imageEditFlipVertical: 'flipped vertically',
  imageEditResize: (width, height) => `resized to ${width} × ${height}`,
  imageEditAdjust: 'colors adjusted',
  imageEditAnnotations: (count) => `${count} ${count === 1 ? 'annotation' : 'annotations'}`,
  imageCrop: 'Crop',
  imageRotate: 'Rotate by angle',
  imageRotateLeft: 'Rotate left',
  imageRotateRight: 'Rotate right',
  imageFlipHorizontal: 'Flip horizontally',
  imageFlipVertical: 'Flip vertically',
  imageResize: 'Resize',
  imageAdjust: 'Adjust colors',
  imageAnnotate: 'Annotate',
  imageReset: 'Reset all edits',
  imageResetDone: 'All edits removed.',
  imageZoomFit: 'Fit to view',
  imageZoomActual: 'Actual size',
  apply: 'Apply',
  imageApplied: (tool) => `${tool} applied.`,
  imageAspectRatio: 'Aspect ratio',
  imageAspectFree: 'Free',
  imageCropArea: (width, height, x, y) => `Crop area ${width} × ${height} pixels at ${x}, ${y}`,
  imageCropHint:
    'Arrow keys move the crop area. Shift and arrow keys resize it. Enter applies, Escape cancels.',
  imageCropLiveHint: 'Arrow keys move the crop area. Shift and arrow keys resize it.',
  imageAngle: 'Angle',
  imageWidth: 'Width',
  imageHeight: 'Height',
  imageKeepRatio: 'Keep aspect ratio',
  imageBrightness: 'Brightness',
  imageContrast: 'Contrast',
  imageSaturation: 'Saturation',
  imageGrayscale: 'Grayscale',
  imageSepia: 'Sepia',
  imageShape: 'Shape',
  imagePen: 'Pen',
  imageRectangle: 'Rectangle',
  imageEllipse: 'Ellipse',
  imageArrow: 'Arrow',
  imageText: 'Text',
  imageStrokeWidth: 'Line width',
  imageColor: (index) => `Color ${index}`,
  imageAnnotationText: 'Annotation text',
  imageAddAnnotation: 'Add to the image',
  imageAnnotations: 'Annotations',
  imageAnnotationsEmpty: 'No annotations yet.',
  imageAnnotationItem: (kind, index) => `${kind} ${index}`,
  imageDeleteAnnotation: 'Delete annotation',
  imageAnnotationDeleted: (label) => `${label} deleted.`,
  imageAnnotateHint:
    'Draw on the image with a pointer, or choose a shape and press Add to the image. Delete removes the chosen annotation.',
  map: 'Map',
  mapHint:
    'Arrow keys move between the features, Enter selects. Shift and arrow keys pan, plus and minus zoom. Without features, the arrow keys pan.',
  mapResetView: 'Reset view',
  mapFeature: 'Feature',
  mapLayer: 'Layer',
  mapLegend: 'Legend',
  mapRange: (min, max) => `${min} to ${max}`,
  mapFeatureValue: (label, value) => `${label}: ${value}`,
  mapZoomLevel: (zoom) => `Zoom level ${zoom}`,
  spreadsheet: 'Spreadsheet',
  spreadsheetHint:
    'Type to replace the cell. F2 or Enter edits it. Shift and the arrow keys select a range. Alt, Shift and the arrow keys resize the column or the row.',
  spreadsheetFormulaBar: 'Formula bar',
  spreadsheetFormatting: 'Formatting',
  spreadsheetSheets: 'Sheets',
  spreadsheetCellInfo: (address, value, formula) =>
    formula ? `${address}, ${value}, formula ${formula}` : `${address}, ${value}`,
  spreadsheetBlank: 'blank',
  spreadsheetFunction: (name, args) => `${name} of ${args}`,
  spreadsheetRange: (from, to) => `${from} to ${to}`,
  spreadsheetSelected: (range) => `${range} selected`,
  spreadsheetEditing: (address) => `Editing ${address}`,
  spreadsheetCleared: (range) => `${range} cleared`,
  spreadsheetFilled: (range) => `Filled ${range}`,
  spreadsheetPasted: (range) => `Pasted into ${range}`,
  spreadsheetColumnWidth: (column, size) => `Column ${column} width ${size} pixels`,
  spreadsheetRowHeight: (row, size) => `Row ${row} height ${size} pixels`,
  spreadsheetNumberFormat: 'Number format',
  spreadsheetFormatGeneral: 'General',
  spreadsheetFormatNumber: 'Number',
  spreadsheetFormatPercent: 'Percent',
  spreadsheetFormatCurrency: 'Currency',
  spreadsheetFormatDate: 'Date',
  spreadsheetMoreDecimals: 'More decimal places',
  spreadsheetFewerDecimals: 'Fewer decimal places',
  spreadsheetBackground: 'Cell background',
  spreadsheetNoBackground: 'No background',
  colorBlue: 'Blue',
  colorGreen: 'Green',
  colorAmber: 'Amber',
  colorRed: 'Red',
  colorGrey: 'Grey',
  documentToolbar: 'Document tools',
  documentDefaultTitle: 'Document',
  documentPageOf: (page, total) => `Page ${page} of ${total}`,
  documentPageInput: 'Page number',
  documentPageCount: (total) => `of ${total}`,
  documentZoom: 'Zoom',
  documentFitWidth: 'Fit width',
  documentFitPage: 'Fit page',
  documentRotate: 'Rotate clockwise',
  documentThumbnails: 'Page thumbnails',
  documentSinglePage: 'Single page',
  fullScreen: 'Full screen',
  documentDownload: 'Download',
  documentPrint: 'Print',
  documentSearch: 'Search in document',
  previousResult: 'Previous result',
  nextResult: 'Next result',
  noResults: 'No results',
  documentSearchResults: (count, pages) =>
    `${count} ${count === 1 ? 'result' : 'results'} on ${pages} ${pages === 1 ? 'page' : 'pages'}`,
  documentLoadError: 'The document could not be loaded.',
  documentPageError: 'This page could not be shown.',
  ribbon: 'Ribbon',
  ribbonFile: 'File',
  ribbonCollapse: 'Collapse the ribbon',
  ribbonExpand: 'Expand the ribbon',
  ribbonKeyTipsHint: 'Press Alt or F10 to show the key tips.',
  ribbonKeyTipsShown: 'Key tips shown. Press a letter, or Escape to go back.',
  ribbonGroupOptions: (label) => `${label} options`,
  ribbonSplitMenu: (label) => `More ${label} options`,
  fileManager: 'File manager',
  fileFolders: 'Folders',
  fileContent: 'Folder content',
  fileToolbar: 'File actions',
  newFolder: 'New folder',
  upload: 'Upload',
  download: 'Download',
  open: 'Open',
  rename: 'Rename',
  delete: 'Delete',
  cut: 'Cut',
  paste: 'Paste',
  cancel: 'Cancel',
  create: 'Create',
  search: 'Search',
  sortBy: 'Sort by',
  fileViewDetails: 'Details view',
  fileViewIcons: 'Large icons',
  fileSize: 'Size',
  fileModified: 'Modified',
  fileType: 'Type',
  fileFolderType: 'Folder',
  folderName: 'Folder name',
  fileEmptyFolder: 'This folder is empty.',
  fileNoResults: 'No item matches the search.',
  fileDetailsPane: 'Item details',
  fileNoSelection: 'No item selected.',
  fileMoveNotAllowed: 'A folder cannot go into itself.',
  fileManagerHint:
    'Press F2 to rename, Delete to delete, Control+X, Control+C and Control+V to move and copy, Shift+F10 for the menu.',
  fileDeleteConfirm: (count) => `Delete ${count} ${count === 1 ? 'item' : 'items'}?`,
  fileItemsCut: (count) =>
    `${count} ${count === 1 ? 'item' : 'items'} cut. Press Control+V in the target folder.`,
  fileItemsCopied: (count) =>
    `${count} ${count === 1 ? 'item' : 'items'} copied. Press Control+V in the target folder.`,
  fileItemsMoved: (count, name) => `${count} ${count === 1 ? 'item' : 'items'} moved to ${name}`,
  fileItemsCopiedTo: (count, name) =>
    `${count} ${count === 1 ? 'item' : 'items'} copied to ${name}`,
  fileRoot: 'All files',
  diagram: 'Diagram',
  diagramHint:
    'Arrow keys move between nodes. Alt and an arrow key moves the selection, Shift, Alt and an arrow key resizes it. Enter edits the label, Delete removes, Control+Z undoes.',
  diagramNodes: 'Nodes',
  diagramConnections: 'Connections',
  diagramEditLabel: 'Node label',
  zoomToFit: 'Fit to content',
  redo: 'Redo',
  diagramConnection: (from, to) => `${from} to ${to}`,
  diagramConnected: (from, to) => `Connected ${from} to ${to}`,
  diagramNodeMoved: (label, x, y) => `${label} moved to ${x}, ${y}`,
  diagramNodeResized: (label, width, height) => `${label} resized to ${width} by ${height}`,
  diagramDeleted: (count) => `${count} ${count === 1 ? 'item' : 'items'} deleted`,
  diagramZoom: (percent) => `Zoom ${percent}%`,
  fileLoadError: 'The folder could not be loaded.',
  fileOperationError: 'The operation failed.',
  scheduler: 'Scheduler',
  schedulerView: 'View',
  viewDay: 'Day',
  viewWeek: 'Week',
  viewWorkWeek: 'Work week',
  viewMonth: 'Month',
  viewAgenda: 'Agenda',
  viewTimeline: 'Timeline',
  previousPeriod: 'Previous',
  nextPeriod: 'Next',
  allDay: 'All day',
  moreEvents: (count) => `+${count} more`,
  noEvents: 'No events',
  timeRange: (start, end) => `${start} to ${end}`,
  repeats: 'Repeats',
  eventCancelled: '(cancelled)',
  eventMoveHint: 'Alt and the arrow keys move it, Alt, Shift and the arrow keys change its length.',
  eventMoved: (label, when) => `${label} moved to ${when}`,
  eventResized: (label, when) => `${label} now ${when}`,
  changeCanceled: 'Change canceled',
  currentTime: 'Current time',
  newEvent: 'New event',
  editEvent: 'Edit event',
  title: 'Title',
  start: 'Start',
  end: 'End',
  resource: 'Resource',
  save: 'Save',
  deleteEvent: 'Delete event',
  endBeforeStart: 'The end must be after the start.',
  readOnly: 'Read only',
  // Gantt
  ganttTasks: 'Tasks',
  name: 'Name',
  duration: 'Duration',
  progress: 'Progress',
  durationDays: (count) => `${count} ${count === 1 ? 'day' : 'days'}`,
  percentComplete: (value) => `${value} percent`,
  milestone: 'Milestone',
  summaryTask: 'Summary task',
  dependencyFS: 'Finish to start',
  dependencySS: 'Start to start',
  dependencyFF: 'Finish to finish',
  dependencySF: 'Start to finish',
  dependsOn: (label) => `Depends on ${label}`,
  ganttMoveHint:
    'Alt and Left or Right move the task, Alt, Shift and Left or Right move its end, Alt and Up or Down change its progress.',
  // Pivot grid
  pivotGrid: 'Pivot table',
  pivotGrandTotal: 'Grand total',
  pivotTotalOf: (label) => `${label} total`,
  pivotBlank: '(blank)',
  pivotFields: 'Fields',
  pivotRows: 'Rows',
  pivotValues: 'Values',
  pivotFilters: 'Filters',
  pivotSettings: 'Pivot settings',
  pivotDropHere: 'Drop a field here',
  pivotMoveField: (label) => `Move ${label}`,
  pivotMoveTo: (area) => `Move to ${area}`,
  pivotMoved: (label, area) => `${label} moved to ${area}`,
  pivotDistinctCount: 'Distinct count',
  pivotAggregate: (label) => `Aggregate of ${label}`,
  pivotHint:
    'Arrow keys move between cells. Enter or Space expands or collapses a member. Enter on a value cell shows its records.',
  pivotQuarter: (quarter) => `Q${quarter}`,
  expandAll: 'Expand all',
  collapseAll: 'Collapse all',
  hierarchicalGrid: 'Hierarchical grid',
  hierarchicalLoadError: 'The rows could not be loaded.',
  hierarchicalChildGrid: (label, parent) => `${label} of ${parent}`,
  stopwatch: 'Stopwatch',
  timer: 'Timer',
  timerStart: 'Start',
  timerPause: 'Pause',
  timerResume: 'Resume',
  timerReset: 'Reset',
  stopwatchLap: 'Lap',
  stopwatchLaps: 'Laps',
  stopwatchLapLabel: (lap, time, total) => `Lap ${lap}: ${time}, total ${total}`,
  timerDone: 'Time is up',
};

/** Parameter names of the function entries, in call order (used for `{{ name }}` in translations). */
export const STAR_UI_TEXT_PARAMS: { readonly [K in keyof StarUiText]?: readonly string[] } = {
  ofTotal: ['index', 'total'],
  expandItem: ['label'],
  collapseItem: ['label'],
  removeItem: ['label'],
  moreCount: ['count'],
  tagAdded: ['label'],
  tagRemoved: ['label'],
  tagInvalid: ['label'],
  tagDuplicate: ['label'],
  tagLimit: ['max'],
  tagAddedInvalid: ['label'],
  tagEdit: ['label'],
  selectedItems: ['count'],
  resultsAvailable: ['count'],
  addCustomValue: ['label'],
  page: ['page'],
  pageReport: ['first', 'last', 'total'],
  filterBy: ['column'],
  selectRowOf: ['label'],
  filterMin: ['column'],
  filterMax: ['column'],
  filterMenu: ['column'],
  filterMenuActive: ['column'],
  filterRule: ['index'],
  removeRule: ['index'],
  editCell: ['column'],
  valueMin: ['min'],
  valueMax: ['max'],
  resizeColumn: ['column'],
  moveColumnEarlier: ['column'],
  moveColumnLater: ['column'],
  pinColumnStart: ['column'],
  pinColumnEnd: ['column'],
  unpinColumn: ['column'],
  selectColumn: ['column'],
  moreChoices: ['shown', 'total'],
  hideColumn: ['column'],
  skippedCells: ['count'],
  copiedCells: ['count'],
  pastedCells: ['count'],
  itemPosition: ['label', 'position', 'total'],
  itemsMoved: ['count', 'list'],
  dateShortcutsHint: ['keys'],
  paginationTop: ['label'],
  paginationBottom: ['label'],
  treeMovedBefore: ['label', 'target'],
  treeMovedAfter: ['label', 'target'],
  treeMovedInside: ['label', 'target'],
  treeMoveNotAllowed: ['label'],
  tileSize: ['label', 'columns', 'rows'],
  passwordRuleLength: ['min'],
  otpCharacter: ['position', 'total'],
  sliderMinimum: ['label'],
  sliderMaximum: ['label'],
  hexValue: ['label'],
  colorAreaValue: ['saturation', 'brightness'],
  hueValue: ['degrees'],
  fileMaxSize: ['size'],
  fileUpTo: ['count'],
  uploadingFile: ['name'],
  fileTypeNotAllowed: ['name'],
  fileTooLarge: ['name', 'max'],
  fileLimitReached: ['limit'],
  tabClose: ['label'],
  editorHeadingLevel: ['level'],
  editorCharacterCount: ['count', 'max'],
  editorCharactersLeft: ['count'],
  chartPoints: ['title'],
  chartPointLabel: ['series', 'label', 'value'],
  chartSecondaryAxis: ['label'],
  editorFormatting: ['label'],
  showImage: ['alt'],
  previewImage: ['alt'],
  meterValue: ['value', 'total'],
  chartAnnotations: ['items'],
  chartPointSelected: ['name'],
  chartDescription: ['kind', 'series', 'items', 'min', 'max'],
  queryRuleRemoved: ['rule'],
  queryRuleRestored: ['rule'],
  queryRuleSummary: ['field', 'mode', 'value'],
  queryRange: ['min', 'max'],
  kanbanColumnLabel: ['title', 'count'],
  kanbanColumnLimit: ['title', 'count', 'limit'],
  kanbanPickedUp: ['card', 'column'],
  dragPickedUp: ['label'],
  dragOver: ['target'],
  dragDropped: ['label', 'target'],
  dragCanceled: ['label'],
  kanbanMoved: ['column', 'position', 'total'],
  kanbanDropped: ['card', 'column', 'position', 'total'],
  kanbanCanceled: ['card', 'column'],
  kanbanLimitReached: ['column'],
  sparklineSummary: ['first', 'last', 'min', 'max', 'trend'],
  sparklineWinLoss: ['wins', 'losses'],
  barcodeInvalid: ['type'],
  qrCodeLabel: ['value'],
  messageFrom: ['name', 'time'],
  newMessage: ['name', 'text'],
  isTyping: ['name'],
  areTyping: ['names'],
  newMessages: ['count'],
  imageDescription: ['width', 'height', 'edits'],
  imageEditList: ['edits'],
  imageEditCrop: ['width', 'height'],
  imageEditRotate: ['degrees'],
  imageEditResize: ['width', 'height'],
  imageEditAnnotations: ['count'],
  imageApplied: ['tool'],
  imageCropArea: ['width', 'height', 'x', 'y'],
  imageColor: ['index'],
  imageAnnotationItem: ['kind', 'index'],
  imageAnnotationDeleted: ['label'],
  mapRange: ['min', 'max'],
  mapFeatureValue: ['label', 'value'],
  mapZoomLevel: ['zoom'],
  spreadsheetCellInfo: ['address', 'value', 'formula'],
  spreadsheetFunction: ['name', 'args'],
  spreadsheetRange: ['from', 'to'],
  spreadsheetSelected: ['range'],
  spreadsheetEditing: ['address'],
  spreadsheetCleared: ['range'],
  spreadsheetFilled: ['range'],
  spreadsheetPasted: ['range'],
  spreadsheetColumnWidth: ['column', 'size'],
  spreadsheetRowHeight: ['row', 'size'],
  documentPageOf: ['page', 'total'],
  documentPageCount: ['total'],
  documentSearchResults: ['count', 'pages'],
  ribbonGroupOptions: ['label'],
  ribbonSplitMenu: ['label'],
  fileDeleteConfirm: ['count'],
  fileItemsCut: ['count'],
  fileItemsCopied: ['count'],
  fileItemsMoved: ['count', 'name'],
  fileItemsCopiedTo: ['count', 'name'],
  diagramConnection: ['from', 'to'],
  diagramConnected: ['from', 'to'],
  diagramNodeMoved: ['label', 'x', 'y'],
  diagramNodeResized: ['label', 'width', 'height'],
  diagramDeleted: ['count'],
  diagramZoom: ['percent'],
  moreEvents: ['count'],
  timeRange: ['start', 'end'],
  eventMoved: ['label', 'when'],
  eventResized: ['label', 'when'],
  durationDays: ['count'],
  percentComplete: ['value'],
  dependsOn: ['label'],
  editorSourceUnclosed: ['name'],
  editorMatchCount: ['current', 'total'],
  editorReplaced: ['count'],
  editorWordCount: ['words', 'characters'],
  editorIssueCount: ['count'],
  editorIssueHeading: ['from', 'to'],
  editorIssueContrast: ['ratio'],
  pivotTotalOf: ['label'],
  pivotMoveField: ['label'],
  pivotMoveTo: ['area'],
  pivotMoved: ['label', 'area'],
  pivotAggregate: ['label'],
  pivotQuarter: ['quarter'],
  hierarchicalChildGrid: ['label', 'parent'],
};

export const STAR_UI_TEXT = new InjectionToken<StarUiText>('STAR_UI_TEXT', {
  providedIn: 'root',
  factory: () => STAR_UI_TEXT_DEFAULTS,
});

/** Overrides some or all built-in control texts with fixed values. */
export function provideStarUiText(overrides: Partial<StarUiText>): Provider {
  return { provide: STAR_UI_TEXT, useValue: { ...STAR_UI_TEXT_DEFAULTS, ...overrides } };
}

/**
 * Builds a `StarUiText` whose entries read `source()` on every access. When `source` reads a
 * signal, every OnPush control that renders a built-in text updates when that signal changes.
 * Entries that `source()` does not return fall back to the English default.
 *
 * Use it in a factory when the signal lives in a service:
 * `{ provide: STAR_UI_TEXT, useFactory: () => starUiTextFromSignal(inject(Language).text) }`.
 */
export function starUiTextFromSignal(source: () => Partial<StarUiText>): StarUiText {
  const text = {} as Record<string, unknown>;
  for (const name of Object.keys(STAR_UI_TEXT_DEFAULTS) as (keyof StarUiText)[]) {
    if (typeof STAR_UI_TEXT_DEFAULTS[name] === 'function') {
      text[name] = (...args: unknown[]) => {
        const entry = (source()[name] ?? STAR_UI_TEXT_DEFAULTS[name]) as (
          ...a: unknown[]
        ) => string;
        return entry(...args);
      };
    } else {
      Object.defineProperty(text, name, {
        enumerable: true,
        get: () => source()[name] ?? STAR_UI_TEXT_DEFAULTS[name],
      });
    }
  }
  return text as unknown as StarUiText;
}

/**
 * Provides the control texts from a function that reads a signal, so the language can change at
 * run time without a translation library:
 *
 * ```ts
 * const language = signal<'en' | 'de'>('en');
 * provideStarUiTextFromSignal(() => (language() === 'de' ? STAR_UI_TEXT_DE : STAR_UI_TEXT_DEFAULTS));
 * ```
 *
 * Do not spread a pack with getters into an object (`{ ...text }`): that reads every getter once and
 * freezes the result. Pass a function, as shown above.
 */
export function provideStarUiTextFromSignal(source: () => Partial<StarUiText>): Provider {
  return { provide: STAR_UI_TEXT, useFactory: () => starUiTextFromSignal(source) };
}
