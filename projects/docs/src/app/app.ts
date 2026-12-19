import { ViewportScroller } from '@angular/common';
import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  DOCUMENT,
  effect,
  ElementRef,
  inject,
  Injector,
  signal,
  viewChild,
} from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterOutlet } from '@angular/router';
import { StarConfirmHost } from '@star-ng/ui/dialog';
import { StarPageOutline, StarPageOutlineItem } from '@star-ng/ui/page-outline';
import { StarThemeSwitch } from '@star-ng/ui/theme-switch';
import { StarToast } from '@star-ng/ui/toast';
import { DocsNav } from './docs-nav';
import { currentPath, pathOf } from './shared/current-path';

/** `localStorage` key of the saved text direction of the docs application. */
export const DIRECTION_KEY = 'star-direction';

/** Space (px) between the sticky header and a heading that a link scrolls to. */
const ANCHOR_GAP = 16;

/** Number of items of an outline, nested ones included. */
function countItems(items: readonly StarPageOutlineItem[]): number {
  return items.reduce((sum, item) => sum + 1 + countItems(item.children ?? []), 0);
}

/**
 * Shell of the docs application: header, side navigation (`DocsNav`, on the library's own
 * `star-app-sidebar`), the page outlet and, on a wide screen, the "On this page" outline of the
 * page (the library's own `star-page-outline`). The menu button of a small screen opens the drawer
 * of the navigation.
 */
@Component({
  selector: 'docs-root',
  imports: [
    RouterOutlet,
    RouterLink,
    DocsNav,
    StarToast,
    StarConfirmHost,
    StarThemeSwitch,
    StarPageOutline,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <a class="docs-skip" href="#main">Skip to content</a>
    <header #header class="docs-header">
      <button
        type="button"
        class="docs-header__button docs-header__menu"
        aria-controls="docs-nav"
        aria-haspopup="dialog"
        [attr.aria-expanded]="navOpen()"
        aria-label="Pages menu"
        (click)="navOpen.set(true)"
      >
        <i class="ph-bold ph-list" aria-hidden="true"></i>
      </button>
      <a class="docs-header__brand" routerLink="/">
        <svg class="docs-header__mark" viewBox="0 0 64 64" aria-hidden="true" focusable="false">
          <g class="docs-header__mark-brackets">
            <path d="M14 20L4 32L14 44" />
            <path d="M43 46L49 18" />
            <path d="M53 20L61 32L53 44" />
          </g>
          <path
            class="docs-header__mark-star"
            d="M28 19C28.9 28 31 30.1 40 31C31 31.9 28.9 34 28 43C27.1 34 25 31.9 16 31C25 30.1 27.1 28 28 19Z"
          />
        </svg>
        <span translate="no">StarNG</span>
      </a>
      <span class="docs-header__spacer"></span>
      <button
        type="button"
        class="docs-header__button docs-header__dir"
        [attr.aria-label]="'Text direction: ' + (rtl() ? 'RTL' : 'LTR')"
        [attr.aria-pressed]="rtl()"
        (click)="toggleDirection()"
      >
        {{ rtl() ? 'RTL' : 'LTR' }}
      </button>
      <star-theme-switch />
      <a
        class="docs-header__button"
        href="https://github.com/ramanacr/star-ng"
        aria-label="StarNG on GitHub"
      >
        <i class="ph-bold ph-github-logo" aria-hidden="true"></i>
      </a>
    </header>

    <div class="docs-body" [class.docs-body--outline]="showOutline()">
      <docs-nav [(open)]="navOpen" />
      <main id="main" class="docs-main" tabindex="-1">
        <router-outlet />
      </main>
      <!-- Outside main: the visual tests capture main only. The outline is the nav landmark. -->
      <div class="docs-outline" [hidden]="!showOutline()">
        <star-page-outline
          container="#main"
          selector="h2, h3"
          exclude=".docs-example__live, .docs-api h3"
          heading="On this page"
          [scrollOffset]="outlineOffset()"
          (collected)="outlineCount.set(countItems($event))"
        />
      </div>
      <footer class="docs-footer">
        <p>
          PrimeNG, Angular Material, Ignite UI, Kendo UI, Syncfusion, DevExtreme and AG Grid are
          trademarks of their respective owners. StarNG has no affiliation with these owners, and
          they do not endorse it. The docs name these products only to show which StarNG API does
          the same job.
        </p>
        <p>
          The published docs count page views with
          <a href="https://plausible.io/data-policy" rel="noopener">Plausible</a>: no cookies, no
          personal data, only aggregate page counts.
        </p>
      </footer>
    </div>
    <star-toast />
    <star-confirm-host />
  `,
})
export class App {
  private readonly document = inject(DOCUMENT);
  private readonly header = viewChild.required<ElementRef<HTMLElement>>('header');
  /** The navigation drawer of a small screen. On a wide screen the navigation is always shown. */
  protected readonly navOpen = signal(false);
  /** Right-to-left layout: sets `dir` on `<html>` and is remembered in `localStorage`. */
  protected readonly rtl = signal(this.storedRtl());

  private readonly router = inject(Router);
  private readonly injector = inject(Injector);
  private readonly outline = viewChild.required(StarPageOutline);
  /**
   * Path of the current page. The router has not navigated yet when the application starts
   * (`router.url` is `/`), so the first value is the address of the browser: the outline column of
   * the prerendered page stays when the page takes over, and the page does not move.
   */
  private readonly path = signal(currentPath());
  /**
   * Sections that the outline found on the current page; `null` until it has read the page (the
   * prerendered page, the first moments after a page change). Unknown counts as enough, so the
   * column is there from the first paint and the page does not move when the outline fills.
   */
  protected readonly outlineCount = signal<number | null>(null);
  /**
   * The outline column: on every page but the home page, unless the page has fewer than two
   * sections. The stylesheet shows it on a wide screen only.
   */
  protected readonly showOutline = computed(
    () => this.path() !== '/' && (this.outlineCount() ?? 2) >= 2,
  );
  /** Line of the scroll-spy and target of an outline link: just below the sticky header. */
  protected readonly outlineOffset = signal(56 + ANCHOR_GAP);
  protected readonly countItems = countItems;

  constructor() {
    // The header stays on top of the page. A link to an anchor (`#api`, an example heading)
    // scrolls the target to just below the header, not under it.
    inject(ViewportScroller).setOffset(() => [
      0,
      this.header().nativeElement.offsetHeight + ANCHOR_GAP,
    ]);
    afterNextRender(() =>
      this.outlineOffset.set(this.header().nativeElement.offsetHeight + ANCHOR_GAP),
    );
    // A new page: the outline reads its headings as soon as the page has rendered. Content that
    // comes later (a deferred block) reaches it through its content observer and `collected`.
    this.router.events.subscribe((event) => {
      if (!(event instanceof NavigationEnd)) return;
      const path = pathOf(event.urlAfterRedirects);
      if (path === this.path()) return;
      this.path.set(path);
      this.outlineCount.set(null);
      afterNextRender(
        () => {
          const outline = this.outline();
          outline.refresh();
          this.outlineCount.set(countItems(outline.entries()));
        },
        { injector: this.injector },
      );
    });
    // Set at once (not only in the effect), so the first render already has the direction.
    this.document.documentElement.dir = this.rtl() ? 'rtl' : 'ltr';
    effect(() => {
      this.document.documentElement.dir = this.rtl() ? 'rtl' : 'ltr';
    });
  }

  protected toggleDirection(): void {
    const next = !this.rtl();
    this.rtl.set(next);
    try {
      this.document.defaultView?.localStorage.setItem(DIRECTION_KEY, next ? 'rtl' : 'ltr');
    } catch {
      // Storage can be blocked (private mode): the choice then lasts for this visit only.
    }
  }

  private storedRtl(): boolean {
    try {
      return this.document.defaultView?.localStorage.getItem(DIRECTION_KEY) === 'rtl';
    } catch {
      return false;
    }
  }
}
