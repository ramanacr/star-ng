import { ChangeDetectionStrategy, Component, signal, ViewEncapsulation } from '@angular/core';
import { form, FormField, required, validate } from '@angular/forms/signals';
import { RouterLink } from '@angular/router';
import { StarFooterTemplate, StarHeaderTemplate } from '@star-ng/ui/core';
import {
  isoDay,
  sameDay,
  starComparePartialDates,
  StarDatePicker,
  StarDateRange,
  StarDateRangePicker,
  StarDateShortcuts,
  StarDateTemplate,
  StarMultiDatePicker,
  StarPartialDate,
  StarPartialDatePicker,
  StarSpecialDate,
} from '@star-ng/ui/date-picker';
import { StarField } from '@star-ng/ui/field';
import { DOCS, DocsRow } from '../shared/docs';

@Component({
  selector: 'docs-date-picker-page-content',
  imports: [
    DOCS,
    RouterLink,
    StarDatePicker,
    StarDateRangePicker,
    StarMultiDatePicker,
    StarPartialDatePicker,
    StarDateTemplate,
    StarHeaderTemplate,
    StarFooterTemplate,
    StarField,
    FormField,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <docs-page
      heading="Date picker"
      lead="An input with a calendar popup. The user types a date or picks it in the calendar. There are four components: one date (star-date-picker), a range (star-date-range-picker), several single days (star-multi-date-picker) and a date that may be known only to the month or the year (star-partial-date-picker). Typed text follows the order of day, month and year of the locale."
      importFrom="import { StarDatePicker, StarDateRangePicker, StarMultiDatePicker, StarPartialDatePicker } from '@star-ng/ui/date-picker';"
    >
      <docs-example
        heading="Single date"
        source="date-picker/basic"
        [script]="basicScript"
        note="The value is a Date at local midnight, or null. firstDayOfWeek='1' starts the week on Monday. showButtonBar adds the Today and Clear buttons. Arrow down on the field, or the calendar button, opens the popup (showButton='false' leaves the button out)."
      >
        <div class="docs-stack">
          <star-date-picker
            [(value)]="delivery"
            locale="en-GB"
            [firstDayOfWeek]="1"
            ariaLabel="Delivery date"
            showButtonBar
          />
          <p class="docs-output" role="status">Delivery: {{ iso(delivery()) }}</p>
        </div>
      </docs-example>

      <docs-example
        heading="Date range"
        source="date-picker/range"
        [script]="rangeScript"
        note="The value is { start, end }. The first click sets the start, the second click sets the end. If the second click is on an earlier day, the two days swap. The popup closes after the second click."
      >
        <div class="docs-stack">
          <star-date-range-picker [(value)]="booking" locale="en-GB" ariaLabel="Booking range" />
          <p class="docs-output" role="status">
            Booking: {{ iso(booking()?.start) }} to {{ iso(booking()?.end) }}
          </p>
        </div>
      </docs-example>

      <docs-example
        heading="Several days"
        source="date-picker/multiple"
        [script]="multipleScript"
        note="A click adds a day or removes it, and the popup stays open. The value is a list in date order. maxDates limits the number of days (0 means no limit)."
      >
        <div class="docs-stack">
          <star-multi-date-picker
            [(value)]="visits"
            [maxDates]="4"
            locale="en-GB"
            ariaLabel="Visit days"
            showClear
          />
          <p class="docs-output" role="status">Days: {{ visits().length }}</p>
        </div>
      </docs-example>

      <docs-example
        heading="Minimum, maximum and disabled dates"
        source="date-picker/limits"
        [script]="limitsScript"
        note="minDate and maxDate limit the choice. disabledDays takes weekday numbers (0 is Sunday). disabledDates takes single days. dateDisabled takes a function for any other rule. Disabled days cannot be chosen with the mouse, the keyboard or typed text."
      >
        <div class="docs-stack">
          <star-date-picker
            [(value)]="slot"
            [minDate]="minDate"
            [maxDate]="maxDate"
            [disabledDays]="weekend"
            [disabledDates]="closedDays"
            [dateDisabled]="isMonthStart"
            locale="en-GB"
            ariaLabel="Pick-up date"
          />
          <p class="docs-output" role="status">Pick-up: {{ iso(slot()) }}</p>
        </div>
      </docs-example>

      <docs-example
        heading="Without the calendar button"
        source="date-picker/no-button"
        [script]="noButtonScript"
        note="showButton='false' leaves out the calendar button, and the text field takes its width. The popup still opens with Arrow down or Alt + Arrow down in the field, and from code with openPanel() (here the Open calendar button outside the field). openOnClick also opens it with a click in the field; a second click closes it. Set both for the app with provideStarDatePickerDefaults({ showButton: false, openOnClick: true })."
      >
        <div class="docs-stack">
          <star-date-picker
            [(value)]="plainDate"
            [showButton]="false"
            openOnClick
            locale="en-GB"
            ariaLabel="Order date, opens on click"
          />
          <div class="docs-row">
            <star-date-picker
              #keyedPicker
              [(value)]="keyedDate"
              [showButton]="false"
              locale="en-GB"
              ariaLabel="Order date, keyboard only"
            />
            <button
              type="button"
              class="star-btn star-btn--secondary"
              (click)="keyedPicker.openPanel()"
            >
              Open calendar
            </button>
          </div>
          <p class="docs-output" role="status">
            On click: {{ iso(plainDate()) }}. Keyboard: {{ iso(keyedDate()) }}
          </p>
        </div>
      </docs-example>

      <docs-example
        heading="Default month"
        source="date-picker/default-date"
        [script]="defaultDateScript"
        note="defaultDate is the month that the popup shows while the value is empty, for dates that are usually far from today. It never sets the value. Both fields open on September 2027. A date outside minDate and maxDate opens the nearest allowed month: the second field allows dates up to 30 June 2027 only, so it opens on June 2027. With a value, the popup opens on the month of the value. The input is on the single, the range and the multiple-date picker."
      >
        <div class="docs-stack">
          <star-date-picker
            [(value)]="plannedDate"
            [defaultDate]="plannedMonth"
            locale="en-GB"
            ariaLabel="Planned date"
            showClear
          />
          <star-date-range-picker
            [(value)]="plannedRange"
            [defaultDate]="plannedMonth"
            [maxDate]="periodEnd"
            locale="en-GB"
            ariaLabel="Planned period"
            showClear
          />
          <p class="docs-output" role="status">
            Planned: {{ iso(plannedDate()) }}. Period: {{ iso(plannedRange()?.start) }} to
            {{ iso(plannedRange()?.end) }}
          </p>
        </div>
      </docs-example>

      <docs-example
        heading="Locale and first day of the week"
        source="date-picker/locale"
        note="locale sets the month and weekday names and the order of the typed date. The first day of the week follows the locale. firstDayOfWeek overrides it (0 is Sunday). showWeek adds ISO 8601 week numbers, numberOfMonths shows more months side by side."
      >
        <div class="docs-stack">
          <star-date-picker
            [value]="germanDate"
            locale="de-DE"
            [firstDayOfWeek]="1"
            showWeek
            ariaLabel="Lieferdatum"
          />
          <star-date-picker
            [value]="americanDate"
            locale="en-US"
            [firstDayOfWeek]="0"
            [numberOfMonths]="2"
            ariaLabel="Delivery date (US)"
          />
        </div>
      </docs-example>

      <docs-example
        heading="Typed input and format"
        source="date-picker/format"
        [script]="formatScript"
        note="The user can type the date in the order of the locale (20/11/2026 for en-GB) or as ISO text (2026-11-20). A valid and allowed date sets the value when the user presses Enter or leaves the field. Other text goes back to the last value. dateFormat takes Intl.DateTimeFormat options for the shown text. readonlyInput turns off typing."
      >
        <div class="docs-stack">
          <star-date-picker
            [(value)]="invoiceDate"
            locale="en-GB"
            [dateFormat]="longFormat"
            ariaLabel="Invoice date"
            placeholder="dd/mm/yyyy"
          />
          <star-date-picker
            [value]="invoiceDate()"
            locale="en-GB"
            readonlyInput
            ariaLabel="Invoice date, pick only"
          />
          <p class="docs-output" role="status">Invoice: {{ iso(invoiceDate()) }}</p>
        </div>
      </docs-example>

      <docs-example
        heading="Opening hours"
        source="date-picker/time-limits"
        [script]="timeLimitsScript"
        note="minTime and maxTime limit the time of every day with showTime, as HH:mm or HH:mm:ss text: here a visit from 08:00 to 18:30. The columns disable the other times, typed text outside them is not taken, and a new day keeps its time inside them. They add to minDate and maxDate."
      >
        <div class="docs-stack">
          <star-date-picker
            [(value)]="visit"
            locale="en-GB"
            showTime
            minTime="08:00"
            maxTime="18:30"
            [stepMinute]="15"
            ariaLabel="Site visit"
          />
          <p class="docs-output" role="status">Visit: {{ iso(visit()) }} {{ clock(visit()) }}</p>
        </div>
      </docs-example>

      <docs-example
        heading="Display and input formats"
        source="date-picker/display-input-format"
        [script]="displayFormatScript"
        note="displayFormat sets the text while the field does not have the focus (a long date here). inputFormat sets the text while the user edits it; typed text is read in the order of day, month and year of that format, and the month names of the locale are accepted too (3 December 2026). Both default to dateFormat. keepInvalid keeps typed text that is not a date: the field is marked invalid and the value becomes null, so a required check fails."
      >
        <div class="docs-stack">
          <star-date-picker
            [(value)]="dueDate"
            locale="en-GB"
            [displayFormat]="displayLong"
            [inputFormat]="inputNumeric"
            keepInvalid
            ariaLabel="Invoice due date"
          />
          <p class="docs-output" role="status">Due: {{ iso(dueDate()) }}</p>
        </div>
      </docs-example>

      <docs-example
        heading="Fixed date pattern"
        source="date-picker/date-pattern"
        [script]="datePatternScript"
        note="datePattern sets one fixed pattern for the shown text and for typed text, for example dd-MMM-yyyy (05-Nov-2026) with the short month name of the locale. It wins over dateFormat, displayFormat and inputFormat. With showTime the picker adds HH:mm (hh:mm a with hourFormat='12'). Typed text may use any case, the long name or the number of the month, and other separators: 05-nov-2026 09:26 is read too. Tokens: d, dd, M, MM, MMM, MMMM, yy, yyyy, H, HH, h, hh, mm, ss, a; text in single quotes is literal. Set it for the whole app with provideStarDatePickerDefaults({ datePattern: 'dd-MMM-yyyy' })."
      >
        <div class="docs-stack">
          <star-date-picker
            [(value)]="dispatchAt"
            locale="en-US"
            datePattern="dd-MMM-yyyy"
            dataType="string"
            showTime
            ariaLabel="Dispatch time"
          />
          <star-date-range-picker
            [(value)]="projectPhase"
            locale="en-US"
            datePattern="dd-MMM-yyyy"
            ariaLabel="Project phase"
          />
          <p class="docs-output" role="status">
            Dispatch: {{ dispatchAt() ?? 'none' }}. Phase:
            {{ iso(projectPhase()?.start ?? null) }} to {{ iso(projectPhase()?.end ?? null) }}
          </p>
        </div>
      </docs-example>

      <docs-example
        heading="ISO text values"
        source="date-picker/data-type"
        [script]="dataTypeScript"
        note="dataType='string' gives ISO text instead of Date objects: yyyy-mm-dd, or yyyy-mm-ddTHH:mm (with seconds when showSeconds is on) with showTime. The text is a local date without a time zone, the form that a JSON API often uses. The range and the multiple-date picker have dataType too."
      >
        <div class="docs-stack">
          <star-date-picker
            [(value)]="issuedOn"
            locale="en-GB"
            dataType="string"
            ariaLabel="Invoice issued on"
          />
          <star-date-range-picker
            [(value)]="billingPeriod"
            locale="en-GB"
            dataType="string"
            ariaLabel="Billing period"
          />
          <p class="docs-output" role="status">
            Issued: {{ issuedOn() ?? 'none' }}. Period: {{ billingPeriod()?.start ?? 'none' }} to
            {{ billingPeriod()?.end ?? 'none' }}
          </p>
        </div>
      </docs-example>

      <docs-example
        heading="Date and time"
        source="date-picker/time"
        [script]="timeScript"
        note="showTime adds hour and minute columns to the popup: a StarNG panel, not the time popup of the browser. The value keeps hours and minutes, and the popup stays open until the user chooses Done. stepMinute sets the minute step of the column. hourFormat='12' shows 2:30 pm in the text and adds an am / pm column. The range picker has showTime too (start 00:00, end 23:59 by default), with a start and an end time. With showTime, minDate and maxDate also limit the time: the columns disable the times outside the limits."
      >
        <div class="docs-stack">
          <star-date-picker
            [(value)]="meeting"
            locale="en-GB"
            showTime
            [stepMinute]="15"
            ariaLabel="Meeting start"
          />
          <p class="docs-output" role="status">
            Meeting: {{ iso(meeting()) }} {{ clock(meeting()) }}
          </p>
        </div>
      </docs-example>

      <docs-example
        heading="Date range and time"
        source="date-picker/time-range"
        [script]="shiftScript"
        note="The range picker with showTime has a start and an end time. On a wide screen the time columns are next to the calendar, so the popup stays short enough for a small window."
      >
        <div class="docs-stack">
          <star-date-range-picker
            [(value)]="shift"
            locale="en-GB"
            showTime
            [stepMinute]="15"
            ariaLabel="Shift"
          />
          <p class="docs-output" role="status">
            Shift: {{ iso(shift()?.start) }} {{ clock(shift()?.start) }} to {{ iso(shift()?.end) }}
            {{ clock(shift()?.end) }}
          </p>
        </div>
      </docs-example>

      <docs-example
        heading="Date and time on a clock face"
        source="date-picker/time-clock"
        [script]="clockScript"
        note="timePanel='clock' replaces the time columns with the clock face of the time picker, below the calendar: pick or drag the hour on the dial, then the minutes. It waits for a date, as the columns do. A range gets a start and an end clock. Set it for every picker of the app, the time picker included, with provideStarDatePickerDefaults({ timePanel: 'clock' })."
      >
        <div class="docs-stack">
          <star-date-picker
            [(value)]="appointment"
            locale="en-GB"
            showTime
            timePanel="clock"
            hourFormat="12"
            [stepMinute]="5"
            ariaLabel="Appointment"
          />
          <p class="docs-output" role="status">
            Appointment: {{ iso(appointment()) }} {{ clock(appointment()) }}
          </p>
        </div>
      </docs-example>

      <docs-example
        heading="Seconds and steps"
        source="date-picker/seconds"
        [script]="secondsScript"
        note="showSeconds adds a second column, and the text shows hh:mm:ss. stepHour, stepMinute and stepSecond set the values of the hour, minute and second columns (PrimeNG stepHour, stepMinute and stepSecond). Typed text with seconds is read in both clocks, for example 17/11/2026 14:30:15 or 17/11/2026 2:30:15 pm."
      >
        <div class="docs-stack">
          <star-date-picker
            [(value)]="invoiceSent"
            locale="en-GB"
            showTime
            showSeconds
            [stepHour]="1"
            [stepMinute]="5"
            [stepSecond]="15"
            ariaLabel="Invoice sent at"
          />
          <p class="docs-output" role="status">
            Sent: {{ iso(invoiceSent()) }} {{ clock(invoiceSent(), true) }}
          </p>
        </div>
      </docs-example>

      <docs-example
        heading="Special dates"
        source="date-picker/special-dates"
        [script]="specialScript"
        note="specialDates marks days in the calendar with a dot, for example holidays and invoice due dates. The accessible name of the day gets the kind and the label, for example 'Holiday: Company day'. See the calendar page for the details."
      >
        <div class="docs-stack">
          <star-date-picker
            [(value)]="paymentDate"
            locale="en-GB"
            [specialDates]="companyDays"
            ariaLabel="Payment date"
          />
          <p class="docs-output" role="status">Payment: {{ iso(paymentDate()) }}</p>
        </div>
      </docs-example>

      <docs-example
        heading="Events"
        source="date-picker/events"
        [script]="eventsScript"
        note="todayClick gives the date of today when the user chooses Today, and clearClick tells when the user chooses Clear (in the button bar or the clear button of the field). monthChange, yearChange and viewChange come from the calendar in the popup, as on the calendar."
      >
        <div class="docs-stack">
          <star-date-picker
            [(value)]="eventsDate"
            locale="en-GB"
            showButtonBar
            showClear
            (todayClick)="lastEvent.set('Today')"
            (clearClick)="lastEvent.set('Clear')"
            (monthChange)="lastEvent.set('Month ' + $event.month + '/' + $event.year)"
            ariaLabel="Invoice review date"
          />
          <p class="docs-output" role="status">Last event: {{ lastEvent() }}</p>
        </div>
      </docs-example>

      <docs-example
        heading="Touch mode"
        source="date-picker/touch"
        [script]="touchScript"
        note="touchUI opens the popup as a modal sheet in the middle of the window, in a native dialog with a backdrop and larger days. breakpoint='640px' does the same only when the window is 640px wide or less, and keeps the popover on a wider window. The keyboard model does not change; Escape and a click on the backdrop close the sheet."
      >
        <div class="docs-stack">
          <star-date-picker
            [(value)]="touchDate"
            locale="en-GB"
            touchUI
            ariaLabel="Delivery date, touch"
          />
          <star-date-picker
            [(value)]="touchDate"
            locale="en-GB"
            breakpoint="640px"
            ariaLabel="Delivery date, small window"
          />
          <p class="docs-output" role="status">Delivery: {{ iso(touchDate()) }}</p>
        </div>
      </docs-example>

      <docs-example
        heading="Month and year views"
        source="date-picker/views"
        note="view='month' or view='year' chooses a month or a year. The value is the first day of it, and the text is mm/yyyy or yyyy. In the day view, a click on the month name or the year in the popup header opens the month or the year view for a fast jump."
      >
        <div class="docs-stack">
          <star-date-picker
            [(value)]="reportMonth"
            view="month"
            locale="en-GB"
            ariaLabel="Report month"
          />
          <star-date-picker
            [(value)]="reportYear"
            view="year"
            locale="en-GB"
            ariaLabel="Report year"
          />
          <p class="docs-output" role="status">
            Month: {{ iso(reportMonth()) }}, year: {{ iso(reportYear()) }}
          </p>
        </div>
      </docs-example>

      <docs-example
        heading="Partial dates"
        source="date-picker/partial"
        [script]="partialScript"
        note="star-partial-date-picker takes a full date, a month and year, or a year only, for a date that the user does not know to the day. The value keeps its precision: { year, month, day } with null for an unknown part (month is 1 to 12). Typed text sets the precision: 14-Apr-2026 is a full date, MAR-2026 a month and year, 1981 a year; ISO text (2026-04, 2026) is read too. The text shows only the known parts, never an invented day. In the popup, the Precision radio group chooses the day, month or year view, and opens on the precision of the value; a pick sets the value at that precision. precisions limits the choice: the second field takes a month and year or a year only."
      >
        <div class="docs-stack">
          <star-partial-date-picker
            [(value)]="firstNoticed"
            locale="en-US"
            datePattern="dd-MMM-yyyy"
            showButtonBar
            showClear
            ariaLabel="First noticed"
          />
          <star-partial-date-picker
            [(value)]="servicePeriod"
            locale="en-GB"
            [precisions]="['month', 'year']"
            ariaLabel="Service month or year"
          />
          <p class="docs-output" role="status">
            First noticed: {{ json(firstNoticed()) }}. Service: {{ json(servicePeriod()) }}
          </p>
        </div>
      </docs-example>

      <docs-example
        heading="Partial date states and limits"
        source="date-picker/partial-states"
        [script]="partialStatesScript"
        note="An empty field, a value of each precision, a value with an impossible part (month 13: marked invalid and shown empty), a disabled and a read-only field. minDate and maxDate compare at the precision of the value: with minDate 15 March 2026, Mar-2026 is allowed and Feb-2026 is not. keepInvalid keeps typed text that is not a date (31-Apr-2026), marked invalid."
      >
        <div class="docs-stack">
          <star-partial-date-picker locale="en-US" datePattern="dd-MMM-yyyy" ariaLabel="Empty" />
          <star-partial-date-picker
            [value]="fullDate"
            locale="en-US"
            datePattern="dd-MMM-yyyy"
            ariaLabel="Full date"
          />
          <star-partial-date-picker
            [value]="monthOnly"
            locale="en-US"
            datePattern="dd-MMM-yyyy"
            ariaLabel="Month and year"
          />
          <star-partial-date-picker
            [value]="yearOnly"
            locale="en-US"
            datePattern="dd-MMM-yyyy"
            ariaLabel="Year only"
          />
          <star-partial-date-picker
            [value]="impossible"
            locale="en-US"
            datePattern="dd-MMM-yyyy"
            ariaLabel="Impossible month"
          />
          <star-partial-date-picker
            [value]="monthOnly"
            disabled
            locale="en-US"
            datePattern="dd-MMM-yyyy"
            ariaLabel="Disabled partial date"
          />
          <star-partial-date-picker
            [value]="monthOnly"
            readonly
            locale="en-US"
            datePattern="dd-MMM-yyyy"
            ariaLabel="Read-only partial date"
          />
          <star-partial-date-picker
            [(value)]="limited"
            [minDate]="partialMin"
            [maxDate]="partialMax"
            keepInvalid
            locale="en-US"
            datePattern="dd-MMM-yyyy"
            ariaLabel="Between 15 March and 10 June 2026"
          />
          <p class="docs-output" role="status">Limited: {{ json(limited()) }}</p>
        </div>
      </docs-example>

      <docs-example
        heading="Start and stop with partial dates"
        source="date-picker/partial-compare"
        [script]="partialCompareScript"
        note="starComparePartialDates(a, b) compares two partial dates at the coarser precision of the two: negative when a is before b, 0 when they are the same at that precision. So a start in 2026 and a stop on 14 April 2026 are in order, and a stop in February 2026 is before a start in March 2026. Here a Signal Forms validator on the stop uses it; star-field shows the error after the user leaves the field."
      >
        <div class="docs-stack">
          <star-field label="Start" for="partial-start" [state]="period.start()">
            <star-partial-date-picker
              inputId="partial-start"
              [formField]="period.start"
              locale="en-US"
              datePattern="dd-MMM-yyyy"
            />
          </star-field>
          <star-field label="Stop" for="partial-stop" [state]="period.stop()">
            <star-partial-date-picker
              inputId="partial-stop"
              [formField]="period.stop"
              locale="en-US"
              datePattern="dd-MMM-yyyy"
            />
          </star-field>
          <p class="docs-output" role="status">Valid: {{ period().valid() }}</p>
        </div>
      </docs-example>

      <docs-example
        heading="Keyboard shortcuts in the partial date picker"
        source="date-picker/partial-shortcuts"
        [script]="partialShortcutsScript"
        note="star-partial-date-picker has the same keys and rules. It is one text field, so the keys work when that field is empty: the value is the full date, with the day, the month and the year (14-Nov-2026), as a pick of a day in the calendar sets it. In a field that has text, the letter is typed. The picker does nothing, and announces it, when the day is outside minDate and maxDate or is disabled, or when precisions has no 'day'. The second field here takes a month and year or a year only, so a key does nothing in it except the announcement."
      >
        <div class="docs-stack">
          <star-partial-date-picker
            [(value)]="shortcutPartial"
            locale="en-US"
            datePattern="dd-MMM-yyyy"
            showClear
            ariaLabel="Partial date with shortcuts"
          />
          <star-partial-date-picker
            [(value)]="shortcutPartialMonth"
            locale="en-GB"
            [precisions]="['month', 'year']"
            ariaLabel="Partial month or year with shortcuts"
          />
          <p class="docs-output" role="status">
            Full date: {{ json(shortcutPartial()) }}. Month or year:
            {{ json(shortcutPartialMonth()) }}.
          </p>
        </div>
      </docs-example>

      <docs-example
        heading="Sizes and states"
        source="date-picker/states"
        note="size='sm' makes the control smaller. A disabled picker takes no focus. A read-only picker keeps its value and does not open. showClear adds a clear button while there is a value."
      >
        <div class="docs-stack">
          <star-date-picker size="sm" locale="en-GB" ariaLabel="Small date picker" />
          <star-date-picker disabled locale="en-GB" ariaLabel="Disabled date picker" />
          <star-date-picker
            [value]="delivery()"
            readonly
            locale="en-GB"
            ariaLabel="Read-only date picker"
          />
        </div>
      </docs-example>

      <docs-example
        heading="Slots"
        source="date-picker/slots"
        [script]="slotsScript"
        note="Content child templates change parts of the popup. starDate replaces the content of a day button and gets the date, today, selected, disabled and outside: here a dot marks the days when an invoice is due. The button keeps its accessible name, so a screen reader does not announce the dot: give the information in text too. starHeader adds content above the calendar and starFooter at the bottom of the popup, below the button bar. The template applies to the calendar of all three pickers, and to every month when numberOfMonths is 2 or more. Do not put buttons or links in starDate: the calendar owns the focus and the keys."
      >
        <div class="docs-stack">
          <star-date-picker
            [(value)]="payDate"
            locale="en-GB"
            [firstDayOfWeek]="1"
            showButtonBar
            ariaLabel="Payment date"
          >
            <ng-template starHeader> Invoices due in November 2026 </ng-template>
            <ng-template starDate let-date>
              <span class="docs-due" [class.docs-due--marked]="isDue(date)">{{
                date.getDate()
              }}</span>
            </ng-template>
            <ng-template starFooter> A dot marks a due date: 5, 12 and 26 November. </ng-template>
          </star-date-picker>
          <p class="docs-output" role="status">Payment date: {{ iso(payDate()) }}</p>
        </div>
      </docs-example>

      <docs-example
        heading="Signal Forms"
        source="date-picker/form"
        [script]="formScript"
        note="All three pickers are Signal Forms controls: bind them with formField. Pass the field state to star-field and the error shows after the user leaves the control."
      >
        <div class="docs-stack">
          <star-field label="Delivery date" for="date-form-delivery" [state]="order.deliveryDate()">
            <star-date-picker
              inputId="date-form-delivery"
              [formField]="order.deliveryDate"
              locale="en-GB"
              [minDate]="minDate"
              ariaLabel="Required delivery date"
            />
          </star-field>
          <p class="docs-output" role="status">Valid: {{ order().valid() }}</p>
        </div>
      </docs-example>

      <docs-example
        heading="Keyboard shortcuts"
        source="date-picker/shortcuts"
        [script]="shortcutsScript"
        note="In the empty text field of star-date-picker, P sets yesterday, T sets today and N sets tomorrow. Both letter cases work, and Shift alone counts as the capital letter. The day is always relative to today. The key is not typed, the popup does not open, and the value changes as a click on the day in the calendar changes it (with showTime, the day takes the time of a click). The keys work only while the field is empty and the popup is closed: in a field with text the letter is typed, and a key with Ctrl, Alt or Meta is left alone. A day that is not allowed (minDate, maxDate, disabledDays, dateDisabled) is not set: the field stays empty and a screen reader announces, for example, Tomorrow is not available. Try the keys in the fields below; the last field allows weekdays only."
      >
        <div class="docs-stack">
          <star-date-picker
            [(value)]="shortcutDate"
            locale="en-GB"
            ariaLabel="Shortcut date"
            showClear
          />
          <star-date-picker
            [(value)]="shortcutTime"
            locale="en-GB"
            showTime
            ariaLabel="Shortcut date and time"
            showClear
          />
          <star-date-picker
            [(value)]="shortcutCustom"
            locale="en-GB"
            [shortcuts]="customShortcuts"
            ariaLabel="Shortcut with custom keys"
            showClear
          />
          <star-date-picker
            [(value)]="shortcutOff"
            locale="en-GB"
            [shortcuts]="false"
            ariaLabel="Shortcuts off"
          />
          <star-date-picker
            [(value)]="shortcutWeekday"
            locale="en-GB"
            [disabledDays]="weekend"
            ariaLabel="Shortcut weekday"
            showClear
          />
          <p class="docs-output" role="status">
            Date: {{ iso(shortcutDate()) }}. Date and time: {{ iso(shortcutTime()) }}
            {{ clock(shortcutTime()) }}. Custom keys: {{ iso(shortcutCustom()) }}. Weekday:
            {{ iso(shortcutWeekday()) }}.
          </p>
        </div>
      </docs-example>

      <div class="docs-table-wrap">
        <table class="docs-table">
          <caption>
            Date shortcut keys (default)
          </caption>
          <thead>
            <tr>
              <th scope="col">Key</th>
              <th scope="col">Sets</th>
            </tr>
          </thead>
          <tbody>
            @for (row of shortcutKeys; track row.name) {
              <tr>
                <th scope="row">
                  <kbd>{{ row.name }}</kbd>
                </th>
                <td>{{ row.description }}</td>
              </tr>
            }
          </tbody>
        </table>
      </div>
      <h3>Change the keys or turn the shortcuts off</h3>
      <p>
        The input <code>shortcuts</code> of <code>star-date-picker</code> and
        <code>star-partial-date-picker</code> takes a map from a key to <code>'yesterday'</code>,
        <code>'today'</code> or <code>'tomorrow'</code>, or <code>false</code> to turn the shortcuts
        off. A key is one character, and it matches without regard to case. The map replaces the
        default keys: spread <code>STAR_DATE_SHORTCUTS</code> to keep them. Set the keys for the
        whole app with <code>provideStarDatePickerDefaults</code> and its
        <code>shortcuts</code> entry; the input in the template wins. With shortcuts on, the
        description of the field (<code>aria-describedby</code>) lists the keys in the language of
        the UI texts, for example P yesterday, T today, N tomorrow. The range picker, the
        multiple-date picker and the month and year views have no shortcuts.
      </p>
      <docs-code [code]="shortcutsSettingCode" label="Shortcut keys code" />

      <h2>Inline mode</h2>
      <p>
        The picker always opens a popup. For a calendar that is always visible on the page, use
        <a routerLink="/controls/calendar"><code>star-calendar</code></a> alone. It is the PrimeNG
        <code>p-datepicker [inline]</code> equivalent. The time of day alone is in
        <a routerLink="/controls/time-picker"><code>star-time-picker</code></a
        >.
      </p>

      <h2>Right-to-left</h2>
      <p>
        The calendar follows the page direction: Arrow left moves to the following day in a
        right-to-left page, and the previous and next month arrows turn around. The popup opens
        aligned with the start edge of the field (the right edge in a right-to-left page). See the
        Right-to-left guide.
      </p>

      <docs-api
        [of]="[
          'StarDatePicker',
          'StarDateRangePicker',
          'StarMultiDatePicker',
          'StarPartialDatePicker',
        ]"
        [slots]="slots"
        [cssVars]="cssVars"
        [keyboard]="keyboard"
      />

      <h2>Date helpers</h2>
      <p>
        <code>@star-ng/ui/date-picker</code> also exports the helper functions that the calendar
        uses. All of them work with local calendar days (time 00:00) and have no dependency on a
        date library.
      </p>
      <div class="docs-table-wrap">
        <table class="docs-table">
          <caption>
            Exports of date-utils and partial-date
          </caption>
          <thead>
            <tr>
              <th scope="col">Export</th>
              <th scope="col">Description</th>
            </tr>
          </thead>
          <tbody>
            @for (helper of helpers; track helper.name) {
              <tr>
                <th scope="row">
                  <code>{{ helper.name }}</code>
                </th>
                <td>{{ helper.description }}</td>
              </tr>
            }
          </tbody>
        </table>
      </div>

      <h2>Technical notes</h2>
      <p>
        The popup is a native popover placed by the Angular CDK overlay, so it also works inside a
        modal dialog. The date picker is the PrimeNG <code>p-datepicker</code> equivalent. The
        calendar in the popup is a WAI-ARIA date grid. Dates are local calendar days: the value has
        no time zone, so a date does not move to another day when the user travels.
      </p>
    </docs-page>
  `,
  styles: `
    .docs-due {
      position: relative;
    }
    .docs-due--marked::after {
      content: '';
      position: absolute;
      top: 100%;
      left: 50%;
      width: 0.3rem;
      height: 0.3rem;
      border-radius: 50%;
      background: currentColor;
      transform: translateX(-50%);
    }
  `,
})
export class DatePickerPageContent {
  protected readonly iso = (date: Date | null | undefined): string =>
    date ? isoDay(date) : 'none';
  protected readonly clock = (date: Date | null | undefined, seconds = false): string => {
    if (!date) return '';
    const pad = (part: number) => String(part).padStart(2, '0');
    const time = `${pad(date.getHours())}:${pad(date.getMinutes())}`;
    return seconds ? `${time}:${pad(date.getSeconds())}` : time;
  };

  protected readonly delivery = signal<Date | null>(new Date(2026, 10, 17));
  protected readonly booking = signal<StarDateRange | null>({
    start: new Date(2026, 10, 9),
    end: new Date(2026, 10, 13),
  });
  protected readonly visits = signal<readonly Date[]>([
    new Date(2026, 10, 10),
    new Date(2026, 10, 12),
  ]);

  protected readonly slot = signal<Date | null>(new Date(2026, 10, 18));
  protected readonly plainDate = signal<Date | null>(null);
  protected readonly keyedDate = signal<Date | null>(null);
  protected readonly plannedDate = signal<Date | null>(null);
  protected readonly plannedRange = signal<StarDateRange | null>(null);
  protected readonly plannedMonth = new Date(2027, 8, 1);
  protected readonly periodEnd = new Date(2027, 5, 30);
  protected readonly minDate = new Date(2026, 10, 3);
  protected readonly maxDate = new Date(2026, 10, 27);
  protected readonly weekend: readonly number[] = [0, 6];
  protected readonly closedDays: readonly Date[] = [new Date(2026, 10, 11)];
  protected readonly isMonthStart = (date: Date): boolean => date.getDate() === 1;

  protected readonly germanDate = new Date(2026, 10, 17);
  protected readonly americanDate = new Date(2026, 10, 17);

  protected readonly invoiceDate = signal<Date | null>(new Date(2026, 10, 17));
  protected readonly longFormat: Intl.DateTimeFormatOptions = {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  };

  protected readonly visit = signal<Date | null>(new Date(2026, 10, 18, 10, 0));
  protected readonly dueDate = signal<Date | null>(new Date(2026, 11, 15));
  protected readonly displayLong: Intl.DateTimeFormatOptions = { dateStyle: 'long' };
  protected readonly inputNumeric: Intl.DateTimeFormatOptions = {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  };
  protected readonly issuedOn = signal<string | null>('2026-11-17');
  protected readonly billingPeriod = signal<StarDateRange<string> | null>({
    start: '2026-11-01',
    end: '2026-11-30',
  });

  protected readonly dispatchAt = signal<string | null>('2026-11-05T09:26');
  protected readonly projectPhase = signal<StarDateRange | null>({
    start: new Date(2026, 10, 5),
    end: new Date(2026, 10, 20),
  });

  protected readonly meeting = signal<Date | null>(new Date(2026, 10, 17, 9, 30));
  protected readonly shift = signal<StarDateRange | null>({
    start: new Date(2026, 10, 16, 8, 0),
    end: new Date(2026, 10, 20, 17, 30),
  });
  protected readonly touchDate = signal<Date | null>(new Date(2026, 10, 24));
  protected readonly eventsDate = signal<Date | null>(new Date(2026, 10, 17));
  protected readonly lastEvent = signal('none');
  protected readonly paymentDate = signal<Date | null>(new Date(2026, 11, 2));
  protected readonly companyDays: readonly StarSpecialDate[] = [
    { date: '2026-12-04', label: 'Company day', kind: 'holiday' },
    { date: '2026-12-15', label: 'Invoice due', kind: 'event' },
  ];
  protected readonly appointment = signal<Date | null>(new Date(2026, 10, 19, 15, 45));
  protected readonly invoiceSent = signal<Date | null>(new Date(2026, 10, 17, 14, 30, 15));
  protected readonly reportMonth = signal<Date | null>(new Date(2026, 10, 1));
  protected readonly reportYear = signal<Date | null>(new Date(2026, 0, 1));

  protected readonly json = (value: StarPartialDate | null): string =>
    value ? JSON.stringify(value) : 'none';
  protected readonly firstNoticed = signal<StarPartialDate | null>({
    year: 2026,
    month: 3,
    day: null,
  });
  protected readonly servicePeriod = signal<StarPartialDate | null>({
    year: 2025,
    month: null,
    day: null,
  });
  protected readonly fullDate: StarPartialDate = { year: 2026, month: 4, day: 14 };
  protected readonly monthOnly: StarPartialDate = { year: 2026, month: 3, day: null };
  protected readonly yearOnly: StarPartialDate = { year: 1981, month: null, day: null };
  protected readonly impossible: StarPartialDate = { year: 2026, month: 13, day: null };
  protected readonly limited = signal<StarPartialDate | null>(null);
  protected readonly partialMin = new Date(2026, 2, 15);
  protected readonly partialMax = new Date(2026, 5, 10);
  protected readonly periodModel = signal<{
    start: StarPartialDate | null;
    stop: StarPartialDate | null;
  }>({
    start: { year: 2026, month: 3, day: null },
    stop: { year: 2026, month: 2, day: 10 },
  });
  protected readonly period = form(this.periodModel, (path) => {
    required(path.start, { message: 'Enter the start.' });
    validate(path.stop, ({ value, valueOf }) => {
      const stop = value();
      const start = valueOf(path.start);
      return stop && start && starComparePartialDates(stop, start) < 0
        ? { kind: 'stopBeforeStart', message: 'The stop is before the start.' }
        : undefined;
    });
  });

  protected readonly shortcutDate = signal<Date | null>(null);
  protected readonly shortcutTime = signal<Date | null>(null);
  protected readonly shortcutCustom = signal<Date | null>(null);
  protected readonly shortcutOff = signal<Date | null>(null);
  protected readonly shortcutWeekday = signal<Date | null>(null);
  protected readonly shortcutPartial = signal<StarPartialDate | null>(null);
  protected readonly shortcutPartialMonth = signal<StarPartialDate | null>(null);
  protected readonly customShortcuts: StarDateShortcuts = {
    y: 'yesterday',
    '.': 'today',
    '+': 'tomorrow',
  };
  protected readonly shortcutKeys: readonly DocsRow[] = [
    { name: 'P', description: 'Yesterday.' },
    { name: 'T', description: 'Today.' },
    { name: 'N', description: 'Tomorrow.' },
  ];

  protected readonly orderModel = signal<{ deliveryDate: Date | null }>({ deliveryDate: null });
  protected readonly order = form(this.orderModel, (path) => {
    required(path.deliveryDate, { message: 'Choose a delivery date.' });
  });

  protected readonly shortcutsScript = `readonly shortcutDate = signal<Date | null>(null);
readonly shortcutTime = signal<Date | null>(null);
readonly shortcutCustom = signal<Date | null>(null);
readonly shortcutOff = signal<Date | null>(null);
readonly shortcutWeekday = signal<Date | null>(null);
readonly weekend: readonly number[] = [0, 6];
// Y yesterday, . today, + tomorrow. The default keys no longer work.
readonly customShortcuts: StarDateShortcuts = { y: 'yesterday', '.': 'today', '+': 'tomorrow' };
readonly iso = (date: Date | null) => (date ? isoDay(date) : 'none');`;
  protected readonly shortcutsSettingCode = `import {
  provideStarDatePickerDefaults,
  STAR_DATE_SHORTCUTS,
  StarDateShortcuts,
} from '@star-ng/ui/date-picker';

// The default keys: { p: 'yesterday', t: 'today', n: 'tomorrow' }
const keys: StarDateShortcuts = { ...STAR_DATE_SHORTCUTS, y: 'yesterday' };

// In the template: other keys, or off.
// <star-date-picker [shortcuts]="keys" />
// <star-date-picker [shortcuts]="false" />

// For the whole app, in app.config.ts:
// providers: [provideStarDatePickerDefaults({ shortcuts: keys })]
// providers: [provideStarDatePickerDefaults({ shortcuts: false })]`;
  protected readonly partialShortcutsScript = `readonly shortcutPartial = signal<StarPartialDate | null>(null);
readonly shortcutPartialMonth = signal<StarPartialDate | null>(null);
readonly json = (value: StarPartialDate | null) => (value ? JSON.stringify(value) : 'none');`;
  protected readonly basicScript = `readonly delivery = signal<Date | null>(new Date(2026, 10, 17));
// isoDay comes from '@star-ng/ui/date-picker'.
readonly iso = (date: Date | null) => (date ? isoDay(date) : 'none');`;
  protected readonly rangeScript = `readonly booking = signal<StarDateRange | null>({
  start: new Date(2026, 10, 9),
  end: new Date(2026, 10, 13),
});`;
  protected readonly multipleScript = `readonly visits = signal<readonly Date[]>([
  new Date(2026, 10, 10),
  new Date(2026, 10, 12),
]);`;
  protected readonly limitsScript = `readonly slot = signal<Date | null>(new Date(2026, 10, 18));
readonly minDate = new Date(2026, 10, 3);
readonly maxDate = new Date(2026, 10, 27);
readonly weekend: readonly number[] = [0, 6];
readonly closedDays: readonly Date[] = [new Date(2026, 10, 11)];
// Any other rule: here the first day of a month is not available.
readonly isMonthStart = (date: Date) => date.getDate() === 1;`;
  protected readonly noButtonScript = `readonly plainDate = signal<Date | null>(null);
readonly keyedDate = signal<Date | null>(null);
// The second picker has the template reference #keyedPicker:
// <button type="button" (click)="keyedPicker.openPanel()">Open calendar</button>`;
  protected readonly defaultDateScript = `readonly plannedDate = signal<Date | null>(null);
readonly plannedRange = signal<StarDateRange | null>(null);
// The popup opens on September 2027 while the value is empty.
readonly plannedMonth = new Date(2027, 8, 1);
// The period must end by 30 June 2027: its popup opens on June 2027.
readonly periodEnd = new Date(2027, 5, 30);`;
  protected readonly formatScript = `readonly invoiceDate = signal<Date | null>(new Date(2026, 10, 17));
readonly longFormat: Intl.DateTimeFormatOptions = {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
};`;
  protected readonly timeScript = `readonly meeting = signal<Date | null>(new Date(2026, 10, 17, 9, 30));`;
  protected readonly shiftScript = `readonly shift = signal<StarDateRange | null>({
  start: new Date(2026, 10, 16, 8, 0),
  end: new Date(2026, 10, 20, 17, 30),
});`;
  protected readonly clockScript = `readonly appointment = signal<Date | null>(new Date(2026, 10, 19, 15, 45));`;
  protected readonly timeLimitsScript = `readonly visit = signal<Date | null>(new Date(2026, 10, 18, 10, 0));`;
  protected readonly displayFormatScript = `readonly dueDate = signal<Date | null>(new Date(2026, 11, 15));
readonly displayLong: Intl.DateTimeFormatOptions = { dateStyle: 'long' };
readonly inputNumeric: Intl.DateTimeFormatOptions = { day: '2-digit', month: '2-digit', year: 'numeric' };`;
  protected readonly datePatternScript = `readonly dispatchAt = signal<string | null>('2026-11-05T09:26');
readonly projectPhase = signal<StarDateRange | null>({
  start: new Date(2026, 10, 5),
  end: new Date(2026, 10, 20),
});
readonly iso = (date: Date | null) => (date ? isoDay(date) : 'none');

// One pattern for the whole app, in app.config.ts:
// providers: [provideStarDatePickerDefaults({ datePattern: 'dd-MMM-yyyy' })]`;
  protected readonly dataTypeScript = `readonly issuedOn = signal<string | null>('2026-11-17');
readonly billingPeriod = signal<StarDateRange<string> | null>({
  start: '2026-11-01',
  end: '2026-11-30',
});`;
  protected readonly touchScript = `readonly touchDate = signal<Date | null>(new Date(2026, 10, 24));`;
  protected readonly eventsScript = `readonly eventsDate = signal<Date | null>(new Date(2026, 10, 17));
readonly lastEvent = signal('none');`;
  protected readonly specialScript = `readonly paymentDate = signal<Date | null>(new Date(2026, 11, 2));
readonly companyDays: readonly StarSpecialDate[] = [
  { date: '2026-12-04', label: 'Company day', kind: 'holiday' },
  { date: '2026-12-15', label: 'Invoice due', kind: 'event' },
];`;
  protected readonly secondsScript = `readonly invoiceSent = signal<Date | null>(new Date(2026, 10, 17, 14, 30, 15));`;
  protected readonly partialScript = `// StarPartialDate: { year: number; month: number | null; day: number | null }
readonly firstNoticed = signal<StarPartialDate | null>({ year: 2026, month: 3, day: null });
readonly servicePeriod = signal<StarPartialDate | null>({ year: 2025, month: null, day: null });
readonly json = (value: StarPartialDate | null) => (value ? JSON.stringify(value) : 'none');`;
  protected readonly partialStatesScript = `readonly fullDate: StarPartialDate = { year: 2026, month: 4, day: 14 };
readonly monthOnly: StarPartialDate = { year: 2026, month: 3, day: null };
readonly yearOnly: StarPartialDate = { year: 1981, month: null, day: null };
readonly impossible: StarPartialDate = { year: 2026, month: 13, day: null };
readonly limited = signal<StarPartialDate | null>(null);
readonly partialMin = new Date(2026, 2, 15);
readonly partialMax = new Date(2026, 5, 10);`;
  protected readonly partialCompareScript = `// starComparePartialDates comes from '@star-ng/ui/date-picker'.
readonly periodModel = signal<{ start: StarPartialDate | null; stop: StarPartialDate | null }>({
  start: { year: 2026, month: 3, day: null },
  stop: { year: 2026, month: 2, day: 10 },
});
readonly period = form(this.periodModel, (path) => {
  required(path.start, { message: 'Enter the start.' });
  validate(path.stop, ({ value, valueOf }) => {
    const stop = value();
    const start = valueOf(path.start);
    return stop && start && starComparePartialDates(stop, start) < 0
      ? { kind: 'stopBeforeStart', message: 'The stop is before the start.' }
      : undefined;
  });
});`;
  protected readonly formScript = `readonly orderModel = signal<{ deliveryDate: Date | null }>({ deliveryDate: null });
readonly order = form(this.orderModel, (path) => {
  required(path.deliveryDate, { message: 'Choose a delivery date.' });
});`;

  protected readonly dueDates: readonly Date[] = [
    new Date(2026, 10, 5),
    new Date(2026, 10, 12),
    new Date(2026, 10, 26),
  ];
  protected readonly payDate = signal<Date | null>(new Date(2026, 10, 17));
  protected readonly isDue = (date: Date) => this.dueDates.some((due) => sameDay(due, date));
  protected readonly slotsScript = `// Import StarHeaderTemplate and StarFooterTemplate from '@star-ng/ui/core' and StarDateTemplate in the component imports.
readonly dueDates: readonly Date[] = [
  new Date(2026, 10, 5),
  new Date(2026, 10, 12),
  new Date(2026, 10, 26),
];
readonly payDate = signal<Date | null>(new Date(2026, 10, 17));
readonly isDue = (date: Date) => this.dueDates.some((due) => sameDay(due, date));
readonly iso = (date: Date | null) => (date ? isoDay(date) : 'none');

// Component styles: the dot below the day number.
// .docs-due { position: relative; }
// .docs-due--marked::after {
//   content: '';
//   position: absolute;
//   top: 100%;
//   left: 50%;
//   width: 0.3rem;
//   height: 0.3rem;
//   border-radius: 50%;
//   background: currentColor;
//   transform: translateX(-50%);
// }`;

  protected readonly slots: readonly DocsRow[] = [
    {
      name: 'ng-template[starDecade]',
      description:
        'Content child. Replaces the title of the year view; let-years, let-first and let-last. Keep the years in the text: the title is a live region. PrimeNG #decade.',
    },
    {
      name: 'ng-template[starButtonBar]',
      description:
        'Content child. Replaces the buttons of the button bar (showButtonBar); let-today and let-clear are the actions. PrimeNG #buttonbar.',
    },
    {
      name: 'ng-template[starDate]',
      description:
        'Content child. Replaces the content of a day button. The button keeps its accessible name (the full date), aria-current, aria-disabled and the keys. The context has $implicit (the date), today, selected, disabled, outside and special (the entry of specialDates, or null). Do not add focusable elements: the calendar owns the keys. With two or more months the template applies to every month.',
    },
    {
      name: 'ng-template[starHeader]',
      description: 'Content child. Content at the top of the popup, above the calendar.',
    },
    {
      name: 'ng-template[starFooter]',
      description:
        'Content child. Content at the bottom of the popup, below the calendar, the time columns and the button bar.',
    },
  ];

  protected readonly cssVars: readonly DocsRow[] = [
    {
      name: '--star-date-min-width',
      description:
        'Minimum width of the field. Default --star-field-min-width, else 11rem (0 lets it be as narrow as its row).',
    },
    {
      name: '--star-date-range-min-width',
      description: 'Minimum width of a range field. Default --star-field-min-width, else 16rem.',
    },
    {
      name: '--star-field-min-width',
      description:
        'Minimum width shared by the fields of StarNG (select, date and time pickers). Not set by default.',
    },
    { name: '--star-input-radius', description: 'Corner radius of the field.' },
    { name: '--star-border', description: 'Border of the field and the popup.' },
    { name: '--star-surface-muted', description: 'Background of the field at rest.' },
    { name: '--star-accent', description: 'Border of the focused field.' },
    { name: '--star-focus-ring', description: 'Focus ring (box-shadow).' },
    { name: '--star-danger', description: 'Border of an invalid field.' },
    {
      name: '--star-primary',
      description: 'Today marker, chosen day, and chosen hour and minute.',
    },
    { name: '--star-primary-soft', description: 'Fill between the two ends of a range.' },
    { name: '--star-scrim-modal', description: 'Backdrop of the sheet (touchUI, breakpoint).' },
    {
      name: '--star-calendar-special',
      description: 'Dot of a special date. Default: --star-accent.',
    },
    {
      name: '--star-calendar-holiday',
      description: 'Dot of a holiday (special date). Default: --star-warning.',
    },
    {
      name: '--star-date-disabled-opacity',
      description:
        'Opacity of the box of a disabled date or time picker. Default --star-state-disabled-opacity, else 0.5.',
    },
  ];
  protected readonly keyboard: readonly DocsRow[] = [
    {
      name: 'Arrow down / Alt + Arrow down',
      description: 'In the field: opens the popup, also when showButton is false.',
    },
    { name: 'Enter', description: 'In the field: applies the typed text.' },
    { name: 'Escape', description: 'Closes the popup. The focus goes back to the field.' },
    { name: 'Arrow left / Arrow right', description: 'In the calendar: previous or next day.' },
    { name: 'Arrow up / Arrow down', description: 'In the calendar: previous or next week.' },
    { name: 'Home / End', description: 'In the calendar: first or last day of the week.' },
    { name: 'Page up / Page down', description: 'In the calendar: previous or next month.' },
    {
      name: 'Shift + Page up / Page down',
      description: 'In the calendar: previous or next year.',
    },
    {
      name: 'Enter / Space',
      description: 'In the calendar: chooses the focused day. A disabled day is not chosen.',
    },
    {
      name: 'Arrow keys',
      description: 'In the month and year views: move by one (left, right) or by a row (up, down).',
    },
    {
      name: 'Arrow up / Arrow down, Home / End',
      description: 'In a time column (showTime): the previous, next, first or last hour or minute.',
    },
    {
      name: 'Arrow left / Arrow right',
      description: 'In a time column: the column on that side (hour, minute, am / pm).',
    },
    { name: 'Enter / Space', description: 'In a time column: chooses the focused hour or minute.' },
    {
      name: 'P / T / N (any case)',
      description:
        'In the empty text field of star-date-picker and star-partial-date-picker, with the popup closed: sets yesterday, today or tomorrow. A key with Ctrl, Alt or Meta is left alone. Change the keys, or turn them off, with shortcuts.',
    },
    {
      name: 'Arrow keys',
      description:
        'In the Precision radio group of star-partial-date-picker: the next or previous precision; the calendar changes to its view.',
    },
  ];

  protected readonly helpers: readonly DocsRow[] = [
    {
      name: 'StarDateRange',
      description:
        "Interface { start: T | null; end: T | null }. T is Date by default, or string with dataType='string'.",
    },
    { name: 'startOfDay(date)', description: 'The same calendar day at local midnight.' },
    {
      name: 'addDays(date, days)',
      description: 'The day that is a number of days later or earlier.',
    },
    {
      name: 'addMonths(date, months)',
      description:
        'Adds months and keeps the day inside the month (31 January + 1 month = 28 February).',
    },
    {
      name: 'sameDay(a, b)',
      description: 'True when both are the same calendar day. False if one is empty.',
    },
    {
      name: 'sameMonth(a, b)',
      description: 'True when both are in the same month of the same year.',
    },
    {
      name: 'compareDays(a, b)',
      description: 'Negative when a is an earlier day than b, 0 on the same day, positive after.',
    },
    {
      name: 'isoDay(date)',
      description: 'Text yyyy-mm-dd of a local day, for keys and for tests.',
    },
    {
      name: 'localeFirstDay(locale?)',
      description: 'First day of the week for a locale (0 is Sunday). It falls back to Monday.',
    },
    {
      name: 'monthGrid(month, firstDay)',
      description: 'Six weeks of seven days that cover the month, starting on firstDay.',
    },
    {
      name: 'DEFAULT_DATE_FORMAT',
      description: 'Intl options for the numeric day, month and year.',
    },
    {
      name: 'formatDate(date, locale, options)',
      description: 'Formats a date with Intl.DateTimeFormat. An empty date gives an empty text.',
    },
    {
      name: 'formatHint(locale)',
      description: 'Placeholder text such as dd/mm/yyyy or mm/dd/yyyy for the locale.',
    },
    {
      name: 'parseDate(text, locale, format?)',
      description:
        'Reads typed text: ISO yyyy-mm-dd, or the order of day, month and year of the locale (or of the optional Intl.DateTimeFormat options) with any separator. The month names of the locale are accepted. Returns null when the text is not a real date.',
    },
    {
      name: 'isoWeek(date)',
      description: 'ISO 8601 week number of a date (exported from the calendar).',
    },
    {
      name: 'StarPartialDate, StarDatePrecision',
      description:
        "The value of star-partial-date-picker: { year; month: number | null; day: number | null }, month 1 to 12. StarDatePrecision is 'day', 'month' or 'year'.",
    },
    {
      name: 'starPartialDatePrecision(value)',
      description: "The precision of a partial date: 'day', 'month' or 'year'.",
    },
    {
      name: 'starIsValidPartialDate(value)',
      description:
        'True for a real partial date: a year 1 to 9999, a month 1 to 12 or null, a day that the month has or null (not 31 April). A day needs a month.',
    },
    {
      name: 'starComparePartialDates(a, b)',
      description:
        'Compares at the coarser precision of the two: negative when a is before b, 0 when they are the same at that precision (2026 and 14 April 2026), positive after.',
    },
    {
      name: 'starParsePartialDate(text, options?)',
      description:
        'Reads typed text as a partial date, or null. Options: pattern (a full-date pattern such as dd-MMM-yyyy; its shorter forms are read too), locale, format (Intl options) and precisions.',
    },
    {
      name: 'starFormatPartialDate(value, options?)',
      description:
        'Text of a partial date with only its known parts: 14-Apr-2026, Apr-2026 or 2026 for the pattern dd-MMM-yyyy. Same options as the parser, without precisions.',
    },
    {
      name: 'starPartialDateFromDate(date, precision?), starPartialDateToDate(value)',
      description:
        'From a Date at a precision, and to the first day of a partial date as a Date (for sorting, not for display).',
    },
  ];
}

/**
 * Route component of the page. It loads the route styles (`date-picker.page.scss`): the library
 * partials of the page, in the cascade layer `starng`. The page content is a child, so its own
 * component styles come after them, as they came after the global styles.
 */
@Component({
  selector: 'docs-date-picker-page',
  imports: [DatePickerPageContent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './date-picker.page.scss',
  template: '<docs-date-picker-page-content />',
})
export class DatePickerPage {}
