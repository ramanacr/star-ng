import { _IdGenerator } from '@angular/cdk/a11y';
import { Location, NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
  afterRenderEffect,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  DOCUMENT,
  effect,
  ElementRef,
  inject,
  input,
  model,
  numberAttribute,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import {
  STAR_UI_TEXT,
  StarPart,
  starPrefersReducedMotion,
  StarStyled,
  ɵSTAR_PART_HOST,
} from '@star-ng/ui/core';

/** One entry of `star-page-outline`: a link to a section of the page. */
export interface StarPageOutlineItem {
  /** Id of the target element in the page, usually the heading of the section. */
  readonly id: string;
  /** Text of the link. */
  readonly label: string;
  /**
   * Heading level: 2 for an `h2`, 3 for an `h3`. An item with a higher level than the item before
   * it is nested under that item. Default: 2, or one more than the parent for `children`.
   */
  readonly level?: number;
  /** Nested items, for example the `h3` sections of an `h2` section. */
  readonly children?: readonly StarPageOutlineItem[];
}

/** A section of the page and the element that the scroll-spy watches. */
interface Target {
  readonly id: string;
  readonly element: HTMLElement;
}

/** Wait (ms) after the last relevant change of the content before the outline is read again. */
const COLLECT_DEBOUNCE_MS = 100;
/** A heading this close below the offset line (px) already counts as reached (rounding). */
const LINE_SLACK = 4;
/** Distance (px) from the end of the scroll range that counts as the bottom of the page. */
const BOTTOM_SLACK = 2;
/** Attribute of a heading whose outline text differs from its own text. */
const LABEL_ATTRIBUTE = 'data-star-outline-label';
const THUMB_ON = 'star-page-outline__thumb--on';
const THUMB_INSTANT = 'star-page-outline__thumb--instant';

/**
 * Id of a heading from its text: lowercase, accents removed, every run of other characters than
 * letters and digits turned into one dash. Letters of every script stay. `section` when nothing
 * is left.
 */
function slug(text: string): string {
  return (
    text
      .normalize('NFKD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, '-')
      .replace(/^-+|-+$/g, '') || 'section'
  );
}

/** Level of a heading: the digit of `h1`–`h6`, else `aria-level`, else 2. */
function levelOf(element: Element): number {
  const tag = /^h([1-6])$/i.exec(element.tagName);
  if (tag) return Number(tag[1]);
  const aria = Number(element.getAttribute('aria-level'));
  return Number.isInteger(aria) && aria > 0 ? aria : 2;
}

/** A selector query that returns nothing for an invalid selector instead of throwing. */
function safeMatches(element: Element, selector: string): boolean {
  try {
    return element.matches(selector) || !!element.querySelector(selector);
  } catch {
    return false;
  }
}

/** Mutable form of an item while the tree is built. */
interface Node {
  id: string;
  label: string;
  level: number;
  children: Node[];
}

/** Nests a flat list by level: an item goes under the nearest earlier item of a lower level. */
function nest(
  flat: readonly { id: string; label: string; level: number }[],
): StarPageOutlineItem[] {
  const roots: Node[] = [];
  const stack: Node[] = [];
  for (const entry of flat) {
    const node: Node = { ...entry, children: [] };
    while (stack.length && stack[stack.length - 1].level >= node.level) stack.pop();
    (stack.length ? stack[stack.length - 1].children : roots).push(node);
    stack.push(node);
  }
  const done = (node: Node): StarPageOutlineItem =>
    node.children.length
      ? { id: node.id, label: node.label, level: node.level, children: node.children.map(done) }
      : { id: node.id, label: node.label, level: node.level };
  return roots.map(done);
}

/** The items of the `items` input as a tree with a level on each item. */
function normalize(items: readonly StarPageOutlineItem[]): StarPageOutlineItem[] {
  const flat: { id: string; label: string; level: number }[] = [];
  const walk = (list: readonly StarPageOutlineItem[], parentLevel: number) => {
    for (const item of list) {
      const level = Math.max(item.level ?? parentLevel + 1, parentLevel + 1);
      flat.push({ id: item.id, label: item.label, level });
      if (item.children?.length) walk(item.children, level);
    }
  };
  walk(items, 1);
  return nest(flat);
}

/** The items of a tree in reading order. */
function flatten(items: readonly StarPageOutlineItem[]): StarPageOutlineItem[] {
  return items.flatMap((item) => [item, ...flatten(item.children ?? [])]);
}

function sameItems(a: readonly StarPageOutlineItem[], b: readonly StarPageOutlineItem[]): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

/**
 * "On this page" outline (table of contents) with scroll-spy: a list of links to the sections of
 * a page that marks the section in view. Material, PrimeNG: none.
 *
 * - Automatic mode (no `items`): the outline reads the headings that match `selector` (default
 *   `h2, h3`) in `container` (an element or a selector, default the document body). A heading
 *   without an id gets one from its text (`Getting started` gives `getting-started`, a second one
 *   `getting-started-2`). A `MutationObserver` reads the content again when headings come or go
 *   (a lazy route, a deferred block), so the outline follows the page. Leave headings out with
 *   `exclude`; give a heading a shorter outline text with `data-star-outline-label`.
 * - Explicit mode: `items` lists the sections (`{ id, label, level, children }`), the targets are
 *   the elements with those ids.
 * - Scroll-spy (`IntersectionObserver`): the active section is the last one whose heading is above
 *   the offset line, `scrollOffset` pixels below the top of the viewport or of `scrollContainer`
 *   (the height of a sticky header). At the bottom of the page the last section is active.
 *   `[(activeId)]` binds it; the active link has `aria-current="location"`.
 * - A click scrolls to the section, `scrollOffset` below the top (smooth, instant under reduced
 *   motion), replaces the hash of the address (no new history entry; `updateHash` turns it off),
 *   moves the focus to the heading and emits `navigate`. A link opened in a new tab keeps a
 *   working address.
 * - A `<nav>` landmark named by `ariaLabel` (default "On this page") or by the visible `heading`,
 *   with nested lists of links. The links are in the normal tab order.
 *
 * ```html
 * <star-page-outline container="#article" [scrollOffset]="64" heading="On this page" />
 * <star-page-outline [items]="sections" [(activeId)]="section" />
 * ```
 */
@Component({
  selector: 'star-page-outline',
  hostDirectives: [{ directive: StarStyled, inputs: ['pt', 'unstyled'] }],
  viewProviders: [{ provide: ɵSTAR_PART_HOST, useExisting: StarStyled }],
  imports: [StarPart, NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'star-page-outline',
    '[class.star-page-outline--empty]': '!flat().length',
  },
  template: `
    @if (flat().length) {
      <nav
        data-star-part="navigation"
        class="star-page-outline__nav"
        [attr.aria-label]="navLabel()"
        [attr.aria-labelledby]="navLabel() ? null : headingId"
      >
        @if (heading()) {
          <div data-star-part="headingText" class="star-page-outline__heading" [id]="headingId">
            {{ heading() }}
          </div>
        }
        <div #body data-star-part="body" class="star-page-outline__body">
          <span data-star-part="track" class="star-page-outline__track" aria-hidden="true"></span>
          <span
            #thumb
            data-star-part="thumb"
            class="star-page-outline__thumb"
            aria-hidden="true"
          ></span>
          <ng-container *ngTemplateOutlet="branch; context: { $implicit: entries(), depth: 0 }" />
        </div>
      </nav>
    }
    <ng-template #branch let-items let-depth="depth">
      <ul
        starPart="list"
        class="star-page-outline__list"
        [class.star-page-outline__list--nested]="depth > 0"
      >
        @for (item of items; track item.id) {
          <li data-star-part="item" class="star-page-outline__item">
            <a
              data-star-part="linkLabel"
              class="star-page-outline__link"
              [class.star-page-outline__link--active]="item.id === activeId()"
              [attr.href]="hrefFor(item.id)"
              [attr.aria-current]="item.id === activeId() ? 'location' : null"
              (click)="onClick($event, item)"
              >{{ item.label }}</a
            >
            @if (item.children?.length) {
              <ng-container
                *ngTemplateOutlet="branch; context: { $implicit: item.children, depth: depth + 1 }"
              />
            }
          </li>
        }
      </ul>
    </ng-template>
  `,
})
export class StarPageOutline {
  protected readonly text = inject(STAR_UI_TEXT);
  private readonly document = inject(DOCUMENT);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly location = inject(Location, { optional: true });

  /**
   * The sections, in reading order. `null` (default): automatic mode, the outline reads the
   * headings of `container`.
   */
  readonly items = input<readonly StarPageOutlineItem[] | null>(null);
  /** Automatic mode: the element whose headings make the outline, or a CSS selector of it. Default: the document body. */
  readonly container = input<HTMLElement | string | null>(null);
  /** Automatic mode: the headings to list. Each one is nested under the nearest earlier heading of a lower level. */
  readonly selector = input('h2, h3');
  /** Automatic mode: headings that match this CSS selector, or are inside an element that matches it, are left out. */
  readonly exclude = input<string | null>(null);
  /** Name of the `<nav>` landmark. Default: the visible `heading`, else the `onThisPage` text ("On this page"). */
  readonly ariaLabel = input<string | null>(null);
  /** Visible heading above the links, for example "On this page". It names the landmark when `ariaLabel` is not set. */
  readonly heading = input('');
  /**
   * Distance in pixels from the top of the viewport (or of `scrollContainer`) to the line that a
   * heading must pass to become active. A click scrolls the heading to this line. Set it to the
   * height of a sticky header.
   */
  readonly scrollOffset = input(0, { transform: numberAttribute });
  /** The element that scrolls the content, or a CSS selector of it. Default: the viewport. */
  readonly scrollContainer = input<HTMLElement | string | null>(null);
  /** A click replaces the hash of the address with the id of the section (`history.replaceState`). */
  readonly updateHash = input(true, { transform: booleanAttribute });
  /**
   * Id of the active section. The scroll-spy sets it; a click sets it to the clicked section. A
   * value set from outside shows until the next scroll.
   */
  readonly activeId = model<string | null>(null);

  /** Emits the item of a link that the user activates, before the scroll. */
  readonly navigate = output<StarPageOutlineItem>();
  /**
   * Automatic mode: emits the items each time the headings change, and once after the first
   * reading (an empty list when no heading matches). Use it, for example, to hide an outline
   * with fewer than two sections.
   */
  readonly collected = output<readonly StarPageOutlineItem[]>();

  protected readonly headingId = inject(_IdGenerator).getId('star-page-outline-heading-');
  private readonly browser = signal(false);
  private readonly read = signal<readonly StarPageOutlineItem[]>([]);
  /** The sections shown: the `items` input, or the headings read in automatic mode. */
  readonly entries = computed(() => {
    const items = this.items();
    return items ? normalize(items) : this.read();
  });
  /** @internal The sections in reading order. */
  readonly flat = computed(() => flatten(this.entries()));
  private readonly targets = signal<readonly Target[]>([]);
  protected readonly navLabel = computed(
    () => this.ariaLabel() ?? (this.heading() ? null : this.text.onThisPage),
  );

  /** The address of the page without its hash; `Location` keeps it current on a route change. */
  private readonly path = signal(this.location?.path(false) ?? '');

  private readonly body = viewChild<ElementRef<HTMLElement>>('body');
  private readonly thumb = viewChild<ElementRef<HTMLElement>>('thumb');

  private collectTimer: ReturnType<typeof setTimeout> | undefined;
  private emitted = false;
  private io: IntersectionObserver | null = null;
  private scroller: HTMLElement | null = null;
  private frame = 0;
  private idleTimer: ReturnType<typeof setTimeout> | undefined;
  private wasAtBottom = false;
  /** The section of the last click, kept active while its scroll runs. */
  private pinned: string | null = null;
  /** The scroll of the click has ended: the next scroll is the user's and releases the pin. */
  private pinSettled = false;
  private pinTimer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    const destroy = inject(DestroyRef);
    const unlisten = this.location?.onUrlChange(() => this.path.set(this.location!.path(false)));
    destroy.onDestroy(() => {
      unlisten?.();
      clearTimeout(this.collectTimer);
      clearTimeout(this.idleTimer);
      clearTimeout(this.pinTimer);
    });
    afterNextRender(() => this.browser.set(true));

    // Reads the outline, and again when the content changes.
    effect((onCleanup) => {
      if (!this.browser()) return;
      this.items();
      this.container();
      this.selector();
      this.exclude();
      untracked(() => {
        this.sync();
        const view = this.document.defaultView;
        if (typeof view?.MutationObserver !== 'function') return;
        const observer = new view.MutationObserver((records) => {
          if (this.relevant(records)) this.scheduleSync();
        });
        observer.observe(this.containerElement() ?? this.document.body, {
          childList: true,
          subtree: true,
          characterData: true,
          attributes: true,
          attributeFilter: ['id', 'hidden', LABEL_ATTRIBUTE],
        });
        onCleanup(() => observer.disconnect());
      });
    });

    // The scroll-spy.
    effect((onCleanup) => {
      if (!this.browser()) return;
      const targets = this.targets();
      const offset = this.scrollOffset();
      this.scrollContainer();
      untracked(() => onCleanup(this.watch(targets, offset)));
    });

    // The active indicator follows the active link, and the layout of the links (a new width
    // wraps the labels differently).
    afterRenderEffect(() => {
      this.activeId();
      this.entries();
      this.measure();
    });
    afterRenderEffect((onCleanup) => {
      const body = this.body()?.nativeElement;
      const view = this.document.defaultView;
      if (!body || typeof view?.ResizeObserver !== 'function') return;
      const observer = new view.ResizeObserver(() => this.measure());
      observer.observe(body);
      onCleanup(() => observer.disconnect());
    });
  }

  /** Reads the headings (automatic mode) or finds the targets (explicit mode) again now. */
  refresh(): void {
    if (untracked(this.browser)) this.sync();
  }

  /**
   * Scrolls to the section with the id, `scrollOffset` below the top, marks it active and moves
   * the focus to its heading. Returns `false` when the page has no element with the id.
   */
  scrollToItem(id: string): boolean {
    const target = this.targetOf(id);
    const view = this.document.defaultView;
    if (!target || !view) return false;
    const container = this.scroller;
    const smooth = !starPrefersReducedMotion(this.document);
    const box = target.getBoundingClientRect();
    const current = container
      ? container.scrollTop
      : (this.document.scrollingElement?.scrollTop ?? view.scrollY ?? 0);
    const rootTop = container ? container.getBoundingClientRect().top : 0;
    const top = Math.max(0, current + box.top - rootTop - this.scrollOffset());
    const moves = Math.abs(top - current) >= 1;
    this.pin(id, moves, smooth);
    this.activeId.set(id);
    if (moves) (container ?? view).scrollTo?.({ top, behavior: smooth ? 'smooth' : 'auto' });
    if (this.updateHash()) {
      try {
        view.history.replaceState(view.history.state, '', this.hrefFor(id));
      } catch {
        // A sandboxed frame can refuse a history change: the scroll still happens.
      }
    }
    // A heading is not focusable: tabindex -1 lets the focus land on it without a tab stop.
    if (!target.hasAttribute('tabindex') && target.tabIndex < 0) {
      target.setAttribute('tabindex', '-1');
    }
    target.focus({ preventScroll: true });
    return true;
  }

  /** @internal Address of the link of a section: the current page with the id as hash. */
  hrefFor(id: string): string {
    const page = this.location ? this.location.prepareExternalUrl(this.path()) : '';
    return `${page}#${id}`;
  }

  protected onClick(event: MouseEvent, item: StarPageOutlineItem): void {
    // A modified click (new tab or window) or another button follows the link.
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) {
      return;
    }
    if (!this.targetOf(item.id)) return;
    event.preventDefault();
    this.navigate.emit(item);
    this.scrollToItem(item.id);
  }

  private resolve(ref: HTMLElement | string | null): HTMLElement | null {
    if (!ref) return null;
    if (typeof ref !== 'string') return ref;
    try {
      return this.document.querySelector<HTMLElement>(ref);
    } catch {
      return null;
    }
  }

  private containerElement(): HTMLElement | null {
    return this.resolve(this.container());
  }

  private targetOf(id: string): HTMLElement | null {
    return (
      untracked(this.targets).find((target) => target.id === id)?.element ??
      this.document.getElementById(id)
    );
  }

  private scheduleSync(): void {
    clearTimeout(this.collectTimer);
    this.collectTimer = setTimeout(() => this.sync(), COLLECT_DEBOUNCE_MS);
  }

  /** `true` when a change of the content can change the outline or its targets. */
  private relevant(records: readonly MutationRecord[]): boolean {
    const explicit = this.items() !== null;
    const selector = this.selector();
    return records.some((record) => {
      if (this.host.contains(record.target)) return false;
      if (record.type === 'childList') {
        const nodes = [...record.addedNodes, ...record.removedNodes];
        return nodes.some(
          (node) => node.nodeType === 1 && (explicit || safeMatches(node as Element, selector)),
        );
      }
      if (explicit) return record.type === 'attributes' && record.attributeName === 'id';
      const element =
        record.type === 'characterData' ? record.target.parentElement : (record.target as Element);
      if (!element) return false;
      if (record.type === 'attributes' && record.attributeName === 'hidden') {
        return safeMatches(element, selector);
      }
      try {
        return !!element.closest(selector);
      } catch {
        return false;
      }
    });
  }

  /** Reads the outline and its targets; the signals change only when something changed. */
  private sync(): void {
    clearTimeout(this.collectTimer);
    const explicit = untracked(this.items);
    let targets: Target[];
    if (explicit) {
      targets = flatten(normalize(explicit))
        .map((item) => ({ id: item.id, element: this.document.getElementById(item.id) }))
        .filter((target): target is Target => !!target.element);
    } else {
      const found = this.collect();
      targets = found.targets;
      const changed = !sameItems(found.items, untracked(this.read));
      if (changed) this.read.set(found.items);
      if (changed || !this.emitted) {
        this.emitted = true;
        this.collected.emit(found.items);
      }
    }
    const current = untracked(this.targets);
    const same =
      current.length === targets.length &&
      current.every(
        (target, i) => target.id === targets[i].id && target.element === targets[i].element,
      );
    if (!same) this.targets.set(targets);
  }

  /** The headings of the container: items with unique ids, and their elements. */
  private collect(): { items: StarPageOutlineItem[]; targets: Target[] } {
    const root = this.containerElement() ?? this.document.body;
    const exclude = untracked(this.exclude);
    let headings: HTMLElement[] = [];
    try {
      headings = root ? [...root.querySelectorAll<HTMLElement>(untracked(this.selector))] : [];
    } catch {
      // An invalid selector lists nothing.
    }
    const used = new Set<string>();
    const flat: { id: string; label: string; level: number }[] = [];
    const targets: Target[] = [];
    for (const heading of headings) {
      if (this.host.contains(heading)) continue;
      if (heading.closest('[hidden], [aria-hidden="true"]')) continue;
      try {
        if (exclude && heading.closest(exclude)) continue;
      } catch {
        // An invalid exclude selector leaves nothing out.
      }
      const label = (heading.getAttribute(LABEL_ATTRIBUTE) ?? heading.textContent ?? '')
        .replace(/\s+/g, ' ')
        .trim();
      if (!label) continue;
      let id = heading.id;
      if (!id || used.has(id)) {
        id = this.uniqueId(slug(label), heading, used);
        heading.id = id;
      }
      used.add(id);
      flat.push({ id, label, level: levelOf(heading) });
      targets.push({ id, element: heading });
    }
    return { items: nest(flat), targets };
  }

  /** `base`, or `base-2`, `base-3` … : the first id that no other element of the page has. */
  private uniqueId(base: string, heading: HTMLElement, used: Set<string>): string {
    const taken = (id: string) => {
      if (used.has(id)) return true;
      const other = this.document.getElementById(id);
      return !!other && other !== heading;
    };
    let id = base;
    for (let n = 2; taken(id); n++) id = `${base}-${n}`;
    return id;
  }

  /** Starts the scroll-spy on the targets; returns the function that stops it. */
  private watch(targets: readonly Target[], offset: number): () => void {
    const view = this.document.defaultView;
    if (!view) return () => undefined;
    const container = this.resolve(this.scrollContainer());
    this.scroller = container;
    const Observer = view.IntersectionObserver;
    const io =
      typeof Observer === 'function' && targets.length
        ? new Observer(() => this.spy(), {
            root: container,
            rootMargin: `${-offset}px 0px 0px 0px`,
            threshold: [0, 1],
          })
        : null;
    for (const target of targets) io?.observe(target.element);
    this.io = io;
    const source: EventTarget = container ?? view;
    const onScroll = () => this.onScroll();
    const onScrollEnd = () => this.onScrollEnd();
    source.addEventListener('scroll', onScroll, { passive: true });
    source.addEventListener('scrollend', onScrollEnd);
    this.wasAtBottom = this.atBottom();
    this.spy();
    return () => {
      io?.disconnect();
      this.io = null;
      source.removeEventListener('scroll', onScroll);
      source.removeEventListener('scrollend', onScrollEnd);
      if (this.frame) view.cancelAnimationFrame?.(this.frame);
      this.frame = 0;
    };
  }

  /** Keeps a clicked section active until its scroll has ended and the user scrolls again. */
  private pin(id: string, moves: boolean, smooth: boolean): void {
    clearTimeout(this.pinTimer);
    this.pinned = id;
    this.pinSettled = !moves;
    if (!moves) return;
    const view = this.document.defaultView;
    // `scrollend` settles the pin; the timer is the fallback where the event does not exist.
    const wait = view && 'onscrollend' in view ? 3000 : smooth ? 1000 : 100;
    this.pinTimer = setTimeout(() => (this.pinSettled = true), wait);
  }

  private onScroll(): void {
    if (this.pinned !== null) {
      if (!this.pinSettled) return;
      this.pinned = null;
      this.spy();
    }
    const view = this.document.defaultView;
    if (!view) return;
    if (!('onscrollend' in view)) {
      clearTimeout(this.idleTimer);
      this.idleTimer = setTimeout(() => this.onScrollEnd(), 150);
    }
    if (this.frame || typeof view.requestAnimationFrame !== 'function') return;
    this.frame = view.requestAnimationFrame(() => {
      this.frame = 0;
      // The observer reports the headings that pass the line. The end of the page is not a
      // heading: the scroll reports it. Without an observer, the scroll does all the work.
      const bottom = this.atBottom();
      if (!this.io || bottom !== this.wasAtBottom) {
        this.wasAtBottom = bottom;
        this.spy();
      }
    });
  }

  private onScrollEnd(): void {
    if (this.pinned !== null) {
      clearTimeout(this.pinTimer);
      this.pinSettled = true;
      return;
    }
    // A jump (End key, a link) can move a heading past the line without an observer report.
    this.spy();
  }

  private atBottom(): boolean {
    const element =
      this.scroller ?? this.document.scrollingElement ?? this.document.documentElement;
    if (!element) return false;
    const range = element.scrollHeight - element.clientHeight;
    return range > 0 && element.scrollTop >= range - BOTTOM_SLACK;
  }

  /** Sets `activeId` to the section in view. */
  private spy(): void {
    if (this.pinned !== null) return;
    const targets = untracked(this.targets).filter(
      (target) => target.element.isConnected && target.element.getClientRects().length > 0,
    );
    let active: string | null = null;
    if (targets.length) {
      if (this.atBottom()) {
        active = targets[targets.length - 1].id;
      } else {
        const rootTop = this.scroller ? this.scroller.getBoundingClientRect().top : 0;
        const line = rootTop + untracked(this.scrollOffset) + LINE_SLACK;
        let best = -Infinity;
        for (const target of targets) {
          const top = target.element.getBoundingClientRect().top;
          if (top <= line && top >= best) {
            best = top;
            active = target.id;
          }
        }
        // Above the first heading: the first section is the one being read.
        active ??= targets[0].id;
      }
    }
    if (active !== untracked(this.activeId)) this.activeId.set(active);
  }

  /** Moves the indicator to the active link (direct style writes, no change detection). */
  private measure(): void {
    const body = this.body()?.nativeElement;
    const thumb = this.thumb()?.nativeElement;
    if (!body || !thumb) return;
    const link = body.querySelector<HTMLElement>('a[aria-current="location"]');
    if (!link) {
      thumb.classList.remove(THUMB_ON);
      return;
    }
    const box = link.getBoundingClientRect();
    const offset = box.top - body.getBoundingClientRect().top;
    // The first time it shows, the indicator appears at the link instead of sliding from the top.
    const instant = !thumb.classList.contains(THUMB_ON);
    if (instant) thumb.classList.add(THUMB_INSTANT);
    thumb.style.setProperty('--star-page-outline-thumb-offset', `${offset}px`);
    thumb.style.setProperty('--star-page-outline-thumb-size', `${box.height}px`);
    thumb.classList.add(THUMB_ON);
    if (instant) {
      void thumb.offsetWidth;
      thumb.classList.remove(THUMB_INSTANT);
    }
  }
}
