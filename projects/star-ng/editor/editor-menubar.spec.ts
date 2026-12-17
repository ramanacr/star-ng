import { Component, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { StarEditor } from './editor';
import { StarEditorMenu } from './editor-toolbar';

// The optional menu bar of #291.

@Component({
  imports: [StarEditor],
  template: `
    <star-editor
      [(value)]="html"
      [menubar]="menubar()"
      [readonly]="readonly()"
      ariaLabel="Report"
    />
  `,
})
class MenuHost {
  readonly html = signal('<p>Quarterly report</p>');
  readonly menubar = signal<boolean | readonly StarEditorMenu[]>(true);
  readonly readonly = signal(false);
  readonly editor = viewChild.required(StarEditor);
}

async function setup(menubar: boolean | readonly StarEditorMenu[] = true, value?: string) {
  const fixture = TestBed.createComponent(MenuHost);
  fixture.componentInstance.menubar.set(menubar);
  if (value !== undefined) fixture.componentInstance.html.set(value);
  document.body.appendChild(fixture.nativeElement);
  await fixture.whenStable();
  const el = fixture.nativeElement as HTMLElement;
  const area = el.querySelector<HTMLElement>('.star-editor__area')!;
  return { fixture, el, area, host: fixture.componentInstance };
}

function select(area: HTMLElement, node: Node, start: number, end = start): void {
  area.focus();
  const range = document.createRange();
  range.setStart(node, start);
  range.setEnd(node, end);
  const selection = document.getSelection()!;
  selection.removeAllRanges();
  selection.addRange(range);
  area.dispatchEvent(new KeyboardEvent('keyup', { key: 'ArrowRight' }));
}

function key(target: Element, init: KeyboardEventInit): void {
  target.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init }));
}

const bar = (el: HTMLElement) => el.querySelector<HTMLElement>('[role=menubar]');
const barItems = (el: HTMLElement) => [
  ...el.querySelectorAll<HTMLElement>('[role=menubar] > [role=menuitem]'),
];

/** Opens the menu of a bar item and gives its items (the menu is in an overlay). */
async function open(item: HTMLElement, fixture: { whenStable(): Promise<unknown> }) {
  item.click();
  await fixture.whenStable();
  const id = item.getAttribute('aria-controls');
  const menu = id ? document.getElementById(id) : document.querySelector('[role=menu]');
  return [...menu!.querySelectorAll<HTMLElement>(':scope > [role=menuitem]')];
}

const labelOf = (item: HTMLElement) =>
  item.querySelector('.star-menu__label')?.textContent?.trim() ??
  item.textContent?.trim().split(/\s{2,}/)[0];

describe('StarEditor menu bar', () => {
  afterEach(() => document.getSelection()?.removeAllRanges());

  it('is off by default', async () => {
    const fixture = TestBed.createComponent(StarEditor);
    fixture.componentRef.setInput('ariaLabel', 'Plain');
    await fixture.whenStable();
    expect((fixture.nativeElement as HTMLElement).querySelector('star-menubar')).toBeNull();
  });

  it('shows the default menus as a named WAI-ARIA menu bar above the toolbar', async () => {
    const { el } = await setup();
    const menubar = bar(el)!;
    expect(menubar.getAttribute('aria-label')).toBe('Report menu');
    expect(barItems(el).map((item) => item.textContent?.trim())).toEqual([
      'Edit',
      'View',
      'Insert',
      'Format',
      'Table',
      'Tools',
    ]);
    for (const item of barItems(el)) expect(item.getAttribute('aria-haspopup')).toBe('menu');
    const star = el.querySelector('star-editor')!;
    expect(
      star
        .querySelector('star-menubar')!
        .compareDocumentPosition(star.querySelector('[role=toolbar]')!) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it('lists the commands of a menu with their shortcuts, and runs them on the selection', async () => {
    const { el, area, host, fixture } = await setup();
    select(area, area.querySelector('p')!.firstChild!, 0, 9);
    const items = await open(barItems(el)[3], fixture);
    const bold = items.find((item) => item.textContent?.includes('Bold'))!;
    expect(bold.textContent).toContain('Ctrl+B');
    // Text style, font and size are submenus of their options.
    const font = items.find((item) => item.textContent?.trim().startsWith('Font'))!;
    expect(font.getAttribute('aria-haspopup')).toBe('menu');
    // (Bold uses document.execCommand, which jsdom does not have: superscript changes the DOM.)
    items.find((item) => item.textContent?.includes('Superscript'))!.click();
    await new Promise((resolve) => setTimeout(resolve));
    await fixture.whenStable();
    expect(host.html()).toBe('<p><sup>Quarterly</sup> report</p>');
    expect(document.activeElement).toBe(area);
  });

  it('shows only commands the editor has, and own menus', async () => {
    const { el, fixture } = await setup([
      { label: 'Orders', items: ['undo', '|', 'bold', 'nothing' as never, '|'] },
      { label: 'Empty', items: ['unknown' as never] },
    ]);
    expect(barItems(el).map((item) => item.textContent?.trim())).toEqual(['Orders']);
    const items = await open(barItems(el)[0], fixture);
    expect(items.map(labelOf)).toEqual(['Undo', 'Bold']);
    expect(document.querySelectorAll('[role=menu] [role=separator]').length).toBe(1);
  });

  it('turns off the commands that cannot run (nothing to undo, a read-only editor)', async () => {
    const { el, host, fixture } = await setup();
    let items = await open(barItems(el)[0], fixture);
    const undo = items.find((item) => item.textContent?.includes('Undo'))!;
    expect(undo.getAttribute('aria-disabled')).toBe('true');
    host.editor().closePanels();
    host.readonly.set(true);
    await fixture.whenStable();
    items = await open(barItems(el)[2], fixture);
    expect(items.every((item) => item.getAttribute('aria-disabled') === 'true')).toBe(true);
  });

  it('has the table cell commands in the Table menu, on only in a table', async () => {
    const { el, area, host, fixture } = await setup(
      true,
      '<p>Plans</p><table><tbody><tr><td>Basic</td><td>9</td></tr></tbody></table>',
    );
    select(area, area.querySelector('p')!.firstChild!, 1);
    let items = await open(barItems(el)[4], fixture);
    const rowBelow = () => items.find((item) => item.textContent?.includes('Insert row below'))!;
    expect(items[0].textContent).toContain('Table');
    expect(rowBelow().getAttribute('aria-disabled')).toBe('true');
    host.editor().closePanels();
    await fixture.whenStable();
    select(area, area.querySelector('td')!.firstChild!, 1);
    await fixture.whenStable();
    items = await open(barItems(el)[4], fixture);
    expect(rowBelow().getAttribute('aria-disabled')).not.toBe('true');
    rowBelow().click();
    await new Promise((resolve) => setTimeout(resolve));
    await fixture.whenStable();
    expect(area.querySelectorAll('tr')).toHaveLength(2);
  });

  it('takes the focus with F10 and Alt+F9 in the area, and gives it back with Escape', async () => {
    const { el, area, fixture } = await setup();
    select(area, area.querySelector('p')!.firstChild!, 3);
    key(area, { key: 'F10' });
    await fixture.whenStable();
    expect(barItems(el)).toContain(document.activeElement);
    key(document.activeElement!, { key: 'Escape' });
    await fixture.whenStable();
    expect(document.activeElement).toBe(area);
    key(area, { key: 'F9', altKey: true });
    await fixture.whenStable();
    expect(barItems(el)).toContain(document.activeElement);
    // Shift+F10 stays the context menu key.
    area.focus();
    key(area, { key: 'F10', shiftKey: true });
    expect(document.activeElement).toBe(area);
  });

  it('moves between the menus with the arrow keys (roving focus)', async () => {
    const { el, fixture } = await setup();
    bar(el)!.focus();
    await fixture.whenStable();
    const items = barItems(el);
    expect(document.activeElement).toBe(items[0]);
    key(items[0], { key: 'ArrowRight', keyCode: 39 } as KeyboardEventInit);
    await fixture.whenStable();
    expect(document.activeElement).toBe(items[1]);
  });

  it('closes an open menu with closePanels', async () => {
    const { el, host, fixture } = await setup();
    await open(barItems(el)[1], fixture);
    expect(barItems(el)[1].getAttribute('aria-expanded')).toBe('true');
    host.editor().closePanels();
    await fixture.whenStable();
    expect(barItems(el)[1].getAttribute('aria-expanded')).toBe('false');
    expect(document.querySelector('[role=menu]')).toBeNull();
  });

  it('lists F10 in the shortcut help when the menu bar shows', async () => {
    const { el } = await setup();
    expect(el.querySelector('.star-editor__shortcuts-table')?.textContent).toContain('F10, Alt+F9');
  });
});
