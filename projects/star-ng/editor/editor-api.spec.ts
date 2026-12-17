import { Component, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { StarEditor, StarEditorTextChange } from './editor';
import { STAR_EDITOR_FULL_TOOLBAR } from './editor-toolbar';

// The public methods and options of #289 (insertHtml, insertText), #293 (colorOutput) and #295
// (closePanels).

@Component({
  imports: [StarEditor],
  template: `
    <button type="button" id="outside">Insert</button>
    <star-editor
      [(value)]="html"
      [toolbar]="toolbar"
      [disabled]="disabled()"
      [readonly]="readonly()"
      [maxLength]="maxLength()"
      [colorOutput]="colorOutput()"
      ariaLabel="Message"
      (textChange)="texts.push($event)"
    />
  `,
})
class ApiHost {
  readonly html = signal('<p>Dear , welcome</p>');
  readonly toolbar = STAR_EDITOR_FULL_TOOLBAR;
  readonly disabled = signal(false);
  readonly readonly = signal(false);
  readonly maxLength = signal<number | undefined>(undefined);
  readonly colorOutput = signal<'token' | 'literal'>('token');
  readonly texts: StarEditorTextChange[] = [];
  readonly editor = viewChild.required(StarEditor);
}

async function setup(value?: string) {
  const fixture = TestBed.createComponent(ApiHost);
  if (value !== undefined) fixture.componentInstance.html.set(value);
  document.body.appendChild(fixture.nativeElement);
  await fixture.whenStable();
  const el = fixture.nativeElement as HTMLElement;
  const area = el.querySelector<HTMLElement>('.star-editor__area')!;
  const outside = el.querySelector<HTMLButtonElement>('#outside')!;
  const host = fixture.componentInstance;
  return { fixture, el, area, outside, host, editor: host.editor() };
}

/** Puts the caret or a selection in the area as the user would, then moves the focus outside. */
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

function leave(outside: HTMLElement): void {
  outside.focus();
  document.getSelection()!.removeAllRanges();
}

describe('StarEditor insertHtml and insertText', () => {
  afterEach(() => document.getSelection()?.removeAllRanges());

  it('inserts at the remembered caret after the focus moved to an outside button', async () => {
    const { area, outside, host, editor, fixture } = await setup();
    select(area, area.querySelector('p')!.firstChild!, 5);
    leave(outside);
    editor.insertText('{{Name}}');
    await fixture.whenStable();
    expect(host.html()).toBe('<p>Dear {{Name}}, welcome</p>');
    expect(host.texts).toEqual([
      { html: '<p>Dear {{Name}}, welcome</p>', text: 'Dear {{Name}}, welcome' },
    ]);
    expect(document.activeElement).toBe(outside);
    // A second insert goes after the first one.
    editor.insertText('!');
    await fixture.whenStable();
    expect(host.html()).toBe('<p>Dear {{Name}}!, welcome</p>');
  });

  it('is one undo step', async () => {
    const { area, outside, host, editor, fixture } = await setup();
    select(area, area.querySelector('p')!.firstChild!, 5);
    leave(outside);
    editor.insertHtml('<b>{{Name}}</b> and <i>{{City}}</i>');
    await fixture.whenStable();
    expect(host.html()).toBe('<p>Dear <b>{{Name}}</b> and <i>{{City}}</i>, welcome</p>');
    area.focus();
    area.dispatchEvent(new KeyboardEvent('keydown', { key: 'z', ctrlKey: true }));
    await fixture.whenStable();
    expect(host.html()).toBe('<p>Dear , welcome</p>');
  });

  it('replaces the selection, and sanitizes the HTML', async () => {
    const { area, outside, host, editor, fixture } = await setup();
    select(area, area.querySelector('p')!.firstChild!, 7, 14);
    leave(outside);
    editor.insertHtml(
      '<img src="x" onerror="alert(1)"><b onclick="steal()">friend</b><script>x()</script>',
    );
    await fixture.whenStable();
    expect(host.html()).toBe('<p>Dear , <img src="x"><b>friend</b></p>');
  });

  it('inserts at the end when the area never had the focus', async () => {
    const { host, editor, fixture } = await setup('<p>Order</p><p><br></p>');
    editor.insertText('Invoice 12');
    await fixture.whenStable();
    expect(host.html()).toBe('<p>Order</p><p>Invoice 12</p>');
  });

  it('turns line breaks of text into br elements, and keeps markup as text', async () => {
    const { host, editor, fixture } = await setup('<p>Order</p>');
    editor.insertText(' 12\n<b>paid</b>');
    await fixture.whenStable();
    expect(host.html()).toBe('<p>Order 12<br>&lt;b&gt;paid&lt;/b&gt;</p>');
  });

  it('cuts the insert to maxLength', async () => {
    const { host, editor, fixture } = await setup('<p>Order</p>');
    host.maxLength.set(8);
    await fixture.whenStable();
    editor.insertHtml('<b> 123456</b>');
    await fixture.whenStable();
    expect(host.html()).toBe('<p>Order 12</p>');
  });

  it('ignores the call while the editor is disabled or read-only', async () => {
    const { host, editor, fixture } = await setup();
    host.disabled.set(true);
    await fixture.whenStable();
    editor.insertText('{{Name}}');
    editor.insertHtml('<b>x</b>');
    host.disabled.set(false);
    host.readonly.set(true);
    await fixture.whenStable();
    editor.insertText('{{Name}}');
    await fixture.whenStable();
    expect(host.html()).toBe('<p>Dear , welcome</p>');
    expect(host.texts).toEqual([]);
  });

  it('focus() puts the caret back where it was', async () => {
    const { area, outside, editor } = await setup();
    const text = area.querySelector('p')!.firstChild!;
    select(area, text, 5);
    leave(outside);
    editor.focus();
    expect(document.activeElement).toBe(area);
    const range = document.getSelection()!.getRangeAt(0);
    expect([range.startContainer, range.startOffset]).toEqual([text, 5]);
  });
});

describe('StarEditor colorOutput', () => {
  afterEach(() => document.getSelection()?.removeAllRanges());

  async function colored(output: 'token' | 'literal') {
    const setupResult = await setup('<p>Ship the order</p>');
    const { el, area, host, fixture } = setupResult;
    host.colorOutput.set(output);
    // The theme tokens of the test page.
    const editorElement = el.querySelector<HTMLElement>('star-editor')!;
    editorElement.style.setProperty('--star-accent', '#3366cc');
    editorElement.style.setProperty('--star-accent-soft', 'rgba(51, 102, 204, 0.25)');
    await fixture.whenStable();
    select(area, area.querySelector('p')!.firstChild!, 0, 4);
    return { ...setupResult, editorElement };
  }

  it('writes palette colors as theme tokens by default', async () => {
    const { host, editor, fixture } = await colored('token');
    editor.exec('textColor', 'var(--star-accent)');
    await fixture.whenStable();
    expect(host.html()).toBe(
      '<p><span style="color: var(--star-accent)">Ship</span> the order</p>',
    );
  });

  it("writes literal colors with 'literal', and the panel still shows the theme swatches", async () => {
    const { el, host, editor, fixture } = await colored('literal');
    editor.exec('textColor');
    await fixture.whenStable();
    const swatches = el.querySelectorAll<HTMLButtonElement>('.star-editor__swatch');
    expect([...swatches].map((swatch) => swatch.getAttribute('aria-label'))).toEqual([
      'Blue',
      'Green',
      'Amber',
      'Red',
      'Grey',
    ]);
    swatches[0].click();
    await fixture.whenStable();
    expect(host.html()).not.toContain('var(');
    expect(host.html()).toMatch(
      /^<p><span style="color: (#3366cc|rgb\(51, 102, 204\))">Ship<\/span>/,
    );
    // The panel presses the swatch of the literal color at the caret.
    editor.exec('textColor');
    await fixture.whenStable();
    expect(el.querySelectorAll('.star-editor__swatch')[0].getAttribute('aria-pressed')).toBe(
      'true',
    );
  });

  it('writes a transparent highlight as rgba(), and tokens of the value at the first edit', async () => {
    const { area, host, editor, fixture } = await colored('literal');
    host.html.set('<p><span style="color: var(--star-accent)">Ship</span> the order</p>');
    await fixture.whenStable();
    select(area, area.querySelector('p')!.lastChild!, 1, 4);
    editor.exec('highlight', 'var(--star-accent-soft)');
    await fixture.whenStable();
    expect(host.html()).not.toContain('var(');
    expect(host.html()).toContain('background-color: rgba(51, 102, 204, 0.25)');
  });
});

describe('StarEditor closePanels', () => {
  afterEach(() => document.getSelection()?.removeAllRanges());

  const PANELS = '.star-editor__panel, .star-editor__link, .star-editor__overflow, [role=menu]';

  it('closes the open panel without a change, and gives the focus back to the text', async () => {
    const { el, area, host, editor, fixture } = await setup();
    select(area, area.querySelector('p')!.firstChild!, 0, 4);
    editor.exec('textColor');
    await fixture.whenStable();
    const panel = el.querySelector<HTMLElement>('.star-editor__color')!;
    expect(panel).not.toBeNull();
    panel.querySelector<HTMLButtonElement>('button')!.focus();
    editor.closePanels();
    await fixture.whenStable();
    expect(el.querySelectorAll(PANELS).length).toBe(0);
    expect(host.html()).toBe('<p>Dear , welcome</p>');
    expect(host.texts).toEqual([]);
    expect(document.activeElement).toBe(area);
    expect(document.getSelection()!.toString()).toBe('Dear');
  });

  it('closes find, link and the accessibility check, and keeps a focus outside', async () => {
    const { el, area, outside, host, editor, fixture } = await setup();
    select(area, area.querySelector('p')!.firstChild!, 0, 4);
    editor.exec('accessibility');
    editor.exec('find');
    await fixture.whenStable();
    expect(el.querySelector('.star-editor__find')).not.toBeNull();
    expect(el.querySelector('.star-editor__audit')).not.toBeNull();
    outside.focus();
    editor.closePanels();
    await fixture.whenStable();
    expect(el.querySelectorAll(PANELS).length).toBe(0);
    expect(document.activeElement).toBe(outside);
    editor.exec('link');
    await fixture.whenStable();
    expect(el.querySelector('.star-editor__link')).not.toBeNull();
    editor.closePanels();
    await fixture.whenStable();
    expect(el.querySelectorAll(PANELS).length).toBe(0);
    expect(host.html()).toBe('<p>Dear , welcome</p>');
  });

  it('closes the shortcut help', async () => {
    const { el, editor, fixture } = await setup();
    editor.exec('shortcuts');
    await fixture.whenStable();
    const dialog = el.querySelector<HTMLDialogElement>('.star-editor__shortcuts')!;
    expect(dialog.hasAttribute('open')).toBe(true);
    editor.closePanels();
    await fixture.whenStable();
    expect(dialog.hasAttribute('open')).toBe(false);
  });

  it('closes its panels when disabled or readonly is set', async () => {
    const { el, area, host, editor, fixture } = await setup();
    select(area, area.querySelector('p')!.firstChild!, 0, 4);
    editor.exec('table');
    await fixture.whenStable();
    expect(el.querySelectorAll(PANELS).length).toBe(1);
    host.readonly.set(true);
    await fixture.whenStable();
    expect(el.querySelectorAll(PANELS).length).toBe(0);
    host.readonly.set(false);
    await fixture.whenStable();
    editor.exec('image');
    await fixture.whenStable();
    expect(el.querySelectorAll(PANELS).length).toBe(1);
    host.disabled.set(true);
    await fixture.whenStable();
    expect(el.querySelectorAll(PANELS).length).toBe(0);
    expect(host.html()).toBe('<p>Dear , welcome</p>');
  });

  it('closes the shortcut help when it is destroyed', async () => {
    const { el, editor, fixture } = await setup();
    editor.exec('shortcuts');
    await fixture.whenStable();
    const dialog = el.querySelector<HTMLDialogElement>('.star-editor__shortcuts')!;
    fixture.destroy();
    expect(dialog.hasAttribute('open')).toBe(false);
  });
});
