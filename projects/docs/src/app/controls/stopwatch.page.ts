import { ChangeDetectionStrategy, Component, signal, ViewEncapsulation } from '@angular/core';
import { StarStopwatch, StarStopwatchLap } from '@star-ng/ui/utility';
import { DOCS, DocsRow } from '../shared/docs';

@Component({
  selector: 'docs-stopwatch-page-content',
  imports: [DOCS, StarStopwatch],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <docs-page
      heading="Stopwatch"
      lead="Counts up from zero with Start, Pause, Resume, Lap and Reset. The laps are an ordered list, newest first, each with its own time and the total. The time is a timer (not announced on every tick) and the controls are real buttons."
      importFrom="import { StarStopwatch } from '@star-ng/ui/utility';"
    >
      <docs-example
        heading="Laps"
        source="stopwatch/basic"
        [script]="basicScript"
        note="lapRecorded emits each lap (index, time, total in milliseconds). stateChange emits running, paused and idle. state, elapsed and laps are signals of the component."
      >
        <div class="docs-stack">
          <star-stopwatch label="Run" (lapRecorded)="lastLap.set($event)" />
          <p class="docs-output" role="status">
            Last lap:
            {{ lastLap() ? 'Lap ' + lastLap()!.index + ', ' + lastLap()!.time + ' ms' : 'none' }}
          </p>
        </div>
      </docs-example>

      <docs-example
        heading="Simple and small"
        source="stopwatch/simple"
        note="showLaps false drops the Lap button and the list. showHundredths false shows whole seconds. size is sm, md (default) or lg."
      >
        <div class="docs-row">
          <star-stopwatch size="sm" ariaLabel="Break" [showLaps]="false" [showHundredths]="false" />
        </div>
      </docs-example>

      <docs-example
        heading="From code"
        source="stopwatch/code"
        [script]="codeScript"
        note="start(), pause(), lap() and reset() drive the stopwatch from a template reference or viewChild."
      >
        <div class="docs-stack">
          <star-stopwatch #watch ariaLabel="Task time" [showLaps]="false" />
          <p class="docs-output" role="status">State: {{ watch.state() }}</p>
        </div>
      </docs-example>

      <docs-api [of]="['StarStopwatch']" [cssVars]="cssVars" [keyboard]="keyboard" />
    </docs-page>
  `,
})
export class StopwatchPageContent {
  protected readonly lastLap = signal<StarStopwatchLap | null>(null);
  protected readonly basicScript = `readonly lastLap = signal<StarStopwatchLap | null>(null);`;
  protected readonly codeScript = `// <star-stopwatch #watch /> then watch.start(), watch.pause(), watch.reset()`;
  protected readonly cssVars: readonly DocsRow[] = [
    {
      name: '--star-primary-fill',
      description: 'Background of the Start, Pause and Resume button.',
    },
    { name: '--star-surface', description: 'Background of the other buttons.' },
    { name: '--star-border', description: 'Border of the buttons and lines between the laps.' },
    { name: '--star-focus-ring', description: 'Focus ring of the buttons.' },
    {
      name: '--star-timer-disabled-opacity',
      description: 'Opacity of a disabled button. Default --star-state-disabled-opacity, else 0.5.',
    },
  ];
  protected readonly keyboard: readonly DocsRow[] = [
    { name: 'Tab', description: 'Moves between Start, Lap and Reset.' },
    { name: 'Enter / Space', description: 'Presses the focused button.' },
  ];
}

/**
 * Route component of the page. It loads the route styles (`stopwatch.page.scss`): the library
 * partials of the page, in the cascade layer `starng`. The page content is a child, so its own
 * component styles come after them, as they came after the global styles.
 */
@Component({
  selector: 'docs-stopwatch-page',
  imports: [StopwatchPageContent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './stopwatch.page.scss',
  template: '<docs-stopwatch-page-content />',
})
export class StopwatchPage {}
