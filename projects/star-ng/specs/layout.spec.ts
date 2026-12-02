import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { StarChip, StarDivider, StarTimeline, StarToolbar } from '@star-ng/ui/layout';

function key(target: Element, key: string): void {
  target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
}

@Component({
  imports: [StarToolbar, StarDivider, StarTimeline, StarChip],
  template: `
    <star-toolbar ariaLabel="Actions">
      <ng-container starToolbarStart
        ><button id="t1">One</button><button id="t2">Two</button></ng-container
      >
    </star-toolbar>
    <star-divider>or</star-divider>
    <star-timeline [events]="[{ title: 'Received' }, { title: 'Shipped', severity: 'success' }]" />
    <star-chip label="Tag" removable (removed)="removed = true" />
  `,
})
class LayoutHost {
  removed = false;
}

describe('Toolbar, divider, timeline, chip', () => {
  it('toolbar moves focus with arrows; divider, timeline and chip render', async () => {
    const fixture = TestBed.createComponent(LayoutHost);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('star-toolbar')?.getAttribute('role')).toBe('toolbar');
    const one = document.getElementById('t1')!;
    one.focus();
    key(one, 'ArrowRight');
    expect(document.activeElement?.id).toBe('t2');
    expect(el.querySelector('star-divider')?.getAttribute('role')).toBe('separator');
    expect(el.querySelectorAll('.star-timeline__event').length).toBe(2);
    el.querySelector<HTMLButtonElement>('star-chip button')!.click();
    expect(fixture.componentInstance.removed).toBe(true);
  });
});

@Component({
  imports: [StarTimeline],
  template: `<star-timeline [events]="events" [layout]="layout" ariaLabel="History" />`,
})
class TimelineHost {
  readonly events = [{ title: 'Received' }, { title: 'Packed' }, { title: 'Shipped' }];
  layout: 'vertical' | 'horizontal' = 'horizontal';
}

describe('StarTimeline scroll area', () => {
  /** jsdom has no layout: the list reports the given sizes. */
  function sizes(scrollWidth: number, clientWidth: number): () => void {
    const proto = HTMLOListElement.prototype;
    Object.defineProperty(proto, 'scrollWidth', { configurable: true, get: () => scrollWidth });
    Object.defineProperty(proto, 'clientWidth', { configurable: true, get: () => clientWidth });
    return () => {
      delete (proto as Partial<Record<'scrollWidth' | 'clientWidth', number>>).scrollWidth;
      delete (proto as Partial<Record<'scrollWidth' | 'clientWidth', number>>).clientWidth;
    };
  }

  it('a horizontal list that scrolls takes the focus, so the keys can scroll it', async () => {
    const restore = sizes(480, 300);
    try {
      const fixture = TestBed.createComponent(TimelineHost);
      await fixture.whenStable();
      const list = (fixture.nativeElement as HTMLElement).querySelector('ol')!;
      expect(list.getAttribute('tabindex')).toBe('0');
      expect(list.getAttribute('aria-label')).toBe('History');
    } finally {
      restore();
    }
  });

  it('a list that does not scroll, or a vertical one, stays out of the tab order', async () => {
    const restore = sizes(300, 300);
    try {
      const fixture = TestBed.createComponent(TimelineHost);
      await fixture.whenStable();
      const list = (fixture.nativeElement as HTMLElement).querySelector('ol')!;
      expect(list.hasAttribute('tabindex')).toBe(false);
    } finally {
      restore();
    }
    const wide = sizes(480, 300);
    try {
      const fixture = TestBed.createComponent(TimelineHost);
      fixture.componentInstance.layout = 'vertical';
      await fixture.whenStable();
      const list = (fixture.nativeElement as HTMLElement).querySelector('ol')!;
      expect(list.hasAttribute('tabindex')).toBe(false);
    } finally {
      wide();
    }
  });
});
