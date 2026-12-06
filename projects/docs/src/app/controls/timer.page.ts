import { ChangeDetectionStrategy, Component, signal, ViewEncapsulation } from '@angular/core';
import { StarTimer } from '@star-ng/ui/utility';
import { DOCS, DocsRow } from '../shared/docs';

@Component({
  selector: 'docs-timer-page-content',
  imports: [DOCS, StarTimer],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <docs-page
      heading="Timer"
      lead="Counts down from a duration with Start, Pause, Resume and Reset, and a progress ring around the time. At zero it emits completed and announces “Time is up” to screen readers. The time is a timer (not announced on every tick)."
      importFrom="import { StarTimer } from '@star-ng/ui/utility';"
    >
      <docs-example
        heading="Countdown"
        source="timer/basic"
        [script]="basicScript"
        note="duration is in seconds. completed fires at zero; stateChange emits running, paused, idle and done. A new duration resets an idle or finished timer."
      >
        <div class="docs-row docs-timer-row">
          <star-timer label="Tea" [duration]="180" (completed)="done.set(done() + 1)" />
          <p class="docs-output" role="status">Finished: {{ done() }}</p>
        </div>
      </docs-example>

      <docs-example
        heading="Without the ring, short and long"
        source="timer/variants"
        note="showProgress false shows only the time. From one hour the time shows hours. announceDone false leaves the announcement to the page (for example a toast). size is sm, md (default) or lg."
      >
        <div class="docs-row docs-timer-row">
          <star-timer size="sm" ariaLabel="Quick break" [duration]="10" [showProgress]="false" />
          <star-timer size="lg" label="Exam" [duration]="5400" />
        </div>
      </docs-example>

      <docs-api [of]="['StarTimer']" [cssVars]="cssVars" [keyboard]="keyboard" />
    </docs-page>
  `,
  styles: `
    .docs-timer-row {
      align-items: flex-start;
      gap: 2.5rem;
    }
  `,
})
export class TimerPageContent {
  protected readonly done = signal(0);
  protected readonly basicScript = `readonly done = signal(0);`;
  protected readonly cssVars: readonly DocsRow[] = [
    {
      name: '--star-timer-size',
      description:
        'Width and height of the progress ring. Default 10rem (7rem at sm, 13rem at lg).',
    },
    { name: '--star-primary', description: 'Color of the progress ring.' },
    { name: '--star-danger', description: 'Color of the ring and the time when time is up.' },
    {
      name: '--star-primary-fill',
      description: 'Background of the Start, Pause and Resume button.',
    },
    { name: '--star-focus-ring', description: 'Focus ring of the buttons.' },
    {
      name: '--star-timer-disabled-opacity',
      description: 'Opacity of a disabled button. Default --star-state-disabled-opacity, else 0.5.',
    },
  ];
  protected readonly keyboard: readonly DocsRow[] = [
    { name: 'Tab', description: 'Moves between Start and Reset.' },
    { name: 'Enter / Space', description: 'Presses the focused button.' },
  ];
}

/**
 * Route component of the page. It loads the route styles (`timer.page.scss`): the library
 * partials of the page, in the cascade layer `starng`. The page content is a child, so its own
 * component styles come after them, as they came after the global styles.
 */
@Component({
  selector: 'docs-timer-page',
  imports: [TimerPageContent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './timer.page.scss',
  template: '<docs-timer-page-content />',
})
export class TimerPage {}
