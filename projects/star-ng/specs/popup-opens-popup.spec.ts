import { Dialog, DialogRef } from '@angular/cdk/dialog';
import { CdkMenuTrigger } from '@angular/cdk/menu';
import { Component, ElementRef, inject, signal, viewChild } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { StarActionStrip } from '@star-ng/ui/action-strip';
import { StarEditor } from '@star-ng/ui/editor';
import {
  StarContextMenu,
  StarMenu,
  StarMenubar,
  StarMenuItem,
  StarMenuTrigger,
} from '@star-ng/ui/menu';
import {
  StarRibbon,
  StarRibbonCommand,
  StarRibbonGroup,
  StarRibbonItem,
  StarRibbonTab,
} from '@star-ng/ui/ribbon';
import { StarSpeedDial } from '@star-ng/ui/utility';

/**
 * A command that opens a popup from a popup: a menu item, an action of the "More actions" menu or
 * an item of a collapsed ribbon group whose command opens a second menu at once, in the same
 * click. Every control uses one order: it closes its popup, returns the focus, and only then runs
 * the command, so the second popup stays open and keeps the focus.
 */

afterEach(() => document.querySelectorAll('.cdk-overlay-container').forEach((n) => n.remove()));

const SECOND = 'Second menu item';

/** Waits for the renders, the CDK focus tracking (a `debounceTime(0)`) and the menu motion. */
async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
  for (let i = 0; i < 3; i++) {
    await fixture.whenStable();
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
}

const menuItems = (label: string) =>
  [...document.querySelectorAll<HTMLElement>('[role=menuitem]')].filter(
    (item) => item.textContent?.trim() === label,
  );

/**
 * Runs `choose` (a click or a key on the item of the first popup, whose command opens the second
 * menu) and checks the result: the first popup is gone, the second menu is open (the only menu
 * on top), and the focus is inside the second menu or back on a trigger: the one of the first
 * popup (a menu that a command opens with `open()` does not take the focus) or of the second.
 */
async function commandOpensPopup(options: {
  fixture: ComponentFixture<{ readonly secondTrigger: () => ElementRef<HTMLElement> }>;
  /** True while the first popup is open. */
  firstOpen: () => boolean;
  /** The element that opened the first popup. */
  firstTrigger: HTMLElement;
  choose: () => void;
}): Promise<void> {
  const { fixture, firstOpen, firstTrigger, choose } = options;
  expect(firstOpen()).toBe(true);
  choose();
  await settle(fixture);
  expect(firstOpen(), 'the first popup is closed').toBe(false);
  const second = menuItems(SECOND);
  expect(second.length, 'the second menu is open').toBe(1);
  // The second menu is the last overlay: on top of every other one.
  const panes = [...document.querySelectorAll('.cdk-overlay-pane')].filter(
    (pane) => pane.childElementCount,
  );
  expect(panes[panes.length - 1].contains(second[0])).toBe(true);
  const focused = document.activeElement;
  const menu = second[0].closest('[role=menu]')!;
  const trigger = fixture.componentInstance.secondTrigger().nativeElement;
  expect(
    menu.contains(focused) || focused === trigger || focused === firstTrigger,
    `the focus is in the second menu or on a trigger, not on ${focused?.outerHTML.slice(0, 80)}`,
  ).toBe(true);
}

@Component({
  imports: [StarMenu, StarMenuTrigger, StarActionStrip, StarMenubar, StarContextMenu],
  template: `
    <button type="button" id="first" [starMenuTrigger]="firstMenu">First</button>
    <star-menu #firstMenu [items]="items" />

    <star-action-strip [actions]="items" [max]="0" persistent />

    <star-menubar ariaLabel="Main" [items]="bar" />

    <div id="area" tabindex="0" [starContextMenu]="contextMenu">Area</div>
    <star-menu #contextMenu [items]="items" />

    <button type="button" id="second" #second [starMenuTrigger]="secondMenu">Second</button>
    <star-menu #secondMenu [items]="secondItems" />
  `,
})
class MenusHost {
  readonly secondTrigger = viewChild.required('second', { read: ElementRef<HTMLElement> });
  private readonly secondMenu = viewChild.required('second', { read: CdkMenuTrigger });
  readonly ran: string[] = [];
  readonly items: StarMenuItem[] = [
    {
      label: 'Open second',
      command: () => {
        this.ran.push('open');
        this.secondMenu().open();
      },
    },
  ];
  readonly bar: StarMenuItem[] = [{ label: 'File', items: this.items }];
  readonly secondItems: StarMenuItem[] = [{ label: SECOND }];
}

async function menus() {
  const fixture = TestBed.createComponent(MenusHost);
  await settle(fixture);
  const root = fixture.nativeElement as HTMLElement;
  const firstOpen = () => menuItems('Open second').length > 0;
  return { fixture, root, firstOpen };
}

describe('a command that opens another popup', () => {
  it('star-menu: a click on the item', async () => {
    const { fixture, root, firstOpen } = await menus();
    const firstTrigger = root.querySelector<HTMLButtonElement>('#first')!;
    firstTrigger.click();
    await settle(fixture);
    await commandOpensPopup({
      fixture,
      firstOpen,
      firstTrigger,
      choose: () => menuItems('Open second')[0].click(),
    });
    expect(fixture.componentInstance.ran).toEqual(['open']);
  });

  it('star-menu: Enter on the item', async () => {
    const { fixture, root, firstOpen } = await menus();
    const firstTrigger = root.querySelector<HTMLButtonElement>('#first')!;
    firstTrigger.click();
    await settle(fixture);
    await commandOpensPopup({
      fixture,
      firstOpen,
      firstTrigger,
      choose: () => {
        const item = menuItems('Open second')[0];
        item.focus();
        item.dispatchEvent(
          // The CDK reads `keyCode`.
          new KeyboardEvent('keydown', {
            key: 'Enter',
            keyCode: 13,
            bubbles: true,
            cancelable: true,
          }),
        );
      },
    });
  });

  it('action strip: an action of the "More actions" menu', async () => {
    const { fixture, root, firstOpen } = await menus();
    const firstTrigger = root.querySelector<HTMLButtonElement>(
      '.star-action-strip [aria-label="More actions"]',
    )!;
    firstTrigger.click();
    await settle(fixture);
    await commandOpensPopup({
      fixture,
      firstOpen,
      firstTrigger,
      choose: () => menuItems('Open second')[0].click(),
    });
  });

  it('menubar: an item of a submenu', async () => {
    const { fixture, root, firstOpen } = await menus();
    const firstTrigger = root.querySelector<HTMLButtonElement>('.star-menubar__item')!;
    firstTrigger.click();
    await settle(fixture);
    await commandOpensPopup({
      fixture,
      firstOpen,
      firstTrigger,
      choose: () => menuItems('Open second')[0].click(),
    });
  });

  it('context menu: an item', async () => {
    const { fixture, root, firstOpen } = await menus();
    // A right click focuses a focusable target first.
    const firstTrigger = root.querySelector<HTMLElement>('#area')!;
    firstTrigger.focus();
    firstTrigger.dispatchEvent(
      new MouseEvent('contextmenu', {
        bubbles: true,
        cancelable: true,
        clientX: 10,
        clientY: 10,
      }),
    );
    await settle(fixture);
    await commandOpensPopup({
      fixture,
      firstOpen,
      firstTrigger,
      choose: () => menuItems('Open second')[0].click(),
    });
  });
});

@Component({
  template: `<p>Dialog</p>
    <button type="button">OK</button>`,
})
class DialogContent {}

@Component({
  imports: [StarRibbon, StarRibbonTab, StarRibbonGroup, StarMenu, StarMenuTrigger],
  template: `
    <star-ribbon (command)="run($event)">
      <star-ribbon-tab key="home" label="Home">
        <star-ribbon-group label="Clipboard" [items]="clipboard" />
        <star-ribbon-group label="Font" [items]="font" />
      </star-ribbon-tab>
    </star-ribbon>
    <button type="button" id="second" #second [starMenuTrigger]="secondMenu">Second</button>
    <star-menu #secondMenu [items]="secondItems" />
  `,
})
class RibbonHost {
  private readonly dialog = inject(Dialog);
  dialogRef: DialogRef<unknown, DialogContent> | undefined;
  readonly ribbon = viewChild.required(StarRibbon);
  readonly secondTrigger = viewChild.required('second', { read: ElementRef<HTMLElement> });
  private readonly secondMenu = viewChild.required('second', { read: CdkMenuTrigger });
  readonly clipboard: StarRibbonItem[] = [{ id: 'cut', label: 'Cut', icon: 'ph-bold ph-scissors' }];
  readonly font: StarRibbonItem[] = [
    { id: 'bold', label: 'Bold', type: 'toggle', icon: 'ph-bold ph-text-b' },
    { id: 'italic', label: 'Italic', type: 'toggle', icon: 'ph-bold ph-text-italic' },
  ];
  readonly secondItems: StarMenuItem[] = [{ label: SECOND }];
  readonly commands: StarRibbonCommand[] = [];

  run(command: StarRibbonCommand): void {
    this.commands.push(command);
    if (command.id === 'bold') this.secondMenu().open();
    if (command.id === 'italic') this.dialogRef = this.dialog.open(DialogContent);
  }
}

/** A ribbon whose second group is collapsed, with its flyout open. */
async function collapsedRibbon(
  body: (context: {
    fixture: ComponentFixture<RibbonHost>;
    group: HTMLElement;
    overflow: HTMLButtonElement;
    button: (name: string) => HTMLButtonElement;
  }) => Promise<void>,
): Promise<void> {
  const fixture = TestBed.createComponent(RibbonHost);
  await settle(fixture);
  const root = fixture.nativeElement as HTMLElement;
  const panel = root.querySelector<HTMLElement>('[role="tabpanel"]')!;
  Object.defineProperty(panel, 'clientWidth', { configurable: true, value: 170 });
  const rect = vi
    .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
    .mockImplementation(function (this: HTMLElement) {
      const width = this.classList.contains('star-ribbon-group--collapsed')
        ? 60
        : this.classList.contains('star-ribbon-group--small')
          ? 100
          : 160;
      return { width, height: 80, top: 0, left: 0, right: width, bottom: 80 } as DOMRect;
    });
  try {
    fixture.componentInstance.ribbon().refit();
    await settle(fixture);
    const group = root.querySelectorAll<HTMLElement>('.star-ribbon-group')[1];
    expect(group.classList).toContain('star-ribbon-group--collapsed');
    const overflow = group.querySelector<HTMLButtonElement>('.star-ribbon-group__overflow')!;
    overflow.click();
    await settle(fixture);
    expect(group.classList).toContain('star-ribbon-group--open');
    const button = (name: string) =>
      [...group.querySelectorAll<HTMLButtonElement>('button')].find(
        (candidate) => candidate.textContent?.trim() === name,
      )!;
    // The focus is in the flyout, as after a click on one of its buttons.
    button('Bold').focus();
    await body({ fixture, group, overflow, button });
  } finally {
    rect.mockRestore();
  }
}

describe('a ribbon command from the flyout of a collapsed group', () => {
  it('a dialog that the command opens returns the focus to the flyout button', async () => {
    await collapsedRibbon(async ({ fixture, group, overflow, button }) => {
      button('Italic').click();
      await settle(fixture);
      expect(group.classList).not.toContain('star-ribbon-group--open');
      const dialog = fixture.componentInstance.dialogRef!;
      expect(document.querySelector('[role=dialog]')).not.toBeNull();
      dialog.close();
      await settle(fixture);
      // The dialog remembered the focus of the moment it opened: the flyout button, not the
      // item of the flyout, which is hidden once the flyout closes.
      expect(document.activeElement).toBe(overflow);
      expect(fixture.componentInstance.commands.map((command) => command.id)).toEqual(['italic']);
    });
  });

  it('closes the flyout and returns the focus before it runs the command', async () => {
    await collapsedRibbon(async ({ fixture, group, overflow, button }) => {
      await commandOpensPopup({
        fixture,
        firstOpen: () => group.classList.contains('star-ribbon-group--open'),
        firstTrigger: overflow,
        choose: () => button('Bold').click(),
      });
      expect(fixture.componentInstance.commands.map((command) => command.id)).toEqual(['bold']);
      expect(overflow.getAttribute('aria-expanded')).toBe('false');
    });
  });
});

@Component({
  imports: [StarEditor],
  template: `<star-editor [(value)]="html" [toolbar]="toolbar" ariaLabel="Note" />`,
})
class EditorHost {
  readonly editor = viewChild.required(StarEditor);
  readonly html = signal('<p>Plan</p>');
  readonly toolbar = ['bold', 'textColor', 'link', 'table', 'find'] as const;
}

describe('the editor find panel', () => {
  for (const [command, selector] of [
    ['textColor', 'star-editor-color'],
    ['link', 'star-editor-link'],
    ['table', 'star-editor-table-insert'],
  ] as const) {
    it(`closes the ${command} panel when it opens`, async () => {
      const fixture = TestBed.createComponent(EditorHost);
      await fixture.whenStable();
      const root = fixture.nativeElement as HTMLElement;
      const editor = fixture.componentInstance.editor();
      root.querySelector<HTMLElement>('.star-editor__area')!.focus();
      editor.exec(command);
      await fixture.whenStable();
      expect(root.querySelector(selector), `${command} panel open`).not.toBeNull();
      editor.exec('find');
      await fixture.whenStable();
      expect(root.querySelector('[role=search]')).not.toBeNull();
      expect(root.querySelector(selector), `${command} panel closed`).toBeNull();
      expect(document.activeElement).toBe(root.querySelector('[role=search] input[type=search]'));
    });
  }
});

@Component({
  imports: [StarSpeedDial, StarMenu, StarMenuTrigger],
  template: `
    <star-speed-dial ariaLabel="Actions" [items]="items" />
    <button type="button" id="second" #second [starMenuTrigger]="secondMenu">Second</button>
    <star-menu #secondMenu [items]="secondItems" />
  `,
})
class SpeedDialHost {
  private readonly dialog = inject(Dialog);
  dialogRef: DialogRef<unknown, DialogContent> | undefined;
  readonly secondTrigger = viewChild.required('second', { read: ElementRef<HTMLElement> });
  private readonly secondMenu = viewChild.required('second', { read: CdkMenuTrigger });
  readonly items: StarMenuItem[] = [
    { label: 'Open second', icon: 'ph-bold ph-plus', command: () => this.secondMenu().open() },
    {
      label: 'Open dialog',
      icon: 'ph-bold ph-app-window',
      command: () => (this.dialogRef = this.dialog.open(DialogContent)),
    },
  ];
  readonly secondItems: StarMenuItem[] = [{ label: SECOND }];
}

describe('a speed dial action that opens another popup', () => {
  async function openDial() {
    const fixture = TestBed.createComponent(SpeedDialHost);
    await settle(fixture);
    const root = fixture.nativeElement as HTMLElement;
    const fab = root.querySelector<HTMLButtonElement>('.star-speed-dial__fab')!;
    fab.click();
    await settle(fixture);
    const action = (label: string) =>
      root.querySelector<HTMLButtonElement>(`.star-speed-dial__action[aria-label="${label}"]`)!;
    action('Open second').focus();
    return { fixture, fab, action };
  }

  it('closes the actions and returns the focus before it runs the command', async () => {
    const { fixture, fab, action } = await openDial();
    await commandOpensPopup({
      fixture,
      firstOpen: () => fab.getAttribute('aria-expanded') === 'true',
      firstTrigger: fab,
      choose: () => action('Open second').click(),
    });
  });

  it('a dialog that the command opens returns the focus to the main button', async () => {
    const { fixture, fab, action } = await openDial();
    action('Open dialog').click();
    await settle(fixture);
    expect(fab.getAttribute('aria-expanded')).toBe('false');
    expect(document.querySelector('[role=dialog]')).not.toBeNull();
    fixture.componentInstance.dialogRef!.close();
    await settle(fixture);
    // The dialog remembered the focus of the moment it opened: the main button, not the action,
    // which is inert once the actions close.
    expect(document.activeElement).toBe(fab);
  });
});
