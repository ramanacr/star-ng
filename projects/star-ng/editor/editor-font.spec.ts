import { Component, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { StarEditor } from './editor';
import {
  STAR_EDITOR_FONT_FAMILIES,
  StarEditorFontFamily,
  starEditorFontKey,
} from './editor-format';
import { STAR_EDITOR_FULL_TOOLBAR, StarEditorToolbarItem } from './editor-toolbar';

// The font family command of #290.

@Component({
  imports: [StarEditor],
  template: `
    <star-editor
      [(value)]="html"
      [toolbar]="toolbar()"
      [fontFamilies]="fonts()"
      ariaLabel="Newsletter"
    />
  `,
})
class FontHost {
  readonly html = signal('<p>Monthly report</p>');
  readonly toolbar = signal<readonly StarEditorToolbarItem[]>(['bold', 'fontFamily']);
  readonly fonts = signal<readonly StarEditorFontFamily[]>(STAR_EDITOR_FONT_FAMILIES);
  readonly editor = viewChild.required(StarEditor);
}

async function setup(value?: string) {
  const fixture = TestBed.createComponent(FontHost);
  if (value !== undefined) fixture.componentInstance.html.set(value);
  document.body.appendChild(fixture.nativeElement);
  await fixture.whenStable();
  const el = fixture.nativeElement as HTMLElement;
  const area = el.querySelector<HTMLElement>('.star-editor__area')!;
  const select = el.querySelector<HTMLSelectElement>('select[data-editor-key=fontFamily]')!;
  return { fixture, el, area, select, host: fixture.componentInstance };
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

function choose(control: HTMLSelectElement, value: string): void {
  control.value = value;
  control.dispatchEvent(new Event('change'));
}

describe('StarEditor font family', () => {
  afterEach(() => document.getSelection()?.removeAllRanges());

  it('is a group of its own in the full toolbar, after the colors', () => {
    const index = STAR_EDITOR_FULL_TOOLBAR.indexOf('fontFamily');
    expect(STAR_EDITOR_FULL_TOOLBAR.slice(index - 3, index + 2)).toEqual([
      'textColor',
      'highlight',
      '|',
      'fontFamily',
      '|',
    ]);
  });

  it('shows a named select with the default font and the fonts of the list', async () => {
    const { select: control } = await setup();
    expect(control.getAttribute('aria-label')).toBe('Font');
    const options = [...control.options];
    expect(options[0].value).toBe('');
    expect(options[0].textContent?.trim()).toBe('Default font');
    expect(options.slice(1).map((option) => option.textContent?.trim())).toEqual(
      STAR_EDITOR_FONT_FAMILIES.map((font) => font.label),
    );
    // Every default font is a list that the sanitizer keeps.
    for (const font of STAR_EDITOR_FONT_FAMILIES)
      expect(starEditorFontKey(font.value)).toMatch(/^[a-z0-9 ,_-]+$/);
  });

  it('applies a font to the selection and removes it', async () => {
    const { area, select: control, host, fixture } = await setup();
    select(area, area.querySelector('p')!.firstChild!, 8, 14);
    choose(control, 'Georgia, serif');
    await fixture.whenStable();
    expect(host.html()).toBe(
      '<p>Monthly <span style="font-family: georgia, serif">report</span></p>',
    );
    // The select shows the font at the caret.
    expect(control.value).toBe('Georgia, serif');
    select(area, area.querySelector('span')!.firstChild!, 0, 6);
    choose(control, '');
    await fixture.whenStable();
    expect(host.html()).toBe('<p>Monthly report</p>');
    expect(control.value).toBe('');
  });

  it('applies a font at the caret to the next typed text, and removes it at the caret', async () => {
    const { area, select: control, fixture } = await setup();
    select(area, area.querySelector('p')!.firstChild!, 7);
    choose(control, 'Verdana, sans-serif');
    await fixture.whenStable();
    const span = area.querySelector<HTMLElement>('span')!;
    expect(span.style.getPropertyValue('font-family')).toContain('Verdana');
    // The caret is in the new span: typed text gets the font.
    const caret = document.getSelection()!.getRangeAt(0);
    expect(span.contains(caret.startContainer)).toBe(true);
    (caret.startContainer as Text).appendData('ly');
    area.dispatchEvent(new KeyboardEvent('keyup', { key: 'y' }));
    await fixture.whenStable();
    expect(control.value).toBe('Verdana, sans-serif');
    // Default font at the caret: the next text goes outside the span.
    choose(control, '');
    await fixture.whenStable();
    const after = document.getSelection()!.getRangeAt(0);
    expect(span.contains(after.startContainer)).toBe(false);
    expect(after.startContainer.parentElement?.style.fontFamily ?? '').toBe('');
    expect(control.value).toBe('');
  });

  it('shows a font of the value that is not in the list, and uses own lists', async () => {
    const {
      area,
      select: control,
      host,
      fixture,
    } = await setup(
      '<p><span style="font-family: \'Fira Sans\', sans-serif">Order</span> list</p>',
    );
    select(area, area.querySelector('span')!.firstChild!, 2);
    await fixture.whenStable();
    expect(control.selectedOptions[0].textContent?.trim()).toBe('fira sans');
    host.fonts.set([{ label: 'Fira', value: "'Fira Sans', sans-serif" }]);
    await fixture.whenStable();
    select(area, area.querySelector('span')!.firstChild!, 2);
    await fixture.whenStable();
    expect(control.selectedOptions[0].textContent?.trim()).toBe('Fira');
    expect(control.options).toHaveLength(2);
  });

  it('does not apply a font list that the sanitizer would not keep', async () => {
    const { area, host, fixture } = await setup();
    const editor = host.editor();
    select(area, area.querySelector('p')!.firstChild!, 0, 7);
    editor.exec('fontFamily', 'x; background: url(a)');
    await fixture.whenStable();
    expect(host.html()).toBe('<p>Monthly report</p>');
  });

  it('works by keyboard like the text style select (one tab stop, arrow keys)', async () => {
    const { el } = await setup();
    const controls = [...el.querySelectorAll<HTMLElement>('[data-editor-control]')];
    expect(controls.map((control) => control.tabIndex)).toEqual([0, -1]);
    controls[0].focus();
    controls[0].dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }),
    );
    expect(document.activeElement).toBe(controls[1]);
    expect(controls[1].tagName).toBe('SELECT');
  });
});
