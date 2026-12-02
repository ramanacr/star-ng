import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  debounced,
  ElementRef,
  inject,
  Injector,
  model,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import {
  StarAppSidebar,
  StarAppSidebarHeader,
  StarAppSidebarItem,
  StarAppSidebarSection,
} from '@star-ng/ui/app-sidebar';
import { DOCS_GROUP_ICONS, DOCS_NAV, DocsNavGroup } from './nav';
import { currentPath, pathOf } from './shared/current-path';

/** Elements that take typed text: the search shortcut must not take their keys. */
const TYPING_TARGET =
  'input, textarea, select, [contenteditable=""], [contenteditable="true"], [role="textbox"], [role="combobox"], [role="grid"], [role="treegrid"], [role="spinbutton"]';

/**
 * Side navigation of the docs application, built with the library's own `star-app-sidebar` in
 * `mode="overlay"`: it stays in the layout on a wide screen and moves into the sidebar's drawer
 * (a modal `star-drawer`: the page behind is inert, Escape closes it and the focus returns to
 * the menu button) on a small one. `open` is the state of that drawer.
 *
 * Structure: one section without a heading, in which every group of `DOCS_NAV` is an expandable
 * item (icon, label, chevron) and its pages are the nested items (`routerLink`). The group items
 * are the headings, so a section heading would only repeat them. The search field is in the
 * header part, which stays at the top while the list scrolls.
 *
 * This is a component of its own, not part of the shell template, because a `routerLink` on a
 * `star-app-sidebar-item` must not meet the `RouterLink` directive of the shell (the directive
 * would also attach to the item element): this file does not import it.
 */
@Component({
  selector: 'docs-nav',
  imports: [StarAppSidebar, StarAppSidebarHeader, StarAppSidebarSection, StarAppSidebarItem],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown)': 'onDocumentKey($event)' },
  template: `
    <!-- One section without a heading: the group items are the headings. A section heading
         would only repeat them. -->
    <star-app-sidebar
      #sidebar
      id="docs-nav"
      class="docs-nav"
      [class.docs-nav--scrolled]="scrolled()"
      mode="overlay"
      [breakpoint]="800.02"
      drawerSize="20rem"
      ariaLabel="Pages"
      [(visible)]="open"
    >
      <star-app-sidebar-header>
        <label class="docs-nav__search">
          <span class="star-sr-only">Search pages</span>
          <i class="ph-bold ph-magnifying-glass" aria-hidden="true"></i>
          <input
            #search
            type="search"
            name="docs-search"
            placeholder="Search pages…"
            aria-describedby="docs-nav-search-hint"
            enterkeyhint="go"
            autocomplete="off"
            spellcheck="false"
            data-autofocus
            [value]="query()"
            (input)="onInput($any($event.target).value)"
            (keydown.enter)="openFirstMatch()"
          />
          <kbd class="docs-nav__key" aria-hidden="true">/</kbd>
        </label>
        <p id="docs-nav-search-hint" class="star-sr-only">
          Enter opens the first match. Slash moves the focus back to this field.
        </p>
        <!-- The live region is always in the page (it must exist before its text changes) and
             is read out once typing pauses. The visible "no match" text follows the list at
             once; it is hidden from screen readers, which get the live region. -->
        <p class="star-sr-only" role="status">{{ status() }}</p>
      </star-app-sidebar-header>
      @if (noMatch(); as text) {
        <p class="docs-nav__status" aria-hidden="true">{{ text }}</p>
      }
      <star-app-sidebar-section>
        @for (group of groups(); track group.label) {
          <star-app-sidebar-item
            class="docs-nav__group"
            [class.docs-nav__group--active]="group.label === activeGroup()"
            [label]="group.label"
            [icon]="icons[group.label]"
            [expanded]="isOpen(group.label)"
            (expandedChange)="setOpen(group.label, $event)"
          >
            @for (item of group.items; track item.path) {
              <star-app-sidebar-item [label]="item.label" [routerLink]="'/' + item.path" />
            }
          </star-app-sidebar-item>
        }
      </star-app-sidebar-section>
    </star-app-sidebar>
  `,
})
export class DocsNav {
  private readonly router = inject(Router);
  private readonly injector = inject(Injector);
  private readonly search = viewChild.required<ElementRef<HTMLInputElement>>('search');
  private readonly sidebar = viewChild.required('sidebar', { read: ElementRef });
  /** Open state of the drawer of a small screen. On a wide screen the navigation is always shown. */
  readonly open = model(false);

  /** The navigation list is scrolled: the sticky search header then shows a shadow. */
  protected readonly scrolled = signal(false);
  /** Phosphor icon classes of the navigation groups. */
  protected readonly icons = DOCS_GROUP_ICONS;

  /**
   * Path of the current page (without query and fragment), for example `/controls/button`. The
   * first value is the address of the browser, not `Router.url` (which is `/` until the first
   * navigation ends): the group of the prerendered page stays open while the application starts.
   */
  private readonly path = signal(currentPath());
  /** The label of the navigation group that holds the current page, or undefined (home, not found). */
  protected readonly activeGroup = computed(() => {
    const path = this.path();
    return DOCS_NAV.find((group) => group.items.some((item) => '/' + item.path === path))?.label;
  });
  /**
   * What the visitor decided for a group: `true` opened, `false` closed. A group without an entry
   * follows the current page: it is open while the page is one of its pages. So the group of the
   * page is open on load, on a deep link and in the prerendered HTML; a group that only opened
   * for the page closes again when the visitor leaves it, and a group that the visitor opened
   * stays open. A group that the visitor closed while it held the page opens again when a
   * navigation arrives in it.
   */
  private readonly decided = signal<ReadonlyMap<string, boolean>>(new Map());
  /** Groups closed by the visitor while a search is active (a search opens every group it shows). */
  private readonly closedInSearch = signal<ReadonlySet<string>>(new Set());

  constructor() {
    this.router.events
      .pipe(takeUntilDestroyed())
      .subscribe((event) => event instanceof NavigationEnd && this.onNavigated(event));
    afterNextRender(() => {
      this.revealCurrentPage();
      // Scroll events do not bubble: a capturing listener sees the list of the static sidebar
      // and of its drawer alike.
      this.sidebar().nativeElement.addEventListener(
        'scroll',
        (event: Event) => {
          const target = event.target;
          if (target instanceof HTMLElement) this.scrolled.set(target.scrollTop > 0);
        },
        { capture: true, passive: true },
      );
    });
  }

  private onNavigated(event: NavigationEnd): void {
    this.path.set(pathOf(event.urlAfterRedirects));
    const group = this.activeGroup();
    if (group && this.decided().get(group) === false) this.decide(group, undefined);
    afterNextRender(() => this.revealCurrentPage(), { injector: this.injector });
  }

  /** Scrolls the navigation list (and only the list) so that the link of the current page shows. */
  private revealCurrentPage(): void {
    const link = this.sidebar().nativeElement.querySelector('a[aria-current="page"]');
    const list = link?.closest('.star-app-sidebar__body, .star-dialog__body');
    if (!(link instanceof HTMLElement) || !(list instanceof HTMLElement) || !list.offsetParent) {
      return;
    }
    const box = link.getBoundingClientRect();
    const frame = list.getBoundingClientRect();
    const margin = 48;
    if (box.top < frame.top + margin) list.scrollTop -= frame.top + margin - box.top;
    else if (box.bottom > frame.bottom - margin)
      list.scrollTop += box.bottom - frame.bottom + margin;
  }

  protected onInput(text: string): void {
    this.query.set(text);
    // A cleared search forgets what the visitor closed in it.
    if (!text.trim() && this.closedInSearch().size) this.closedInSearch.set(new Set());
  }

  /** Whether a group shows its pages: every group of a search result, else the decided state. */
  protected isOpen(label: string): boolean {
    if (this.searching()) return !this.closedInSearch().has(label);
    return this.decided().get(label) ?? label === this.activeGroup();
  }

  /** The visitor opened or closed a group. */
  protected setOpen(label: string, open: boolean): void {
    if (this.searching()) {
      this.closedInSearch.update((set) => {
        const next = new Set(set);
        if (open) next.delete(label);
        else next.add(label);
        return next;
      });
      return;
    }
    // Back to "follow the page" when the choice equals what the page would do.
    this.decide(label, open === (label === this.activeGroup()) ? undefined : open);
  }

  private decide(label: string, open: boolean | undefined): void {
    this.decided.update((map) => {
      const next = new Map(map);
      if (open === undefined) next.delete(label);
      else next.set(label, open);
      return next;
    });
  }

  /** Focuses the search field; on a small screen it opens the drawer first. */
  private focusSearch(): void {
    const input = this.search().nativeElement;
    // The field has no box while the drawer is closed or the sidebar is hidden.
    if (!input.offsetParent) {
      this.open.set(true);
      afterNextRender(() => this.search().nativeElement.focus(), { injector: this.injector });
      return;
    }
    input.focus();
    input.select();
  }

  /** Opens the first page that matches the search text. */
  protected openFirstMatch(): void {
    const first = this.groups()[0]?.items[0];
    if (!this.query().trim() || !first) return;
    this.open.set(false);
    void this.router.navigateByUrl('/' + first.path);
  }

  /**
   * Slash moves the focus to the page search. Escape needs no code here: in the drawer the
   * modal `<dialog>` closes with it and returns the focus to the menu button. Ctrl+K is left to
   * the pages: the command palette example opens with it.
   */
  protected onDocumentKey(event: KeyboardEvent): void {
    const slash = event.key === '/' && !event.ctrlKey && !event.metaKey && !event.altKey;
    if (!slash || event.defaultPrevented) return;
    const target = event.target;
    if (target instanceof Element && target.closest(TYPING_TARGET)) return;
    event.preventDefault();
    this.focusSearch();
  }

  protected readonly query = signal('');
  private readonly searching = computed(() => this.query().trim() !== '');

  /** Navigation groups, filtered by the search text at once (label and keywords). */
  protected readonly groups = computed(() => filterNav(this.query()));

  /**
   * The search text once typing has paused for `SEARCH_STATUS_WAIT` ms. Experimental Angular
   * `debounced()` (22.0), used in the docs application only: the library uses stable APIs only.
   * The list filters at once; only the status below waits, so a screen reader reads the result
   * once per pause instead of once per key.
   */
  private readonly settledQuery = debounced(() => this.query(), SEARCH_STATUS_WAIT);

  /** Result of the settled search, for a screen reader (the live region). */
  protected readonly status = computed(() => {
    const query = this.settledQuery.value().trim();
    if (!query) return '';
    const count = countPages(filterNav(query));
    if (!count) return noMatchText(query);
    return count === 1 ? '1 page matches.' : `${count} pages match.`;
  });

  /** The visible "no match" text, at once with the list (empty while pages match). */
  protected readonly noMatch = computed(() => {
    const query = this.query().trim();
    return query && !this.groups().length ? noMatchText(query) : '';
  });
}

function noMatchText(query: string): string {
  return `No page matches “${query}”.`;
}

/** Wait of the search status after the last key, in ms. */
const SEARCH_STATUS_WAIT = 400;

/** The navigation groups whose pages contain every word of `query` (label, keywords, group). */
function filterNav(query: string): readonly DocsNavGroup[] {
  const words = query.toLocaleLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return DOCS_NAV;
  return DOCS_NAV.map((group) => ({
    ...group,
    items: group.items.filter((item) => {
      const text = `${item.label} ${item.keywords ?? ''} ${group.label}`.toLocaleLowerCase();
      return words.every((word) => text.includes(word));
    }),
  })).filter((group) => group.items.length);
}

function countPages(groups: readonly DocsNavGroup[]): number {
  return groups.reduce((sum, group) => sum + group.items.length, 0);
}
