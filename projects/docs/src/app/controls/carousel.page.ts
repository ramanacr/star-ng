import { ChangeDetectionStrategy, Component, ViewEncapsulation } from '@angular/core';
import { StarButton } from '@star-ng/ui/button';
import { StarHeaderTemplate } from '@star-ng/ui/core';
import {
  StarCarousel,
  StarCarouselIndicator,
  StarCarouselIndicatorLabel,
  StarCarouselItem,
} from '@star-ng/ui/media';
import { DOCS, DocsRow } from '../shared/docs';
import { sampleSet } from '../shared/sample-images';

@Component({
  encapsulation: ViewEncapsulation.None,
  styleUrl: './carousel.page.scss',
  selector: 'docs-carousel-page',
  imports: [
    DOCS,
    StarButton,
    StarCarousel,
    StarCarouselIndicator,
    StarCarouselItem,
    StarHeaderTemplate,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <docs-page
      heading="Carousel"
      lead="A row of slides that scrolls with CSS scroll snap. Swipe and trackpad work as in any scrolling area. Buttons and page dots move by one page."
      importFrom="import { StarCarousel, StarCarouselItem } from '@star-ng/ui/media';"
    >
      <docs-example
        heading="One slide per page"
        source="carousel/basic"
        [script]="basicScript"
        note="Pass the data in items and draw each slide with an ng-template that has the starCarouselItem directive. The template gets the item as the implicit value and the position as index. The previous button is disabled on the first page and the next button on the last page. The page dots show the current page."
      >
        <star-carousel
          style="width: 100%; max-width: 40rem"
          [items]="photos"
          ariaLabel="Warehouse photos"
        >
          <ng-template starCarouselItem [starCarouselItemOf]="photos" let-photo>
            <img
              style="display: block; width: 100%; height: auto"
              [src]="photo.src"
              [alt]="photo.label"
            />
          </ng-template>
        </star-carousel>
      </docs-example>

      <docs-example
        heading="Several slides per page"
        source="carousel/visible"
        [script]="basicScript"
        note="numVisible sets how many slides share one page. Six items with numVisible 3 give two pages."
      >
        <star-carousel
          style="width: 100%; max-width: 40rem"
          [items]="photos"
          [numVisible]="3"
          ariaLabel="Warehouse photo pages"
        >
          <ng-template starCarouselItem [starCarouselItemOf]="photos" let-photo let-index="index">
            <figure style="margin: 0">
              <img
                style="display: block; width: 100%; height: auto"
                [src]="photo.src"
                [alt]="photo.label"
              />
              <figcaption>Slide {{ index + 1 }}</figcaption>
            </figure>
          </ng-template>
        </star-carousel>
      </docs-example>

      <docs-example
        heading="Autoplay"
        source="carousel/autoplay"
        [script]="basicScript"
        note="autoplay is the time in milliseconds between two pages (0 turns it off). The carousel goes back to the first page after the last one. A pause button appears with autoplay, so the user can stop the movement (WCAG 2.2.2). Autoplay also waits while the pointer (pauseOnHover) or the keyboard focus (pauseOnFocus) is inside the carousel; both are true by default. When the user prefers reduced motion, autoplay starts paused and the Play button starts it; autoplayReducedMotion starts it anyway."
      >
        <star-carousel
          style="width: 100%; max-width: 40rem"
          [items]="photos"
          [autoplay]="4000"
          ariaLabel="Automatic photos"
        >
          <ng-template starCarouselItem [starCarouselItemOf]="photos" let-photo>
            <img
              style="display: block; width: 100%; height: auto"
              [src]="photo.src"
              [alt]="photo.label"
            />
          </ng-template>
        </star-carousel>
      </docs-example>

      <docs-example
        heading="Fade"
        source="carousel/fade"
        [script]="basicScript"
        note="transition fade shows each page in place and cross-fades to the next one instead of scrolling. The slides of every page share one place, so the carousel keeps the height of the tallest slide. Under reduced motion the page changes at once. A fade carousel has no swipe: keep the previous and next buttons or give your own controls. --star-carousel-fade-duration sets the duration."
      >
        <star-carousel
          style="width: 100%; max-width: 40rem"
          [items]="photos"
          transition="fade"
          circular
          ariaLabel="Faded photos"
        >
          <ng-template starCarouselItem [starCarouselItemOf]="photos" let-photo>
            <img
              style="display: block; width: 100%; height: auto"
              [src]="photo.src"
              [alt]="photo.label"
            />
          </ng-template>
        </star-carousel>
      </docs-example>

      <docs-example
        heading="Progress dashes"
        source="carousel/progress"
        [script]="progressScript"
        note="indicators progress draws one dash per page. With autoplay the dash of the current page fills over the interval and the page changes when it is full; the dashes before stay full. The fill stops with Pause, hover and focus and goes on from where it stopped. Under reduced motion the current dash is full at once and autoplay starts paused. indicatorLabel names each dash button; the current one has aria-current. The --star-carousel-dash-* tokens set the size, gap, radius and colours."
      >
        <star-carousel
          style="width: 100%; max-width: 40rem"
          [items]="photos.slice(0, 3)"
          [autoplay]="8000"
          transition="fade"
          indicators="progress"
          [indicatorLabel]="announcementLabel"
          ariaLabel="Announcements"
        >
          <ng-template starCarouselItem [starCarouselItemOf]="photos" let-photo>
            <img
              style="display: block; width: 100%; height: auto"
              [src]="photo.src"
              [alt]="photo.label"
            />
          </ng-template>
        </star-carousel>
      </docs-example>

      <docs-example
        heading="Controls in the header"
        source="carousel/external"
        [script]="basicScript"
        note="showNavigators false and showAutoplayButton false hide the built-in buttons; the header gives its own Previous, Pause or Play, and Next buttons that call previous(), pause(), play() and next() and read the playing() signal (a template reference to the carousel). With autoplay hidden from the built-in controls, the application must show a pause control (WCAG 2.2.2). The starCarouselIndicator template draws each page button as a dash; its progress (0 to 1) is the part of the interval that has passed on the current page, so the dash fills up until the next page."
      >
        <star-carousel
          #featured
          style="width: 100%; max-width: 40rem"
          [items]="photos"
          [autoplay]="5000"
          [showNavigators]="false"
          [showAutoplayButton]="false"
          transition="fade"
          ariaLabel="Featured photos"
        >
          <ng-template starHeader>
            <div style="display: flex; align-items: center; justify-content: space-between">
              <strong>Featured</strong>
              <div style="display: flex; gap: 0.25rem">
                <star-button
                  variant="ghost"
                  size="sm"
                  iconOnly
                  leadingIcon="ph-bold ph-caret-left star-icon-mirror"
                  ariaLabel="Previous"
                  (pressed)="featured.previous()"
                />
                <star-button
                  variant="ghost"
                  size="sm"
                  iconOnly
                  [leadingIcon]="featured.playing() ? 'ph-bold ph-pause' : 'ph-bold ph-play'"
                  [ariaLabel]="featured.playing() ? 'Pause' : 'Play'"
                  (pressed)="featured.playing() ? featured.pause() : featured.play()"
                />
                <star-button
                  variant="ghost"
                  size="sm"
                  iconOnly
                  leadingIcon="ph-bold ph-caret-right star-icon-mirror"
                  ariaLabel="Next"
                  (pressed)="featured.next()"
                />
              </div>
            </div>
          </ng-template>
          <ng-template starCarouselItem [starCarouselItemOf]="photos" let-photo>
            <img
              style="display: block; width: 100%; height: auto"
              [src]="photo.src"
              [alt]="photo.label"
            />
          </ng-template>
          <ng-template starCarouselIndicator let-active="active" let-progress="progress">
            <span
              style="
                display: block;
                width: 2rem;
                height: 4px;
                border-radius: 2px;
                overflow: hidden;
                background: var(--star-border-strong);
              "
            >
              <span
                style="display: block; height: 100%; background: var(--star-primary)"
                [style.width.%]="active ? (featured.playing() ? progress * 100 : 100) : 0"
              ></span>
            </span>
          </ng-template>
        </star-carousel>
      </docs-example>

      <h2>Right-to-left</h2>
      <p>
        With <code>dir="rtl"</code> the first slide is on the right and the pages run to the left:
        the scroll offset of the track is zero or negative. The previous and next arrows turn
        around. See the Right-to-left guide.
      </p>

      <docs-api
        [of]="['StarCarousel', 'StarCarouselItem', 'StarCarouselIndicator']"
        [slots]="slots"
        [cssVars]="cssVars"
        [keyboard]="keyboard"
      />

      <h2>Methods and signals</h2>
      <div class="docs-table-wrap">
        <table class="docs-table">
          <caption>
            Public methods and signals of StarCarousel
          </caption>
          <thead>
            <tr>
              <th scope="col">Member</th>
              <th scope="col">Description</th>
            </tr>
          </thead>
          <tbody>
            @for (row of members; track row.name) {
              <tr>
                <th scope="row">
                  <code>{{ row.name }}</code>
                </th>
                <td>{{ row.description }}</td>
              </tr>
            }
          </tbody>
        </table>
      </div>

      <h2>Technical notes</h2>
      <p>
        All slides are in the page. The carousel does not load slides on demand, so use it for a
        short list. The region has the role <code>region</code> with
        <code>aria-roledescription="carousel"</code>, and each slide is a group with the description
        <code>slide</code> and the name "n of total". As in the WAI-ARIA carousel pattern, the track
        is a live region: <code>off</code> while autoplay turns the pages, so a screen reader does
        not read every page, and <code>polite</code> when autoplay is off or paused and while the
        keyboard focus is inside the carousel.
      </p>
      <p>
        The public methods <code>next()</code>, <code>previous()</code>, <code>goTo(page)</code>,
        <code>play()</code> and <code>pause()</code>, the signal <code>playing()</code> and the
        <code>page</code> model (with its <code>pageChange</code> output) let the application drive
        the carousel from its own controls. A slide carousel scrolls smooth, or without animation
        when the user prefers reduced motion.
      </p>
    </docs-page>
  `,
})
export class CarouselPage {
  protected readonly photos = sampleSet('Warehouse', 6, 480, 270);

  protected readonly basicScript = `readonly photos = sampleSet('Warehouse', 6, 480, 270);
// sampleSet makes { label, src } objects. src is an inline SVG data URL.`;

  protected readonly announcementLabel: StarCarouselIndicatorLabel = (n, total) =>
    `Show announcement ${n} of ${total}`;

  protected readonly progressScript = `readonly photos = sampleSet('Warehouse', 6, 480, 270);
readonly announcementLabel: StarCarouselIndicatorLabel = (n, total) =>
  \`Show announcement \${n} of \${total}\`;`;

  protected readonly slots: readonly DocsRow[] = [
    {
      name: 'ng-template[starHeader] / ng-template[starFooter]',
      description:
        'Content child. Content above and below the carousel. PrimeNG #header and #footer.',
    },
    {
      name: 'ng-template[starIcon]',
      description:
        'Content child. "previous" or "next" replaces the icon of that button. PrimeNG #previousicon and #nexticon.',
    },
    {
      name: 'ng-template[starCarouselIndicator]',
      description:
        'Content child. The content of each page dot; let-active is true for the current page, and let-progress is the part of the autoplay interval that has passed on it (0 to 1, updated once per frame only while the pages turn). The button keeps its name.',
    },
    {
      name: 'ng-template[starCarouselItem]',
      description:
        'Template of one slide. The context has $implicit (the item) and index (its position).',
    },
  ];
  protected readonly cssVars: readonly DocsRow[] = [
    {
      name: '--star-visible',
      description: 'Number of slides per page. The component sets it from numVisible.',
    },
    { name: '--star-border-strong', description: 'Color of the inactive page dots.' },
    { name: '--star-primary', description: 'Color of the active page dot.' },
    {
      name: '--star-carousel-fade-duration',
      description:
        'Duration of the cross-fade of transition fade. Default --star-duration-slow (0.35s); 0s under reduced motion.',
    },
    {
      name: '--star-carousel-dash-width',
      description: 'Width of a progress dash (indicators progress). Default 1.5rem.',
    },
    {
      name: '--star-carousel-dash-height',
      description:
        'Height of a progress dash. Default 0.25rem; the button around it stays 24px tall.',
    },
    {
      name: '--star-carousel-dash-gap',
      description: 'Space between the progress dashes. Default 0.375rem.',
    },
    {
      name: '--star-carousel-dash-radius',
      description: 'Corner radius of a progress dash. Default --star-radius-pill.',
    },
    {
      name: '--star-carousel-dash-track',
      description: 'Colour of the empty part of a progress dash. Default --star-border-strong.',
    },
    {
      name: '--star-carousel-dash-color',
      description: 'Colour of the filled part of a progress dash. Default --star-primary.',
    },
    {
      name: '--star-carousel-dash-fill',
      description: 'How full a progress dash is, 0 to 1. The component sets it on each fill.',
    },
    {
      name: '--star-carousel-slot',
      description:
        'Place of a slide on its page (from 1) in a fade carousel. The component sets it on each slide.',
    },
  ];
  protected readonly members: readonly DocsRow[] = [
    {
      name: 'next()',
      description: 'Goes to the next page (to the first one from the last with circular).',
    },
    {
      name: 'previous()',
      description: 'Goes to the previous page (to the last one from the first with circular).',
    },
    {
      name: 'goTo(page)',
      description:
        'Goes to a page, from 0. A slide carousel scrolls there (at once under reduced motion); a fade carousel shows it in place.',
    },
    {
      name: 'play()',
      description: 'Starts autoplay or goes on with it, also under reduced motion. Needs autoplay.',
    },
    { name: 'pause()', description: 'Stops autoplay until play() or the Play button.' },
    {
      name: 'playing()',
      description:
        'Signal: autoplay is on and not paused with pause(). It stays true while the carousel only waits for the pointer or the focus to leave.',
    },
    {
      name: 'page() / pageChange',
      description: 'The page model (the current page, from 0) and its output.',
    },
  ];
  protected readonly keyboard: readonly DocsRow[] = [
    {
      name: 'Tab / Shift+Tab',
      description: 'Moves between pause, previous, next and the page dots.',
    },
    {
      name: 'Enter / Space',
      description: 'On a button: pauses or plays, goes one page back or forward, or opens a page.',
    },
  ];
}
