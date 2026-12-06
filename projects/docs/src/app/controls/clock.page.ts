import { ChangeDetectionStrategy, Component, ViewEncapsulation } from '@angular/core';
import { StarClockDisplay } from '@star-ng/ui/utility';
import { DOCS, DocsRow } from '../shared/docs';

@Component({
  selector: 'docs-clock-page-content',
  imports: [DOCS, StarClockDisplay],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <docs-page
      heading="Clock"
      lead="The current time as a small utility: a digital clock or an analog face with hands, live in the browser, in the local time or in any time zone. Several clocks make a world clock. The host is a timer, so a screen reader reads the name and the time when the user moves to it, not on every tick."
      importFrom="import { StarClockDisplay } from '@star-ng/ui/utility';"
    >
      <docs-example
        heading="Digital"
        source="clock/digital"
        note="Without timeZone the clock shows the time of the browser. It moves every second; showSeconds false shows hours and minutes and moves once a minute. hourFormat is '12' or '24' (default: the clock of the locale)."
      >
        <div class="docs-row docs-clock-row">
          <star-clock ariaLabel="Local time" />
          <star-clock ariaLabel="Local time, 12-hour" hourFormat="12" [showSeconds]="false" />
        </div>
      </docs-example>

      <docs-example
        heading="Analog"
        source="clock/analog"
        note="face analog draws a dial with hour, minute and second hands. The face is hidden from screen readers; the time stays in the page as text. showNumbers false leaves only the tick marks."
      >
        <div class="docs-row docs-clock-row">
          <star-clock face="analog" ariaLabel="Local time" />
          <star-clock face="analog" ariaLabel="Local time, no numbers" [showNumbers]="false" />
        </div>
      </docs-example>

      <docs-example
        heading="World clock"
        source="clock/world"
        note="timeZone takes an IANA name. label shows a name above the clock and is its accessible name. showDate adds the weekday and date, showTimeZone the short name of the zone."
      >
        <div class="docs-row docs-clock-row">
          <star-clock face="analog" size="sm" label="London" timeZone="Europe/London" showDate />
          <star-clock
            face="analog"
            size="sm"
            label="New York"
            timeZone="America/New_York"
            showDate
          />
          <star-clock face="analog" size="sm" label="Tokyo" timeZone="Asia/Tokyo" showDate />
        </div>
        <div class="docs-row docs-clock-row">
          <star-clock label="Berlin" timeZone="Europe/Berlin" showTimeZone [showSeconds]="false" />
          <star-clock
            label="Sydney"
            timeZone="Australia/Sydney"
            showTimeZone
            [showSeconds]="false"
          />
        </div>
      </docs-example>

      <docs-example
        heading="Fixed time and sizes"
        source="clock/fixed"
        note="time shows a fixed time (a Date, milliseconds or ISO text) instead of the current one; the clock then does not tick. size is sm, md (default) or lg."
      >
        <div class="docs-row docs-clock-row">
          <star-clock
            size="sm"
            label="Opens"
            time="2026-06-15T08:30:00Z"
            timeZone="UTC"
            [showSeconds]="false"
          />
          <star-clock
            size="lg"
            label="Closes"
            time="2026-06-15T18:00:00Z"
            timeZone="UTC"
            [showSeconds]="false"
          />
          <star-clock
            face="analog"
            size="lg"
            label="Lunch"
            time="2026-06-15T12:30:00Z"
            timeZone="UTC"
            [showSeconds]="false"
          />
        </div>
      </docs-example>

      <h2>Server rendering</h2>
      <p>
        On the server the clock renders the time of the render. In the browser it starts ticking,
        aligned to the next whole second, outside the Angular zone: a zone-based application does
        not run change detection on every tick.
      </p>

      <docs-api [of]="['StarClockDisplay']" [cssVars]="cssVars" />
    </docs-page>
  `,
  styles: `
    .docs-clock-row {
      align-items: flex-start;
      gap: 2.5rem;
    }
  `,
})
export class ClockPageContent {
  protected readonly cssVars: readonly DocsRow[] = [
    {
      name: '--star-clock-size',
      description: 'Width and height of the analog face. Default 9rem (6rem at sm, 12rem at lg).',
    },
    { name: '--star-surface', description: 'Fill of the analog face.' },
    { name: '--star-border', description: 'Edge of the analog face.' },
    { name: '--star-text', description: 'Color of the time, the numbers and the hands.' },
    { name: '--star-text-muted', description: 'Color of the label, the date and the hour marks.' },
    { name: '--star-primary', description: 'Color of the second hand and the centre.' },
  ];
}

/**
 * Route component of the page. It loads the route styles (`clock.page.scss`): the library
 * partials of the page, in the cascade layer `starng`. The page content is a child, so its own
 * component styles come after them, as they came after the global styles.
 */
@Component({
  selector: 'docs-clock-page',
  imports: [ClockPageContent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './clock.page.scss',
  template: '<docs-clock-page-content />',
})
export class ClockPage {}
