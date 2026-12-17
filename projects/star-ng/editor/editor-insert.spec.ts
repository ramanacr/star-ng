import { Component, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { StarEditor } from './editor';
import { starEditorAudit } from './editor-audit';
import {
  STAR_EDITOR_CHARS,
  starEditorDateTimes,
  starEditorGridMove,
  starEditorSearchChars,
} from './editor-insert';
import { STAR_EDITOR_SANITIZE_DEFAULTS, starEditorSanitize } from './editor-sanitize';
import { STAR_EDITOR_FULL_TOOLBAR, StarEditorToolbarItem } from './editor-toolbar';

// Special characters, anchors, insert date/time, show blocks and preview (#292).

@Component({
  imports: [StarEditor],
  template: `
    <button type="button" id="outside">Outside</button>
    <star-editor [(value)]="html" [toolbar]="toolbar()" ariaLabel="Guide" />
  `,
})
class InsertHost {
  readonly html = signal('<p>Price list</p>');
  readonly toolbar = signal<readonly StarEditorToolbarItem[]>([
    'charmap',
    'anchor',
    'insertDateTime',
    'link',
    '|',
    'showBlocks',
    'preview',
  ]);
  readonly editor = viewChild.required(StarEditor);
}

async function setup(value?: string) {
  const fixture = TestBed.createComponent(InsertHost);
  if (value !== undefined) fixture.componentInstance.html.set(value);
  document.body.appendChild(fixture.nativeElement);
  await fixture.whenStable();
  const el = fixture.nativeElement as HTMLElement;
  const area = el.querySelector<HTMLElement>('.star-editor__area')!;
  const button = (key: string) => el.querySelector<HTMLButtonElement>(`[data-editor-key=${key}]`)!;
  return { fixture, el, area, button, host: fixture.componentInstance };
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

function type(field: HTMLInputElement, value: string): void {
  field.value = value;
  field.dispatchEvent(new Event('input'));
}

describe('StarEditor insert commands', () => {
  afterEach(() => document.getSelection()?.removeAllRanges());

  it('are in the full toolbar and not in the default toolbar', () => {
    for (const command of ['charmap', 'anchor', 'insertDateTime', 'showBlocks', 'preview'])
      expect(STAR_EDITOR_FULL_TOOLBAR).toContain(command);
  });

  it('have accessible names, and the panel buttons show aria-expanded', async () => {
    const { button } = await setup();
    expect(button('charmap').getAttribute('aria-label')).toBe('Special character');
    expect(button('anchor').getAttribute('aria-label')).toBe('Anchor');
    expect(button('insertDateTime').getAttribute('aria-label')).toBe('Date and time');
    expect(button('showBlocks').getAttribute('aria-label')).toBe('Show blocks');
    expect(button('preview').getAttribute('aria-label')).toBe('Preview');
    expect(button('charmap').getAttribute('aria-expanded')).toBe('false');
    expect(button('showBlocks').getAttribute('aria-pressed')).toBe('false');
  });
});

describe('StarEditor special characters', () => {
  afterEach(() => document.getSelection()?.removeAllRanges());

  it('finds characters by name, character and code point', () => {
    expect(starEditorSearchChars('euro').map((entry) => entry.char)).toEqual(['€']);
    expect(starEditorSearchChars('e acute').map((entry) => entry.char)).toContain('é');
    expect(starEditorSearchChars('U+00E9').map((entry) => entry.char)).toEqual(['é']);
    expect(starEditorSearchChars('Ω').map((entry) => entry.char)).toEqual(['Ω']);
    expect(starEditorSearchChars('   ')).toEqual([]);
    for (const group of Object.values(STAR_EDITOR_CHARS))
      for (const entry of group) expect(entry.name).not.toBe('');
  });

  it('moves in the grid by row and column', () => {
    expect(starEditorGridMove('ArrowRight', 0, 10, 4)).toBe(1);
    expect(starEditorGridMove('ArrowDown', 1, 10, 4)).toBe(5);
    expect(starEditorGridMove('ArrowDown', 8, 10, 4)).toBe(9);
    expect(starEditorGridMove('ArrowUp', 5, 10, 4)).toBe(1);
    expect(starEditorGridMove('Home', 5, 10, 4)).toBe(0);
    expect(starEditorGridMove('End', 0, 10, 4)).toBe(9);
    expect(starEditorGridMove('a', 0, 10, 4)).toBeNull();
  });

  it('opens the panel with the focus in the search, inserts a character at the caret and remembers it', async () => {
    const { area, el, button, host, fixture } = await setup();
    select(area, area.querySelector('p')!.firstChild!, 5);
    button('charmap').click();
    await fixture.whenStable();
    const panel = el.querySelector<HTMLElement>('star-editor-charmap')!;
    expect(panel.getAttribute('role')).toBe('group');
    expect(panel.getAttribute('aria-label')).toBe('Special character');
    expect(button('charmap').getAttribute('aria-expanded')).toBe('true');
    const search = panel.querySelector<HTMLInputElement>('input[type=search]')!;
    expect(document.activeElement).toBe(search);
    type(search, 'euro');
    await fixture.whenStable();
    const chars = [...panel.querySelectorAll<HTMLButtonElement>('.star-editor__char')];
    expect(chars.map((char) => char.textContent?.trim())).toEqual(['€']);
    expect(chars[0].title).toBe('U+20AC');
    chars[0].click();
    await fixture.whenStable();
    expect(host.html()).toBe('<p>Price€ list</p>');
    expect(el.querySelector('star-editor-charmap')).toBeNull();
    expect(document.activeElement).toBe(area);
    // The recent characters show at the top when the panel opens again.
    button('charmap').click();
    await fixture.whenStable();
    const recent = el.querySelector('[data-star-part=recentList]')!;
    expect(recent.textContent?.trim()).toBe('€');
  });

  it('works by keyboard: one tab stop per list, arrow keys, Escape closes', async () => {
    const { area, el, button, host, fixture } = await setup();
    select(area, area.querySelector('p')!.firstChild!, 0);
    button('charmap').click();
    await fixture.whenStable();
    const panel = el.querySelector<HTMLElement>('star-editor-charmap')!;
    const chars = [...panel.querySelectorAll<HTMLButtonElement>('.star-editor__char')];
    expect(chars.filter((char) => char.tabIndex === 0)).toHaveLength(1);
    chars[0].focus();
    key(chars[0], { key: 'ArrowRight' });
    expect(document.activeElement).toBe(chars[1]);
    expect(chars[1].tabIndex).toBe(0);
    expect(chars[0].tabIndex).toBe(-1);
    key(chars[1], { key: 'End' });
    expect(document.activeElement).toBe(chars.at(-1));
    // The group select changes the characters.
    const group = panel.querySelector<HTMLSelectElement>('select')!;
    group.value = 'greek';
    group.dispatchEvent(new Event('change'));
    await fixture.whenStable();
    expect(panel.querySelector('.star-editor__char')?.textContent?.trim()).toBe('α');
    key(panel, { key: 'Escape' });
    await fixture.whenStable();
    expect(el.querySelector('star-editor-charmap')).toBeNull();
    expect(document.activeElement).toBe(area);
    expect(host.html()).toBe('<p>Price list</p>');
  });
});

describe('StarEditor anchors', () => {
  afterEach(() => document.getSelection()?.removeAllRanges());

  it('inserts a named anchor at the caret, and the link panel offers it', async () => {
    const { area, el, button, host, fixture } = await setup('<p>Prices</p><p>Terms</p>');
    select(area, area.querySelectorAll('p')[1].firstChild!, 0);
    button('anchor').click();
    await fixture.whenStable();
    const panel = el.querySelector<HTMLElement>('star-editor-anchor')!;
    expect(panel.getAttribute('aria-label')).toBe('Anchor');
    const field = panel.querySelector<HTMLInputElement>('input')!;
    expect(document.activeElement).toBe(field);
    expect(panel.textContent).not.toContain('Remove anchor');
    type(field, 'terms');
    panel.querySelector('form')!.dispatchEvent(new Event('submit', { cancelable: true }));
    await fixture.whenStable();
    expect(host.html()).toBe('<p>Prices</p><p><a id="terms"></a>Terms</p>');
    expect(document.activeElement).toBe(area);
    // Link to it: the address field suggests #terms.
    select(area, area.querySelector('p')!.firstChild!, 0, 6);
    button('link').click();
    await fixture.whenStable();
    const options = [...el.querySelectorAll<HTMLOptionElement>('star-editor-link datalist option')];
    expect(options.map((option) => option.value)).toEqual(['#terms']);
    const address = el.querySelector<HTMLInputElement>('star-editor-link input[type=text]')!;
    expect(address.getAttribute('list')).toBe(el.querySelector('datalist')!.id);
    type(address, '#terms');
    el.querySelector('star-editor-link form')!.dispatchEvent(
      new Event('submit', { cancelable: true }),
    );
    await fixture.whenStable();
    expect(host.html()).toBe('<p><a href="#terms">Prices</a></p><p><a id="terms"></a>Terms</p>');
  });

  it('wraps selected text, checks the name, edits and removes an anchor', async () => {
    const { area, el, button, host, fixture } = await setup('<p>Prices</p><p id="x">Terms</p>');
    select(area, area.querySelectorAll('p')[1].firstChild!, 0, 5);
    button('anchor').click();
    await fixture.whenStable();
    let panel = el.querySelector<HTMLElement>('star-editor-anchor')!;
    const field = panel.querySelector<HTMLInputElement>('input')!;
    type(field, '1st part');
    panel.querySelector('form')!.dispatchEvent(new Event('submit', { cancelable: true }));
    await fixture.whenStable();
    expect(field.getAttribute('aria-invalid')).toBe('true');
    expect(panel.querySelector('[data-star-part=errorText]')?.textContent).toContain(
      'Start with a letter',
    );
    type(field, 'terms');
    panel.querySelector('form')!.dispatchEvent(new Event('submit', { cancelable: true }));
    await fixture.whenStable();
    expect(host.html()).toBe('<p>Prices</p><p><a id="terms">Terms</a></p>');
    // At the anchor, the panel edits it.
    select(area, area.querySelector('a')!.firstChild!, 2);
    button('anchor').click();
    await fixture.whenStable();
    panel = el.querySelector<HTMLElement>('star-editor-anchor')!;
    expect(panel.querySelector<HTMLInputElement>('input')!.value).toBe('terms');
    const remove = [...panel.querySelectorAll('button')].find(
      (b) => b.textContent?.trim() === 'Remove anchor',
    )!;
    remove.click();
    await fixture.whenStable();
    expect(host.html()).toBe('<p>Prices</p><p>Terms</p>');
  });

  it('refuses the name of another anchor', async () => {
    const { area, el, button, host, fixture } = await setup(
      '<p><a id="top"></a>Prices</p><p>Terms</p>',
    );
    select(area, area.querySelectorAll('p')[1].firstChild!, 0);
    button('anchor').click();
    await fixture.whenStable();
    const panel = el.querySelector<HTMLElement>('star-editor-anchor')!;
    type(panel.querySelector('input')!, 'top');
    panel.querySelector('form')!.dispatchEvent(new Event('submit', { cancelable: true }));
    await fixture.whenStable();
    expect(panel.querySelector('[data-star-part=errorText]')?.textContent).toBe(
      'Another anchor has this name.',
    );
    expect(host.html()).toBe('<p><a id="top"></a>Prices</p><p>Terms</p>');
  });

  it('keeps anchors in the sanitizer, with a checked name', () => {
    const clean = (html: string) => starEditorSanitize(html, document);
    expect(clean('<a id="terms"></a><a name="top">Top</a><a href="#terms">Terms</a>')).toBe(
      '<a id="terms"></a><a name="top">Top</a><a href="#terms">Terms</a>',
    );
    // Names that are not plain, or that take the ids of the editor, go.
    expect(clean('<a id="star-editor-area-1">x</a><a id="a b">y</a><a name="1x">z</a>')).toBe(
      '<a>x</a><a>y</a><a>z</a>',
    );
    // Only on links: other elements do not keep an id.
    expect(clean('<p id="terms">Terms</p>')).toBe('<p>Terms</p>');
    expect(STAR_EDITOR_SANITIZE_DEFAULTS.attributes['a']).toEqual(
      expect.arrayContaining(['id', 'name']),
    );
  });

  it('does not report an anchor without an address as an empty link', () => {
    const area = document.createElement('div');
    area.innerHTML = '<p><a id="terms"></a>Terms <a href="https://example.com"></a></p>';
    expect(starEditorAudit(area).map((issue) => issue.kind)).toEqual(['emptyLink']);
  });
});

describe('StarEditor date and time', () => {
  afterEach(() => {
    document.getSelection()?.removeAllRanges();
    vi.useRealTimers();
  });

  it('formats the date and the time with the locale', () => {
    const date = new Date(2026, 11, 17, 9, 5);
    const en = starEditorDateTimes(date, 'en-US');
    expect(en).toContain(new Intl.DateTimeFormat('en-US', { dateStyle: 'long' }).format(date));
    expect(en).toContain(new Intl.DateTimeFormat('en-US', { timeStyle: 'short' }).format(date));
    expect(new Set(en).size).toBe(en.length);
    const de = starEditorDateTimes(date, 'de-DE');
    expect(de).toContain('17. Dezember 2026');
    expect(de).toContain('09:05');
  });

  it('inserts the picked format at the caret', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 17, 9, 5));
    const { area, el, button, host, fixture } = await setup();
    select(area, area.querySelector('p')!.firstChild!, 10);
    button('insertDateTime').click();
    await fixture.whenStable();
    const panel = el.querySelector<HTMLElement>('star-editor-date-time')!;
    expect(panel.getAttribute('aria-label')).toBe('Date and time');
    expect(button('insertDateTime').getAttribute('aria-expanded')).toBe('true');
    const options = [...panel.querySelectorAll<HTMLButtonElement>('[data-star-part=optionButton]')];
    expect(document.activeElement).toBe(options[0]);
    const long = options.find((option) => option.textContent?.trim() === 'December 17, 2026')!;
    long.click();
    await fixture.whenStable();
    expect(host.html()).toBe('<p>Price listDecember 17, 2026</p>');
    expect(el.querySelector('star-editor-date-time')).toBeNull();
  });
});

describe('StarEditor show blocks and preview', () => {
  afterEach(() => document.getSelection()?.removeAllRanges());

  it('toggles the block outlines as a view state, outside the value', async () => {
    const { el, button, host, fixture } = await setup();
    button('showBlocks').click();
    await fixture.whenStable();
    expect(el.querySelector('star-editor')!.classList).toContain('star-editor--show-blocks');
    expect(button('showBlocks').getAttribute('aria-pressed')).toBe('true');
    expect(host.html()).toBe('<p>Price list</p>');
    expect(el.querySelector('.star-editor__area')!.innerHTML).toBe('<p>Price list</p>');
    button('showBlocks').click();
    await fixture.whenStable();
    expect(el.querySelector('star-editor')!.classList).not.toContain('star-editor--show-blocks');
  });

  it('shows the sanitized value in a named dialog, without editing', async () => {
    const { el, area, button, fixture } = await setup(
      '<p>Price <b>list</b></p><p onclick="x()">Terms</p>',
    );
    button('preview').click();
    await fixture.whenStable();
    const dialog = el.querySelector<HTMLDialogElement>('dialog.star-editor__preview')!;
    expect(dialog.open).toBe(true);
    const title = dialog.querySelector('h2')!;
    expect(dialog.getAttribute('aria-labelledby')).toBe(title.id);
    expect(title.textContent?.trim()).toBe('Preview');
    const body = dialog.querySelector<HTMLElement>('.star-editor__preview-body')!;
    expect(body.innerHTML).toBe('<p>Price <b>list</b></p><p>Terms</p>');
    expect(body.hasAttribute('contenteditable')).toBe(false);
    dialog.querySelector<HTMLButtonElement>('[data-star-part=previewButton]')!.click();
    await fixture.whenStable();
    expect(dialog.open).toBe(false);
    expect(document.activeElement).toBe(area);
  });

  it('closePanels closes the new panels and the preview', async () => {
    const { area, el, button, host, fixture } = await setup();
    for (const command of ['charmap', 'anchor', 'insertDateTime']) {
      select(area, area.querySelector('p')!.firstChild!, 2);
      button(command).click();
      await fixture.whenStable();
      expect(el.querySelector('.star-editor__panel, star-editor-anchor')).not.toBeNull();
      host.editor().closePanels();
      await fixture.whenStable();
      expect(
        el.querySelector('star-editor-charmap, star-editor-anchor, star-editor-date-time'),
      ).toBeNull();
      expect(document.activeElement).toBe(area);
    }
    button('preview').click();
    await fixture.whenStable();
    host.editor().closePanels();
    await fixture.whenStable();
    expect(el.querySelector<HTMLDialogElement>('dialog.star-editor__preview')!.open).toBe(false);
    expect(host.html()).toBe('<p>Price list</p>');
  });

  it('opens one panel at a time', async () => {
    const { area, el, button, fixture } = await setup();
    select(area, area.querySelector('p')!.firstChild!, 2);
    button('charmap').click();
    await fixture.whenStable();
    button('link').click();
    await fixture.whenStable();
    expect(el.querySelector('star-editor-charmap')).toBeNull();
    expect(el.querySelector('star-editor-link')).not.toBeNull();
    button('insertDateTime').click();
    await fixture.whenStable();
    expect(el.querySelector('star-editor-link')).toBeNull();
    expect(el.querySelector('star-editor-date-time')).not.toBeNull();
  });
});
