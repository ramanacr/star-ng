import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { StarAutoComplete } from '@star-ng/ui/autocomplete';
import { StarDrawer } from '@star-ng/ui/drawer';
import { StarMultiColumnCombobox } from '@star-ng/ui/multi-column-combobox';
import { StarPopover, StarPopoverSize } from '@star-ng/ui/popover';
import { StarCascadeSelect, StarMultiSelect, StarSelect } from '@star-ng/ui/select';
import { StarTreeSelect } from '@star-ng/ui/tree';

// The sizes of the overlays. jsdom has no layout, so these tests read the inline styles that the
// inputs set; the widths themselves are measured in the browser by `e2e/overlay-widths.spec.ts`,
// and the rules that read the tokens are checked by `tools/overlay-widths.test.mjs`.

afterEach(() => document.querySelectorAll('.cdk-overlay-container').forEach((n) => n.remove()));

@Component({
  imports: [StarPopover],
  template: `
    <button type="button" id="anchor" (click)="pop.toggle($event)">Info</button>
    <star-popover
      #pop
      ariaLabel="Info"
      [width]="width()"
      [maxWidth]="maxWidth()"
      [maxHeight]="maxHeight()"
      [panelClass]="panelClass()"
    >
      <p>Text</p>
    </star-popover>
  `,
})
class PopoverHost {
  readonly width = signal<StarPopoverSize>(null);
  readonly maxWidth = signal<StarPopoverSize>(null);
  readonly maxHeight = signal<StarPopoverSize>(null);
  readonly panelClass = signal<string | readonly string[] | null>(null);
}

describe('popover size', () => {
  async function open() {
    const fixture = TestBed.createComponent(PopoverHost);
    await fixture.whenStable();
    document.getElementById('anchor')!.click();
    await fixture.whenStable();
    const surface = () => document.querySelector<HTMLElement>('.star-popover')!;
    return { fixture, host: fixture.componentInstance, surface };
  }

  it('sets no size by default, so the tokens and their fallbacks apply', async () => {
    const { surface } = await open();
    for (const token of [
      '--star-popover-width',
      '--star-popover-max-height',
      '--star-popover-overflow',
      '--star-popover-max-height',
    ]) {
      expect(surface().style.getPropertyValue(token)).toBe('');
    }
  });

  it('sets the width, max width and max height tokens on the surface', async () => {
    const { fixture, host, surface } = await open();
    host.width.set('420px');
    host.maxWidth.set('min(40rem, calc(100vw - 2rem))');
    host.maxHeight.set('70vh');
    await fixture.whenStable();
    expect(surface().style.getPropertyValue('--star-popover-width')).toBe('420px');
    expect(surface().style.getPropertyValue('--star-popover-max-width')).toBe(
      'min(40rem, calc(100vw - 2rem))',
    );
    expect(surface().style.getPropertyValue('--star-popover-max-height')).toBe('70vh');
    expect(surface().style.getPropertyValue('--star-popover-overflow')).toBe('auto');
    // A number is pixels.
    host.width.set(380);
    host.maxHeight.set(300);
    await fixture.whenStable();
    expect(surface().style.getPropertyValue('--star-popover-width')).toBe('380px');
    expect(surface().style.getPropertyValue('--star-popover-max-height')).toBe('300px');
    // Back to null: the token is removed again.
    host.width.set(null);
    await fixture.whenStable();
    expect(surface().style.getPropertyValue('--star-popover-width')).toBe('');
  });

  it('adds panelClass to the surface and keeps its own class', async () => {
    const { fixture, host, surface } = await open();
    host.panelClass.set('compact-fields');
    await fixture.whenStable();
    expect(surface().classList).toContain('star-popover');
    expect(surface().classList).toContain('compact-fields');
    host.panelClass.set(['a-panel', 'b-panel']);
    await fixture.whenStable();
    expect([...surface().classList]).toEqual(
      expect.arrayContaining(['star-popover', 'a-panel', 'b-panel']),
    );
    expect(surface().classList).not.toContain('compact-fields');
  });
});

@Component({
  imports: [
    StarSelect,
    StarMultiSelect,
    StarAutoComplete,
    StarMultiColumnCombobox,
    StarTreeSelect,
    StarCascadeSelect,
  ],
  template: `
    <star-select id="one" ariaLabel="One" [options]="options" [panelMinWidth]="min()" />
    <star-multi-select id="many" ariaLabel="Many" [options]="options" [panelMinWidth]="min()" />
    <star-autocomplete
      id="auto"
      ariaLabel="Auto"
      [options]="options"
      dropdown
      [panelMinWidth]="min()"
    />
    <star-multi-column-combobox
      id="columns"
      ariaLabel="Columns"
      [options]="rows"
      [columns]="[{ field: 'name', header: 'Name' }]"
    />
    <star-tree-select id="tree" ariaLabel="Tree" [nodes]="nodes" [panelMinWidth]="min()" />
    <star-cascade-select
      id="cascade"
      ariaLabel="Cascade"
      [options]="places"
      optionLabel="name"
      optionChildren="children"
      [panelMinWidth]="min()"
    />
  `,
})
class FamilyHost {
  readonly options = ['English', 'Portuguese (Brazil)'];
  readonly rows = [{ name: 'English' }, { name: 'Portuguese (Brazil)' }];
  readonly nodes = [{ key: 'a', label: 'Engineering' }];
  readonly places = [{ name: 'Germany', children: [{ name: 'Munich' }] }, { name: 'Remote' }];
  readonly min = signal<string | number | null>(null);
}

describe('panel minimum width of the select family', () => {
  async function setup() {
    const fixture = TestBed.createComponent(FamilyHost);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    return { fixture, host: fixture.componentInstance, el };
  }

  /** Opens the control and returns the overlay pane of its panel. */
  async function pane(
    fixture: { whenStable(): Promise<unknown> },
    el: HTMLElement,
    id: string,
    trigger: string,
  ): Promise<HTMLElement> {
    el.querySelector<HTMLElement>(`#${id} ${trigger}`)!.click();
    await fixture.whenStable();
    const panel = [...document.querySelectorAll<HTMLElement>('.star-panel')].at(-1)!;
    return panel.closest<HTMLElement>('.cdk-overlay-pane')!;
  }

  it('keeps the width of the control by default', async () => {
    const { fixture, el } = await setup();
    expect((await pane(fixture, el, 'one', '[role=combobox]')).style.minWidth).toBe('');
  });

  it('select, multi-select and autocomplete set the minimum width of the overlay', async () => {
    const { fixture, host, el } = await setup();
    host.min.set('16rem');
    await fixture.whenStable();
    expect((await pane(fixture, el, 'one', '[role=combobox]')).style.minWidth).toBe('16rem');
    expect((await pane(fixture, el, 'many', '[role=combobox]')).style.minWidth).toBe('16rem');
    expect((await pane(fixture, el, 'auto', '.star-select__icon-btn')).style.minWidth).toBe(
      '16rem',
    );
    // A number is pixels.
    host.min.set(240);
    await fixture.whenStable();
    expect((await pane(fixture, el, 'one', '[role=combobox]')).style.minWidth).toBe('240px');
  });

  it('the multi-column combobox keeps its default of 20rem', async () => {
    const { fixture, el } = await setup();
    expect((await pane(fixture, el, 'columns', '[role=combobox]')).style.minWidth).toBe('20rem');
  });

  it('tree select: at least the width of the control and at least panelMinWidth', async () => {
    const { fixture, host, el } = await setup();
    // jsdom has no layout: the control is 0px wide.
    expect((await pane(fixture, el, 'tree', '.star-tree-select__trigger')).style.minWidth).toBe(
      '0px',
    );
    el.querySelector<HTMLElement>('#tree .star-tree-select__trigger')!.click();
    await fixture.whenStable();
    host.min.set('16rem');
    await fixture.whenStable();
    expect((await pane(fixture, el, 'tree', '.star-tree-select__trigger')).style.minWidth).toBe(
      'max(0px, 16rem)',
    );
  });

  it('cascade select: sets the menu token on the first level only', async () => {
    const { fixture, host, el } = await setup();
    host.min.set(260);
    await fixture.whenStable();
    el.querySelector<HTMLElement>('#cascade button')!.click();
    await fixture.whenStable();
    const frame = document.querySelector<HTMLElement>('.star-menu-frame')!;
    expect(frame.style.getPropertyValue('--star-menu-min-width')).toBe('260px');
  });
});

@Component({
  imports: [StarDrawer],
  template: `<star-drawer header="Filters" [drawerSize]="size()" [(visible)]="open" />`,
})
class DrawerHost {
  readonly size = signal<string | null>(null);
  readonly open = signal(false);
}

describe('drawer size', () => {
  it('leaves the token to the theme by default and sets it from drawerSize', async () => {
    const fixture = TestBed.createComponent(DrawerHost);
    await fixture.whenStable();
    const drawer = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>('dialog')!;
    expect(drawer.style.getPropertyValue('--star-drawer-size')).toBe('');
    fixture.componentInstance.size.set('22rem');
    await fixture.whenStable();
    expect(drawer.style.getPropertyValue('--star-drawer-size')).toBe('22rem');
  });
});
