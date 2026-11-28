import { ChangeDetectionStrategy, Component, signal, ViewEncapsulation } from '@angular/core';
import { StarPassThrough } from '@star-ng/ui/core';
import { StarPageOutline, StarPageOutlineItem } from '@star-ng/ui/page-outline';
import { DOCS, DocsRow } from '../shared/docs';

@Component({
  selector: 'docs-page-outline-page-content',
  imports: [DOCS, StarPageOutline],
  changeDetection: ChangeDetectionStrategy.OnPush,
  // The pass-through classes of the last example style parts inside the outline, so these rules
  // are global (each class name is unique to this page).
  encapsulation: ViewEncapsulation.None,
  styles: `
    .docs-outline-demo {
      display: grid;
      grid-template-columns: minmax(0, 1fr) 12rem;
      gap: var(--star-space-6);
      width: 100%;
      align-items: start;
    }
    .docs-outline-demo__article {
      position: relative;
      height: 20rem;
      overflow-y: auto;
      padding: 0 var(--star-space-5) var(--star-space-5);
      border: 1px solid var(--star-border);
      border-radius: var(--star-radius-lg);
      background: var(--star-surface);
    }
    .docs-outline-demo__article:focus-visible {
      outline: 2px solid var(--star-accent);
      outline-offset: 2px;
    }
    .docs-outline-demo__article h3 {
      margin: var(--star-space-5) 0 var(--star-space-2);
    }
    .docs-outline-demo__article h4 {
      margin: var(--star-space-4) 0 var(--star-space-1);
      font: var(--star-type-label);
      color: var(--star-text-strong);
    }
    .docs-outline-demo__article p {
      margin: 0 0 var(--star-space-3);
    }
    .docs-outline-demo__bar {
      position: sticky;
      top: 0;
      z-index: 1;
      display: flex;
      align-items: center;
      height: 3rem;
      margin: 0 calc(-1 * var(--star-space-5));
      padding: 0 var(--star-space-5);
      border-bottom: 1px solid var(--star-border);
      background: var(--star-surface-muted);
      font: var(--star-type-label);
      color: var(--star-text-strong);
    }
    .docs-plain-outline {
      padding: var(--star-space-3);
      border: 1px dashed currentColor;
      border-radius: var(--star-radius-md);
    }
    .docs-plain-outline__link {
      display: block;
      padding: 0.25rem 0.5rem;
      color: inherit;
    }
    .docs-plain-outline__link[aria-current] {
      background: var(--star-surface-muted);
      font-weight: 700;
    }
    @media (max-width: 700px) {
      .docs-outline-demo {
        grid-template-columns: minmax(0, 1fr);
      }
    }
  `,
  template: `
    <docs-page
      heading="Page outline"
      lead='The "On this page" links of a long page, with scroll-spy: it reads the headings of the content (or takes a list), marks the section in view and scrolls to a section on a click, below a sticky header. On a wide screen, the links beside this page are a page outline too. PrimeNG and Angular Material have no outline control.'
      importFrom="import { StarPageOutline } from '@star-ng/ui/page-outline';"
    >
      <docs-example
        heading="Automatic outline of an article"
        source="page-outline/auto"
        note="container is the element whose headings make the outline; selector picks them (here h3 and h4: the h4 sections nest under their h3). Headings without an id get one from their text. scrollContainer is the element that scrolls; without it the outline follows the viewport. The visible heading names the landmark. updateHash is off here, so the examples leave the address of this page alone."
      >
        <div class="docs-outline-demo">
          <div
            #article
            class="docs-outline-demo__article"
            tabindex="0"
            role="region"
            aria-label="Shipping guide"
          >
            <h3>Overview</h3>
            <p>
              An order ships when every item is packed and labelled. The warehouse team picks the
              items in the morning and the carrier collects the parcels in the afternoon.
            </p>
            <p>Orders placed after noon ship on the next working day.</p>
            <h3>Packing</h3>
            <p>Pack heavy items at the bottom and fill the gaps, so nothing moves in transit.</p>
            <h4>Boxes</h4>
            <p>
              Choose the smallest box that fits. A box that is too large costs more to ship and
              needs more filling.
            </p>
            <h4>Labels</h4>
            <p>
              Print the shipping label from the order page and stick it on the largest side of the
              box. Cover old labels completely.
            </p>
            <h3>Carriers</h3>
            <p>
              The carrier depends on the weight and the destination. Parcels up to 2 kg go by post;
              heavier parcels go with the courier.
            </p>
            <p>Every parcel gets a tracking number that the customer receives by email.</p>
            <h3>Returns</h3>
            <p>
              Customers can return an item within 30 days. The return label is in the parcel; the
              refund follows when the item arrives.
            </p>
            <h3>Questions</h3>
            <p>Ask the shipping desk for anything that this guide does not cover.</p>
            <p>The desk answers on working days from 8:00 to 17:00.</p>
          </div>
          <star-page-outline
            [container]="article"
            [scrollContainer]="article"
            selector="h3, h4"
            heading="Contents"
            [updateHash]="false"
          />
        </div>
      </docs-example>

      <docs-example
        heading="A list of sections"
        source="page-outline/items"
        [script]="itemsScript"
        note="items lists the sections as id, label and children; the targets are the elements with those ids. activeId binds the active section both ways, and navigate emits the item of a clicked link."
      >
        <div class="docs-stack">
          <div class="docs-outline-demo">
            <div
              #trip
              class="docs-outline-demo__article"
              tabindex="0"
              role="region"
              aria-label="Trip plan"
            >
              <h3 id="trip-planning">Planning</h3>
              <p>Pick the dates first: everything else depends on them.</p>
              <h4 id="trip-budget">Budget</h4>
              <p>
                Add up travel, rooms and meals, then keep a tenth on top for the things that always
                come up.
              </p>
              <h4 id="trip-route">Route</h4>
              <p>
                Mark the stops on a map and check the travel time between them. Two long days in a
                row are tiring.
              </p>
              <h3 id="trip-packing">Packing</h3>
              <p>
                Lay out everything you want to take, then put half of it back. Pack a change of
                clothes in the hand luggage.
              </p>
              <p>Keep the documents in one pocket that closes.</p>
              <h3 id="trip-travel-day">Travel day</h3>
              <p>
                Leave early, eat before you go and keep the tickets at hand. Send the plan to
                someone at home.
              </p>
              <p>Enjoy the trip.</p>
            </div>
            <star-page-outline
              [items]="tripItems"
              [scrollContainer]="trip"
              [(activeId)]="tripSection"
              (navigate)="lastClicked.set($event.label)"
              ariaLabel="Trip outline"
              [updateHash]="false"
            />
          </div>
          <p class="docs-output">
            Active section: {{ tripSection() ?? 'none' }}. Last clicked: {{ lastClicked() }}.
          </p>
        </div>
      </docs-example>

      <docs-example
        heading="Offset for a sticky header"
        source="page-outline/offset"
        note="scrollOffset is the height of the sticky header in pixels: a heading becomes active when it passes the bottom of the header, and a click scrolls it to just below the header instead of under it. In a page that scrolls the viewport, set it to the height of the sticky app bar."
      >
        <div class="docs-outline-demo">
          <div
            #report
            class="docs-outline-demo__article"
            tabindex="0"
            role="region"
            aria-label="Quarterly report"
          >
            <div class="docs-outline-demo__bar">Quarterly report</div>
            <h3>Summary</h3>
            <p>Sales grew in every region; the new stores opened on time.</p>
            <p>The team grew by four people.</p>
            <h3>Revenue</h3>
            <p>
              Revenue rose by a tenth over the last quarter. The online shop brought in a third of
              it.
            </p>
            <p>Returns stayed at the level of last year.</p>
            <h3>Costs</h3>
            <p>
              Shipping costs rose with the volume. Rent and salaries stayed within the plan for the
              year.
            </p>
            <h3>Outlook</h3>
            <p>The next quarter adds two stores and a faster delivery option.</p>
            <p>The plan for the year stays as it is.</p>
          </div>
          <star-page-outline
            [container]="report"
            [scrollContainer]="report"
            selector="h3"
            [scrollOffset]="48"
            ariaLabel="Report outline"
            [updateHash]="false"
          />
        </div>
      </docs-example>

      <docs-example
        heading="Unstyled with pass-through classes"
        source="page-outline/unstyled"
        [script]="unstyledScript"
        note="unstyled drops the colors, the fonts and the track of the outline and keeps its layout; the indicator takes the text color. pt adds your own classes to the parts (here the navigation and the links)."
      >
        <div class="docs-outline-demo">
          <div
            #notes
            class="docs-outline-demo__article"
            tabindex="0"
            role="region"
            aria-label="Meeting notes"
          >
            <h3>Agenda</h3>
            <p>Review the open points, plan the next release and choose a date for the review.</p>
            <p>Each point gets ten minutes.</p>
            <h3>Decisions</h3>
            <p>The release moves by one week, so the tests can finish.</p>
            <p>The review is on the first Monday of the month.</p>
            <h3>Next steps</h3>
            <p>Everyone updates their open points before Friday.</p>
            <p>The notes go to the whole team.</p>
          </div>
          <star-page-outline
            [container]="notes"
            [scrollContainer]="notes"
            selector="h3"
            ariaLabel="Notes outline"
            [updateHash]="false"
            unstyled
            [pt]="plainPt"
          />
        </div>
      </docs-example>

      <docs-api [of]="['StarPageOutline']" [cssVars]="cssVars" [keyboard]="keyboard" />
    </docs-page>
  `,
})
export class PageOutlinePageContent {
  protected readonly tripSection = signal<string | null>(null);
  protected readonly lastClicked = signal('none');
  protected readonly tripItems: readonly StarPageOutlineItem[] = [
    {
      id: 'trip-planning',
      label: 'Planning',
      children: [
        { id: 'trip-budget', label: 'Budget' },
        { id: 'trip-route', label: 'Route' },
      ],
    },
    { id: 'trip-packing', label: 'Packing' },
    { id: 'trip-travel-day', label: 'Travel day' },
  ];
  protected readonly plainPt: StarPassThrough = {
    navigation: { class: 'docs-plain-outline' },
    linkLabel: { class: 'docs-plain-outline__link' },
  };

  protected readonly itemsScript = `readonly tripSection = signal<string | null>(null);
readonly lastClicked = signal('none');
readonly tripItems: readonly StarPageOutlineItem[] = [
  {
    id: 'trip-planning',
    label: 'Planning',
    children: [
      { id: 'trip-budget', label: 'Budget' },
      { id: 'trip-route', label: 'Route' },
    ],
  },
  { id: 'trip-packing', label: 'Packing' },
  { id: 'trip-travel-day', label: 'Travel day' },
];`;
  protected readonly unstyledScript = `readonly plainPt: StarPassThrough = {
  navigation: { class: 'docs-plain-outline' },
  linkLabel: { class: 'docs-plain-outline__link' },
};`;

  protected readonly cssVars: readonly DocsRow[] = [
    { name: '--star-page-outline-text-color', description: 'Color of the links.' },
    { name: '--star-page-outline-hover-color', description: 'Color of a link under the pointer.' },
    { name: '--star-page-outline-active-color', description: 'Color of the active link.' },
    { name: '--star-page-outline-track-color', description: 'Color of the track line.' },
    {
      name: '--star-page-outline-thumb-color',
      description: 'Color of the indicator of the active link (default: the primary color).',
    },
    {
      name: '--star-page-outline-track-size',
      description: 'Width of the track and of the indicator (default 2px).',
    },
    {
      name: '--star-page-outline-indent',
      description: 'Indent of a nested list, for example the h3 sections (default 0.75rem).',
    },
  ];
  protected readonly keyboard: readonly DocsRow[] = [
    { name: 'Tab', description: 'Moves through the links, in reading order.' },
    {
      name: 'Enter',
      description:
        'Scrolls to the section, marks it active and moves the focus to its heading. The next Tab continues in the section.',
    },
  ];
}

/**
 * Route component of the page. The page has no route stylesheet of its own: the docs shell renders
 * `star-page-outline` beside every page, so the shell stylesheet already holds the partial. The
 * page content is a child component with its own styles.
 */
@Component({
  selector: 'docs-page-outline-page',
  imports: [PageOutlinePageContent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<docs-page-outline-page-content />',
})
export class PageOutlinePage {}
