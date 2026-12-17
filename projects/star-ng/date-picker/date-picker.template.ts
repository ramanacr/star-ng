/**
 * Template and host bindings shared by `star-date-picker`, `star-date-range-picker`,
 * `star-multi-date-picker` and `star-partial-date-picker` (see `StarDateInputBase`). Internal.
 */
export const STAR_DATE_TEMPLATE = `
  <div data-star-part="controlPanel" #control class="star-date__control" cdkOverlayOrigin #origin="cdkOverlayOrigin">
    <input data-star-part="input"
      #input
      type="text"
      class="star-date__input"
      autocomplete="off"
      [attr.inputmode]="inputMode()"
      aria-haspopup="dialog"
      [id]="inputId()"
      [attr.name]="name() || null"
      [value]="typed()"
      [attr.placeholder]="hint()"
      [disabled]="disabled()"
      [readOnly]="readonly() || readonlyInput()"
      [required]="required()"
      [attr.aria-label]="ariaLabel()"
      [attr.aria-controls]="open() ? panelId : null"
      [attr.aria-describedby]="fieldDescribedBy()"
      [attr.aria-busy]="fieldBusy()"
      [attr.aria-invalid]="showInvalid() || null"
      (input)="typed.set(input.value)"
      (click)="(readonlyInput() || openOnClick()) && togglePanel()"
      (keydown)="onInputKeydown($event)"
      (focus)="onInputFocus()"
      (blur)="onInputBlur()"
    />
    @if (showClear() && hasValue() && interactive()) {
      <button data-star-part="clearButton" type="button" class="star-select__icon-btn" [attr.aria-label]="text.clear" (click)="onClearClick()">
        <i data-star-part="clearIcon" class="ph-bold ph-x" aria-hidden="true"></i>
      </button>
    }
    @if (showButton()) {
      <button data-star-part="toggleButton"
        type="button"
        class="star-date__toggle"
        [disabled]="!interactive()"
        aria-haspopup="dialog"
        [attr.aria-label]="text.chooseDate"
        [attr.aria-expanded]="open()"
        [attr.aria-controls]="open() ? panelId : null"
        (click)="togglePanel()"
      >
        <i data-star-part="toggleIcon" class="ph-bold ph-calendar-blank" aria-hidden="true"></i>
      </button>
    }
  </div>

  @if (shortcutDescription(); as description) {
    <p class="star-sr-only" [id]="shortcutHintId">{{ description }}</p>
  }

  <ng-template
    cdkConnectedOverlay
    cdkConnectedOverlayUsePopover="inline"
    [cdkConnectedOverlayOrigin]="origin"
    [cdkConnectedOverlayOpen]="open() && !sheet.active()"
    [cdkConnectedOverlayPositions]="positions"
    [cdkConnectedOverlayPush]="true"
    [cdkConnectedOverlayViewportMargin]="viewportMargin"
    (attach)="onAttached()"
    (detach)="closePanel(false)"
    (overlayOutsideClick)="onOutsideClick($event)"
  >
    <ng-container *ngTemplateOutlet="panel" />
  </ng-template>

  <!-- touchUI / breakpoint: the same panel in a modal native dialog. Escape fires cancel; a click
       on the backdrop has the dialog itself as its target. The class star-dialog--block-scroll
       locks the page scroll while the sheet is open, as for star-dialog. -->
  @if (open() && sheet.active()) {
    <!-- eslint-disable-next-line @angular-eslint/template/click-events-have-key-events, @angular-eslint/template/interactive-supports-focus -->
    <dialog data-star-part="sheetPanel"
      #sheetDialog
      class="star-date__sheet star-dialog--block-scroll"
      [attr.aria-label]="text.chooseDate"
      (cancel)="onSheetCancel($event)"
      (click)="onSheetClick($event)"
    >
      <ng-container *ngTemplateOutlet="panel" />
    </dialog>
  }

  <ng-template #panel>
    <div starPart="panel"
      class="star-panel star-date__panel"
      (animate.leave)="leavePanel($event)"
      [class.star-date__panel--time]="timeEnabled()"
      [class.star-date__panel--clock]="timeEnabled() && timePanel() === 'clock'"
      [class.star-date__panel--months]="numberOfMonths() > 1"
      [class.star-date__panel--sheet]="sheet.active()"
      [attr.role]="sheet.active() ? null : 'dialog'"
      [id]="panelId"
      [attr.aria-label]="sheet.active() ? null : text.chooseDate"
      (keydown)="onPanelKeydown($event)"
    >
      @if (headerSlot(); as header) {
        <div data-star-part="headerSlotPanel" class="star-panel__header">
          <ng-container *ngTemplateOutlet="header" />
        </div>
      }
      @if (precisionOptions(); as options) {
        @if (options.length > 1) {
          <!-- star-partial-date-picker: how much of the date the user knows. Native radio
               buttons: the arrow keys move the choice, in both directions. -->
          <div data-star-part="precisionPanel" class="star-date__precision" role="radiogroup" [attr.aria-label]="text.datePrecision">
            @for (option of options; track option.value) {
              <label data-star-part="precisionOption" class="star-date__precision-option">
                <input data-star-part="precisionInput"
                  type="radio"
                  class="star-date__precision-radio"
                  [name]="panelId + '-precision'"
                  [value]="option.value"
                  [checked]="option.checked"
                  (change)="choosePrecision(option.value)"
                />
                <span data-star-part="precisionLabel">{{ option.label }}</span>
              </label>
            }
          </div>
        }
      }
      <star-calendar
        [mode]="mode"
        [selected]="calendarSelected()"
        [range]="calendarRange()"
        [defaultDate]="defaultDate()"
        [selectedDates]="calendarDates()"
        [granularity]="granularity()"
        [numberOfMonths]="numberOfMonths()"
        [showWeek]="showWeek()"
        [showOtherMonths]="showOtherMonths()"
        [selectOtherMonths]="selectOtherMonths()"
        [specialDates]="specialDates()"
        [minDate]="minDate()"
        [maxDate]="maxDate()"
        [disabledDates]="disabledDates()"
        [disabledDays]="disabledDays()"
        [dateDisabled]="dateDisabled()"
        [firstDayOfWeek]="firstDayOfWeek()"
        [locale]="locale()"
        [dateTemplate]="dateSlot()"
        [decadeTemplate]="decadeSlot()"
        (dateSelect)="onDateSelect($event)"
        (monthChange)="monthChange.emit($event)"
        (yearChange)="yearChange.emit($event)"
        (viewChange)="viewChange.emit($event)"
      />
      @if (timeEnabled()) {
        <div data-star-part="timeText" class="star-date__time">
          @for (field of timeFields(); track field.label) {
            <div data-star-part="timePanel" class="star-date__time-field" role="group" [attr.aria-label]="field.label">
              <span data-star-part="timeLabel" class="star-date__time-label" aria-hidden="true">{{ field.label }}</span>
              @if (timePanel() === 'clock') {
                <star-time-clock
                  [value]="field.value || null"
                  [min]="field.min"
                  [max]="field.max"
                  [stepHour]="stepHour()"
                  [stepMinute]="timeStep() / 60"
                  [stepSecond]="stepSecond()"
                  [showSeconds]="showSeconds()"
                  [hourFormat]="hourFormat()"
                  [disabled]="!field.value"
                  (valueChange)="$event && field.set($event)"
                />
              } @else {
                <star-time-columns
                  [value]="field.value || null"
                  [min]="field.min"
                  [max]="field.max"
                  [stepHour]="stepHour()"
                  [stepMinute]="timeStep() / 60"
                  [stepSecond]="stepSecond()"
                  [showSeconds]="showSeconds()"
                  [hourFormat]="hourFormat()"
                  [disabled]="!field.value"
                  [cellTemplate]="timeCellSlot()"
                  (valueChange)="$event && field.set($event)"
                />
              }
            </div>
          }
        </div>
        <div data-star-part="footerPanel" class="star-date__done">
          <button data-star-part="doneButton" type="button" class="star-btn star-btn--primary star-btn--sm" (click)="closePanel()">{{ text.done }}</button>
        </div>
      }
      @if (showButtonBar()) {
        <div data-star-part="barPanel" class="star-date__bar">
          @if (buttonBarSlot(); as custom) {
            <ng-container *ngTemplateOutlet="custom; context: buttonBarContext" />
          } @else {
            <button data-star-part="todayButton" type="button" class="star-btn star-btn--ghost star-btn--sm" (click)="today()">{{ text.today }}</button>
            <button data-star-part="footerClearButton" type="button" class="star-btn star-btn--ghost star-btn--sm" (click)="onClearClick()">{{ text.clear }}</button>
          }
        </div>
      }
      <!-- The footer is last, below the button bar. PrimeNG \`#footer\` template. -->
      @if (footerSlot(); as footer) {
        <div data-star-part="footerSlotPanel" class="star-panel__footer">
          <ng-container *ngTemplateOutlet="footer" />
        </div>
      }
    </div>
  </ng-template>
`;

export const STAR_DATE_HOST = {
  class: 'star-date',
  '[class.star-date--open]': 'open()',
  '[class.star-date--disabled]': 'disabled()',
  '[class.star-date--invalid]': 'showInvalid()',
  '[class.star-date--sm]': "size() === 'sm'",
  '[class.star-date--filled]': "variant() === 'filled'",
  '[class.star-date--no-button]': '!showButton()',
};
