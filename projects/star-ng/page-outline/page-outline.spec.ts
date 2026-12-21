import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideStarUiText, StarPassThrough } from '@star-ng/ui/core';
import { StarPageOutline, StarPageOutlineItem } from '@star-ng/ui/page-outline';

/** A stand-in for `IntersectionObserver` that the test fires by hand. */
class FakeObserver {
  static instances: FakeObserver[] = [];
  readonly observed: Element[] = [];
  disconnected = false;
  constructor(
    readonly callback: IntersectionObserverCallback,
    readonly options: IntersectionObserverInit,
  ) {
    FakeObserver.instances.push(this);
  }
  observe(element: Element): void {
    this.observed.push(element);
  }
  unobserve(): void {
    // Not used.
  }
  disconnect(): void {
    this.disconnected = true;
  }
  takeRecords(): IntersectionObserverEntry[] {
    return [];
  }
  fire(): void {
    this.callback([], this as unknown as IntersectionObserver);
  }
  static last(): FakeObserver {
    return FakeObserver.instances[FakeObserver.instances.length - 1];
  }
}

/** Places an element at a viewport top (jsdom has no layout). */
function place(element: Element, top: number, height = 20): void {
  const rect = { top, bottom: top + height, height, left: 0, right: 100, width: 100, x: 0, y: top };
  element.getBoundingClientRect = () => rect as DOMRect;
  element.getClientRects = () => [rect] as unknown as DOMRectList;
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

@Component({
  imports: [StarPageOutline],
  template: `
    <div [attr.dir]="dir()">
      <article #article id="article">
        <h1>Title</h1>
        <h2>Getting started</h2>
        <p>Text</p>
        <h3>Install</h3>
        <h3 data-star-outline-label="Use it">Use the control in a template</h3>
        <h2 id="custom-id">Configuration</h2>
        <h2>Getting started</h2>
        <h2>FAQ</h2>
        <div class="demo"><h2>Demo heading</h2></div>
        <h2 hidden>Hidden</h2>
        @if (extra()) {
          <h2>Added later</h2>
        }
      </article>
      <span id="faq">Another element with the id faq</span>
      <star-page-outline
        [container]="article"
        exclude=".demo"
        [heading]="heading()"
        [ariaLabel]="label()"
        [scrollOffset]="offset()"
        [pt]="pt()"
        [unstyled]="unstyled()"
        [(activeId)]="active"
        (navigate)="navigated.push($event.id)"
        (collected)="collected.push($event)"
      />
    </div>
  `,
})
class AutoHost {
  readonly dir = signal<'ltr' | 'rtl'>('ltr');
  readonly extra = signal(false);
  readonly heading = signal('');
  readonly label = signal<string | null>(null);
  readonly offset = signal(64);
  readonly pt = signal<StarPassThrough | null>(null);
  readonly unstyled = signal<boolean | undefined>(undefined);
  readonly active = signal<string | null>(null);
  readonly navigated: string[] = [];
  readonly collected: (readonly StarPageOutlineItem[])[] = [];
}

@Component({
  imports: [StarPageOutline],
  template: `
    <div #scroller class="scroller">
      <section id="one"><h2>One</h2></section>
      <section id="two"><h2>Two</h2></section>
      <section id="three"><h2>Three</h2></section>
    </div>
    <star-page-outline
      [items]="items()"
      [scrollContainer]="scroller"
      [updateHash]="false"
      [(activeId)]="active"
    />
  `,
})
class ItemsHost {
  readonly items = signal<readonly StarPageOutlineItem[] | null>([
    { id: 'one', label: 'One', children: [{ id: 'two', label: 'Two' }] },
    { id: 'three', label: 'Three', level: 2 },
  ]);
  readonly active = signal<string | null>(null);
}

async function setupAuto() {
  const fixture = TestBed.createComponent(AutoHost);
  await fixture.whenStable();
  await fixture.whenStable();
  const root = fixture.nativeElement as HTMLElement;
  const outline = root.querySelector<HTMLElement>('star-page-outline')!;
  const links = () => [...outline.querySelectorAll<HTMLAnchorElement>('a')];
  const link = (text: string) => links().find((element) => element.textContent?.trim() === text)!;
  const heading = (text: string) =>
    [...root.querySelectorAll<HTMLElement>('article h2, article h3')].find(
      (element) => element.textContent?.trim() === text,
    )!;
  return { fixture, host: fixture.componentInstance, root, outline, links, link, heading };
}

describe('StarPageOutline', () => {
  beforeEach(() => {
    FakeObserver.instances = [];
    (window as { IntersectionObserver?: unknown }).IntersectionObserver = FakeObserver;
  });
  afterEach(() => {
    delete (window as { IntersectionObserver?: unknown }).IntersectionObserver;
    document.documentElement.removeAttribute('data-star-motion');
    vi.restoreAllMocks();
  });

  describe('automatic mode', () => {
    it('lists the headings of the container as nested lists in a nav landmark', async () => {
      const { outline, links } = await setupAuto();
      const nav = outline.querySelector('nav')!;
      expect(nav.getAttribute('aria-label')).toBe('On this page');
      expect(links().map((element) => element.textContent?.trim())).toEqual([
        'Getting started',
        'Install',
        'Use it',
        'Configuration',
        'Getting started',
        'FAQ',
      ]);
      // The h3 sections are a nested list inside the item of their h2.
      const top = nav.querySelector(':scope > div > ul')!;
      expect(top.children.length).toBe(4);
      const nested = top.children[0].querySelector('ul')!;
      expect(nested.classList).toContain('star-page-outline__list--nested');
      expect([...nested.querySelectorAll('a')].map((a) => a.textContent?.trim())).toEqual([
        'Install',
        'Use it',
      ]);
    });

    it('gives headings without an id a unique id from their text', async () => {
      const { fixture, links, heading, root } = await setupAuto();
      const ids = links().map((element) => element.getAttribute('href')!.split('#')[1]);
      expect(ids).toEqual([
        'getting-started',
        'install',
        'use-it',
        'custom-id',
        'getting-started-2',
        // Another element of the page already has the id "faq".
        'faq-2',
      ]);
      expect(heading('Install').id).toBe('install');
      expect(root.querySelector('#custom-id')?.textContent).toBe('Configuration');
      // The ids stay the same when the outline is read again.
      fixture.debugElement.query(By.directive(StarPageOutline)).componentInstance.refresh();
      await fixture.whenStable();
      expect(links().map((element) => element.getAttribute('href')!.split('#')[1])).toEqual(ids);
    });

    it('emits the collected items and follows changes of the content', async () => {
      const { fixture, host, links } = await setupAuto();
      expect(host.collected.length).toBe(1);
      expect(host.collected[0].map((item) => item.id)).toEqual([
        'getting-started',
        'custom-id',
        'getting-started-2',
        'faq-2',
      ]);
      expect(host.collected[0][0].children?.map((item) => item.level)).toEqual([3, 3]);
      host.extra.set(true);
      await fixture.whenStable();
      await wait(150);
      await fixture.whenStable();
      expect(links().at(-1)?.textContent?.trim()).toBe('Added later');
      expect(host.collected.length).toBe(2);
      // A change that does not touch a heading does not read the outline again.
      fixture.nativeElement.querySelector('article p').textContent = 'Other text';
      await wait(150);
      expect(host.collected.length).toBe(2);
    });

    it('names the landmark by the visible heading, or by ariaLabel', async () => {
      const { fixture, host, outline } = await setupAuto();
      host.heading.set('Contents');
      await fixture.whenStable();
      const nav = outline.querySelector('nav')!;
      const title = outline.querySelector('.star-page-outline__heading')!;
      expect(title.textContent?.trim()).toBe('Contents');
      expect(nav.hasAttribute('aria-label')).toBe(false);
      expect(nav.getAttribute('aria-labelledby')).toBe(title.id);
      host.label.set('Sections');
      await fixture.whenStable();
      expect(nav.getAttribute('aria-label')).toBe('Sections');
      expect(nav.hasAttribute('aria-labelledby')).toBe(false);
    });

    it('takes the default name from the UI texts', async () => {
      TestBed.configureTestingModule({
        providers: [provideStarUiText({ onThisPage: 'Auf dieser Seite' })],
      });
      const { outline } = await setupAuto();
      expect(outline.querySelector('nav')?.getAttribute('aria-label')).toBe('Auf dieser Seite');
    });
  });

  describe('scroll-spy', () => {
    it('observes the headings with the offset as root margin', async () => {
      const { links } = await setupAuto();
      const observer = FakeObserver.last();
      expect(observer.options.rootMargin).toBe('-64px 0px 0px 0px');
      expect(observer.options.root).toBeNull();
      expect(observer.observed.length).toBe(links().length);
    });

    it('marks the last heading above the offset line as active', async () => {
      const { fixture, host, heading, link } = await setupAuto();
      place(heading('Getting started'), -400);
      place(heading('Install'), 40);
      place(heading('Use the control in a template'), 300);
      place(heading('Configuration'), 600);
      place(heading('FAQ'), 900);
      const second = [...fixture.nativeElement.querySelectorAll('article h2')].find(
        (element: Element) => element.id === 'getting-started-2',
      );
      place(second, 800);
      FakeObserver.last().fire();
      await fixture.whenStable();
      // Install is at 40, above the line at 64 (+ the slack).
      expect(host.active()).toBe('install');
      expect(link('Install').getAttribute('aria-current')).toBe('location');
      expect(link('Install').classList).toContain('star-page-outline__link--active');
      expect(link('Getting started').hasAttribute('aria-current')).toBe(false);
      place(heading('Install'), -100);
      place(heading('Use the control in a template'), 66);
      FakeObserver.last().fire();
      await fixture.whenStable();
      expect(host.active()).toBe('use-it');
    });

    it('marks the first section above the first heading, and re-observes on a new offset', async () => {
      const { fixture, host, heading } = await setupAuto();
      for (const element of fixture.nativeElement.querySelectorAll('article h2, article h3')) {
        place(element, 500);
      }
      place(heading('Getting started'), 200);
      FakeObserver.last().fire();
      await fixture.whenStable();
      expect(host.active()).toBe('getting-started');
      const before = FakeObserver.last();
      host.offset.set(100);
      await fixture.whenStable();
      expect(before.disconnected).toBe(true);
      expect(FakeObserver.last().options.rootMargin).toBe('-100px 0px 0px 0px');
    });

    it('moves the indicator to the active link', async () => {
      const { fixture, host, outline, link } = await setupAuto();
      const body = outline.querySelector<HTMLElement>('.star-page-outline__body')!;
      const thumb = outline.querySelector<HTMLElement>('.star-page-outline__thumb')!;
      place(body, 100, 300);
      place(link('Configuration'), 180, 28);
      expect(thumb.classList).not.toContain('star-page-outline__thumb--on');
      host.active.set('custom-id');
      await fixture.whenStable();
      expect(thumb.classList).toContain('star-page-outline__thumb--on');
      expect(thumb.style.getPropertyValue('--star-page-outline-thumb-offset')).toBe('80px');
      expect(thumb.style.getPropertyValue('--star-page-outline-thumb-size')).toBe('28px');
      host.active.set(null);
      await fixture.whenStable();
      expect(thumb.classList).not.toContain('star-page-outline__thumb--on');
    });
  });

  describe('click', () => {
    it('scrolls to the heading below the offset, marks it, updates the hash and moves the focus', async () => {
      const { fixture, host, heading, link } = await setupAuto();
      const scroll = vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
      const replace = vi.spyOn(history, 'replaceState');
      const target = heading('Configuration');
      place(target, 500);
      const event = new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 });
      link('Configuration').dispatchEvent(event);
      await fixture.whenStable();
      expect(event.defaultPrevented).toBe(true);
      expect(scroll).toHaveBeenCalledWith({ top: 436, behavior: 'smooth' });
      expect(host.active()).toBe('custom-id');
      expect(host.navigated).toEqual(['custom-id']);
      expect(link('Configuration').getAttribute('aria-current')).toBe('location');
      expect(replace).toHaveBeenCalledTimes(1);
      expect(String(replace.mock.calls[0][2])).toMatch(/#custom-id$/);
      expect(target.getAttribute('tabindex')).toBe('-1');
      expect(document.activeElement).toBe(target);
    });

    it('keeps the clicked section active while its scroll runs', async () => {
      const { fixture, host, heading, link } = await setupAuto();
      vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
      place(heading('FAQ'), 900);
      link('FAQ').click();
      await fixture.whenStable();
      expect(host.active()).toBe('faq-2');
      // The smooth scroll passes another heading: the clicked one stays active.
      place(heading('Configuration'), 10);
      FakeObserver.last().fire();
      window.dispatchEvent(new Event('scroll'));
      await fixture.whenStable();
      expect(host.active()).toBe('faq-2');
      // The scroll ends, then the user scrolls: the scroll-spy takes over again.
      window.dispatchEvent(new Event('scrollend'));
      window.dispatchEvent(new Event('scroll'));
      await fixture.whenStable();
      expect(host.active()).toBe('custom-id');
    });

    it('scrolls at once under reduced motion', async () => {
      document.documentElement.setAttribute('data-star-motion', 'reduced');
      const { heading, link } = await setupAuto();
      const scroll = vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
      place(heading('Install'), 264);
      link('Install').click();
      expect(scroll).toHaveBeenCalledWith({ top: 200, behavior: 'auto' });
    });

    it('lets a modified click follow the link', async () => {
      const { link } = await setupAuto();
      const scroll = vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
      const event = new MouseEvent('click', { bubbles: true, cancelable: true, ctrlKey: true });
      link('Install').dispatchEvent(event);
      expect(event.defaultPrevented).toBe(false);
      expect(scroll).not.toHaveBeenCalled();
    });
  });

  describe('explicit items', () => {
    async function setupItems() {
      const fixture = TestBed.createComponent(ItemsHost);
      await fixture.whenStable();
      await fixture.whenStable();
      const root = fixture.nativeElement as HTMLElement;
      const scroller = root.querySelector<HTMLElement>('.scroller')!;
      const link = (text: string) =>
        [...root.querySelectorAll<HTMLAnchorElement>('star-page-outline a')].find(
          (element) => element.textContent?.trim() === text,
        )!;
      return { fixture, host: fixture.componentInstance, root, scroller, link };
    }

    it('renders the items with their children and links to the ids', async () => {
      const { root, link } = await setupItems();
      expect(link('One').getAttribute('href')).toMatch(/#one$/);
      expect(link('Two').closest('ul')?.classList).toContain('star-page-outline__list--nested');
      expect(link('Three').closest('ul')?.classList).not.toContain(
        'star-page-outline__list--nested',
      );
      expect(root.querySelector('star-page-outline')?.classList).not.toContain(
        'star-page-outline--empty',
      );
    });

    it('watches the elements with the ids in the scroll container', async () => {
      const { fixture, host, root, scroller } = await setupItems();
      const observer = FakeObserver.last();
      expect(observer.options.root).toBe(scroller);
      expect(observer.options.rootMargin).toBe('0px 0px 0px 0px');
      expect(observer.observed.map((element) => element.id)).toEqual(['one', 'two', 'three']);
      place(scroller, 100, 300);
      place(root.querySelector('#one')!, -50);
      place(root.querySelector('#two')!, 102);
      place(root.querySelector('#three')!, 400);
      observer.fire();
      await fixture.whenStable();
      expect(host.active()).toBe('two');
    });

    it('marks the last section at the bottom of the scroll container', async () => {
      const { fixture, host, root, scroller } = await setupItems();
      place(scroller, 0, 300);
      place(root.querySelector('#one')!, -500);
      place(root.querySelector('#two')!, 100);
      place(root.querySelector('#three')!, 250);
      Object.defineProperty(scroller, 'scrollHeight', { configurable: true, value: 1000 });
      Object.defineProperty(scroller, 'clientHeight', { configurable: true, value: 300 });
      scroller.scrollTop = 700;
      scroller.dispatchEvent(new Event('scrollend'));
      await fixture.whenStable();
      expect(host.active()).toBe('three');
    });

    it('scrolls the scroll container on a click and leaves the hash alone', async () => {
      const { fixture, root, scroller, link } = await setupItems();
      const replace = vi.spyOn(history, 'replaceState');
      const scroll = vi.fn();
      scroller.scrollTo = scroll;
      place(scroller, 100, 300);
      scroller.scrollTop = 50;
      place(root.querySelector('#three')!, 400);
      link('Three').click();
      await fixture.whenStable();
      expect(scroll).toHaveBeenCalledWith({ top: 350, behavior: 'smooth' });
      expect(replace).not.toHaveBeenCalled();
    });

    it('renders nothing without items', async () => {
      const { fixture, host, root } = await setupItems();
      host.items.set([]);
      await fixture.whenStable();
      const outline = root.querySelector('star-page-outline')!;
      expect(outline.querySelector('nav')).toBeNull();
      expect(outline.classList).toContain('star-page-outline--empty');
    });
  });

  describe('without IntersectionObserver', () => {
    it('follows the scroll', async () => {
      delete (window as { IntersectionObserver?: unknown }).IntersectionObserver;
      const { fixture, host, heading } = await setupAuto();
      for (const element of fixture.nativeElement.querySelectorAll('article h2, article h3')) {
        place(element, 2000);
      }
      place(heading('Install'), 0);
      window.dispatchEvent(new Event('scroll'));
      await wait(40);
      await fixture.whenStable();
      // jsdom 31 starts a 1000/60 ms timer per animation frame: the frame can come after 40 ms.
      await vi.waitFor(() => expect(host.active()).toBe('install'));
    });
  });

  describe('direction and styling hooks', () => {
    it('places the indicator with block-axis values only, so it mirrors in right-to-left', async () => {
      const { fixture, host, outline, link } = await setupAuto();
      host.dir.set('rtl');
      const body = outline.querySelector<HTMLElement>('.star-page-outline__body')!;
      place(body, 0, 300);
      place(link('FAQ'), 120, 24);
      host.active.set('faq-2');
      await fixture.whenStable();
      const thumb = outline.querySelector<HTMLElement>('.star-page-outline__thumb')!;
      expect(outline.closest('[dir]')?.getAttribute('dir')).toBe('rtl');
      expect(thumb.style.getPropertyValue('--star-page-outline-thumb-offset')).toBe('120px');
      expect(thumb.style.left).toBe('');
      expect(thumb.style.right).toBe('');
    });

    it('names its parts and applies pt and the unstyled mode', async () => {
      const { fixture, host, outline, link } = await setupAuto();
      expect(outline.getAttribute('data-star-part')).toBe('root');
      for (const part of ['navigation', 'body', 'track', 'thumb', 'list', 'item', 'linkLabel']) {
        expect(outline.querySelector(`[data-star-part="${part}"]`), part).not.toBeNull();
      }
      host.pt.set({ linkLabel: { class: 'outline-link' }, track: { class: 'outline-track' } });
      host.unstyled.set(true);
      await fixture.whenStable();
      expect(link('FAQ').classList).toContain('outline-link');
      expect(link('FAQ').classList).toContain('star-page-outline__link');
      expect(outline.querySelector('.star-page-outline__track')?.classList).toContain(
        'outline-track',
      );
      expect(outline.hasAttribute('data-star-unstyled')).toBe(true);
      expect(link('FAQ').hasAttribute('data-star-unstyled')).toBe(true);
    });
  });
});
