import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { StarIconTemplate } from '@star-ng/ui/core';
import { StarButton, StarButtonAppearance } from './button';
import { StarButtonGroup } from './button-group';

@Component({
  imports: [StarButton, StarButtonGroup, StarIconTemplate],
  template: `
    <star-button
      [href]="href()"
      [target]="target()"
      [rel]="rel()"
      [disabled]="disabled()"
      [loading]="loading()"
      [appearance]="appearance()"
      [iconOnly]="iconOnly()"
      [badge]="badge()"
      [tabindex]="tabindex()"
      variant="secondary"
      size="lg"
      leadingIcon="ph-bold ph-book-open"
      trailingIcon="ph-bold ph-arrow-up-right"
      ariaLabel="Release notes"
      (pressed)="presses.push($event)"
      >Release notes
      @if (slot()) {
        <ng-template starIcon="icon"><b class="own-icon">i</b></ng-template>
      }
    </star-button>
    <star-button-group ariaLabel="Links">
      <star-button href="/one" variant="secondary">One</star-button>
      <star-button variant="secondary">Two</star-button>
    </star-button-group>
  `,
})
class Host {
  readonly href = signal<string | null>('/notes');
  readonly target = signal<string | null>(null);
  readonly rel = signal<string | null>(null);
  readonly disabled = signal(false);
  readonly loading = signal(false);
  readonly appearance = signal<StarButtonAppearance>('filled');
  readonly iconOnly = signal(false);
  readonly badge = signal<number | null>(null);
  readonly tabindex = signal<number | null>(null);
  readonly slot = signal(false);
  readonly presses: MouseEvent[] = [];
}

async function setup(change?: (host: Host) => void) {
  const fixture = TestBed.createComponent(Host);
  change?.(fixture.componentInstance);
  await fixture.whenStable();
  const el = fixture.nativeElement as HTMLElement;
  const first = el.querySelector('star-button')!;
  return {
    el,
    host: fixture.componentInstance,
    link: () => first.querySelector('a'),
    button: () => first.querySelector('button'),
    stable: () => fixture.whenStable(),
  };
}

describe('StarButton as a link (href)', () => {
  it('renders an <a href> with the classes, icons and part of the button', async () => {
    const t = await setup();
    const link = t.link()!;
    expect(t.button()).toBeNull();
    expect(link.getAttribute('href')).toBe('/notes');
    expect(link.getAttribute('data-star-part')).toBe('nativeButton');
    expect([...link.classList].sort()).toEqual(['star-btn', 'star-btn--lg', 'star-btn--secondary']);
    expect(link.hasAttribute('type')).toBe(false);
    expect(link.hasAttribute('role')).toBe(false);
    expect(link.hasAttribute('aria-disabled')).toBe(false);
    expect(link.getAttribute('aria-label')).toBe('Release notes');
    expect(link.querySelector('[data-star-part=leadingIcon]')!.className).toBe(
      'ph-bold ph-book-open',
    );
    expect(link.querySelector('[data-star-part=trailingIcon]')).not.toBeNull();
    expect(link.querySelector('[data-star-part=text]')!.textContent!.trim()).toBe('Release notes');
  });

  it('keeps the appearance, icon-only, badge and icon slot', async () => {
    const t = await setup((h) => {
      h.appearance.set('outlined');
      h.badge.set(2);
      h.slot.set(true);
    });
    const link = t.link()!;
    expect(link.className).toContain('star-btn--outlined');
    expect(link.querySelector('.star-btn__badge')!.textContent).toBe('2');
    expect(link.querySelector('.own-icon')).not.toBeNull();
    t.host.iconOnly.set(true);
    await t.stable();
    expect(t.link()!.className).toContain('star-btn--icon');
    expect(t.link()!.querySelector('[data-star-part=text]')).toBeNull();
  });

  it('defaults rel to noopener noreferrer for a new tab and keeps a given rel', async () => {
    const t = await setup();
    expect(t.link()!.hasAttribute('target')).toBe(false);
    expect(t.link()!.hasAttribute('rel')).toBe(false);
    t.host.target.set('_blank');
    await t.stable();
    expect(t.link()!.getAttribute('target')).toBe('_blank');
    expect(t.link()!.getAttribute('rel')).toBe('noopener noreferrer');
    t.host.rel.set('noopener');
    await t.stable();
    expect(t.link()!.getAttribute('rel')).toBe('noopener');
    t.host.rel.set(null);
    t.host.target.set('_self');
    await t.stable();
    expect(t.link()!.hasAttribute('rel')).toBe(false);
  });

  it('a disabled or loading link has no href, is aria-disabled and does not navigate', async () => {
    const t = await setup((h) => h.tabindex.set(0));
    expect(t.link()!.getAttribute('tabindex')).toBe('0');
    t.host.disabled.set(true);
    await t.stable();
    const link = t.link()!;
    expect(link.hasAttribute('href')).toBe(false);
    expect(link.getAttribute('aria-disabled')).toBe('true');
    expect(link.getAttribute('role')).toBe('link');
    // Not in the tab order, as a disabled button.
    expect(link.hasAttribute('tabindex')).toBe(false);
    const click = new MouseEvent('click', { bubbles: true, cancelable: true });
    link.dispatchEvent(click);
    expect(click.defaultPrevented).toBe(true);
    expect(t.host.presses.length).toBe(0);

    t.host.disabled.set(false);
    t.host.loading.set(true);
    await t.stable();
    expect(t.link()!.hasAttribute('href')).toBe(false);
    expect(t.link()!.getAttribute('aria-busy')).toBe('true');
    expect(t.link()!.getAttribute('aria-disabled')).toBe('true');

    t.host.loading.set(false);
    await t.stable();
    expect(t.link()!.getAttribute('href')).toBe('/notes');
    expect(t.link()!.hasAttribute('aria-disabled')).toBe(false);
    expect(t.link()!.hasAttribute('role')).toBe(false);
  });

  it('emits pressed on a click of an enabled link', async () => {
    const t = await setup((h) => h.href.set('#notes'));
    const click = new MouseEvent('click', { bubbles: true, cancelable: true });
    t.link()!.dispatchEvent(click);
    expect(t.host.presses).toEqual([click]);
    expect(click.defaultPrevented).toBe(false);
  });

  it('turns back into a <button> without href', async () => {
    const t = await setup();
    t.host.href.set(null);
    await t.stable();
    expect(t.link()).toBeNull();
    expect([...t.button()!.classList].sort()).toEqual([
      'star-btn',
      'star-btn--lg',
      'star-btn--secondary',
    ]);
    expect(t.button()!.querySelector('[data-star-part=text]')!.textContent!.trim()).toBe(
      'Release notes',
    );
  });

  it('a link button sits in a button group next to a button', async () => {
    const t = await setup();
    const group = t.el.querySelector('star-button-group')!;
    const items = [...group.querySelectorAll('.star-btn')];
    expect(items.map((item) => item.tagName)).toEqual(['A', 'BUTTON']);
    expect(items[0].getAttribute('href')).toBe('/one');
  });
});
