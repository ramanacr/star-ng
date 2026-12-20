import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AbstractControl, Validators } from '@angular/forms';
import { StarEditor } from './editor';
import { starEditorHasContent } from './editor-dom';
import {
  STAR_EDITOR_DEFAULT_STYLES,
  STAR_EDITOR_SANITIZE_DEFAULTS,
  STAR_EDITOR_STYLES,
  starEditorSafeStyle,
  starEditorSanitize,
} from './editor-sanitize';

// #329 (a body of only media is content), #330 (percent widths of tables) and #331
// (`list-style-type` and `float` styles).

const IMAGE = '<p><img src="data:image/png;base64,iVBORw0KGgo="></p>';
const TABLE = '<table><tbody><tr><td><br></td></tr></tbody></table>';
const RULE = '<hr>';
const EMBED =
  '<div class="star-editor-embed" contenteditable="false"><iframe sandbox="allow-scripts allow-popups allow-presentation" loading="lazy" referrerpolicy="no-referrer" src="https://player.vimeo.com/video/1" title="Demo" allowfullscreen=""></iframe></div>';

@Component({
  imports: [StarEditor],
  template: `<star-editor
    [(value)]="html"
    [sanitize]="config"
    [format]="format()"
    ariaLabel="Notes"
  />`,
})
class Host {
  readonly html = signal('');
  readonly format = signal<'html' | 'text'>('html');
  readonly config = { ...STAR_EDITOR_SANITIZE_DEFAULTS, embedHosts: ['player.vimeo.com'] };
}

/** Sets the model, lets the user edit (an input event), and returns the model afterwards. */
async function edit(
  source: string,
  options: { format?: 'html' | 'text'; hosts?: string[]; dom?: string } = {},
): Promise<string> {
  const fixture = TestBed.createComponent(Host);
  if (options.format) fixture.componentInstance.format.set(options.format);
  if (options.hosts)
    (fixture.componentInstance as { config: unknown }).config = {
      ...STAR_EDITOR_SANITIZE_DEFAULTS,
      embedHosts: options.hosts,
    };
  fixture.componentInstance.html.set(source);
  await fixture.whenStable();
  const area = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>(
    '.star-editor__area',
  )!;
  if (options.dom !== undefined) area.innerHTML = options.dom;
  area.dispatchEvent(new Event('input'));
  await fixture.whenStable();
  return fixture.componentInstance.html();
}

describe('StarEditor commit: bodies without text (#329)', () => {
  it('keeps an image-only body', async () => {
    expect(await edit(IMAGE)).toBe(IMAGE);
  });

  it('keeps a table-only body', async () => {
    expect(await edit(TABLE)).toContain('<table');
  });

  it('keeps an hr-only body', async () => {
    expect(await edit(RULE)).toBe(RULE);
  });

  it('keeps an embed-only body', async () => {
    const value = await edit(EMBED);
    expect(value).toContain('<iframe');
    expect(value).toContain('https://player.vimeo.com/video/1');
  });

  it('gives an empty string for a body of only a br or zero-width spaces', async () => {
    expect(await edit('<p><br></p>')).toBe('');
    expect(await edit('<p>\u200b\u200b</p>')).toBe('');
    expect(await edit('<p>  </p>')).toBe('');
  });

  it('gives an empty string when the sanitizer drops the only media (disallowed embed host)', async () => {
    expect(await edit(EMBED, { hosts: ['example.org'] })).toBe('');
  });

  it('gives an empty string in text mode for a table or hr without text', async () => {
    expect(await edit('', { format: 'text', dom: TABLE })).toBe('');
    expect(await edit('', { format: 'text', dom: RULE })).toBe('');
    expect(await edit('', { format: 'text', dom: '<p>a</p>' })).toBe('a');
  });

  it('passes required for a media-only body and fails it for an empty body', async () => {
    const required = (value: string) => Validators.required({ value } as AbstractControl);
    expect(required(await edit(IMAGE))).toBeNull();
    expect(required(await edit('<p><br></p>'))).toEqual({ required: true });
  });

  it('keeps a body with text', async () => {
    expect(await edit('<p>a</p>')).toBe('<p>a</p>');
  });
});

describe('starEditorHasContent', () => {
  const has = (html: string) => {
    const el = document.createElement('div');
    el.innerHTML = html;
    return starEditorHasContent(el);
  };

  it('is true for text and for media, false for nothing', () => {
    expect(has('<p>a</p>')).toBe(true);
    expect(has('<p><img src="a.png"></p>')).toBe(true);
    expect(has('<table></table>')).toBe(true);
    expect(has('<hr>')).toBe(true);
    expect(has('<iframe></iframe>')).toBe(true);
    expect(has('')).toBe(false);
    expect(has('<p><br></p>')).toBe(false);
    expect(has('<p>\u200b</p>')).toBe(false);
  });
});

describe('sanitizer width attribute by tag (#330)', () => {
  const config = {
    ...STAR_EDITOR_SANITIZE_DEFAULTS,
    attributes: {
      ...STAR_EDITOR_SANITIZE_DEFAULTS.attributes,
      table: ['width'],
      td: ['width'],
      th: ['width'],
      col: ['width'],
      img: ['src', 'width'],
    },
  };
  const run = (html: string) => starEditorSanitize(html, document, config);
  const cell = (tag: string, width: string) =>
    tag === 'table'
      ? `<table width="${width}"><tbody><tr><td>a</td></tr></tbody></table>`
      : tag === 'col'
        ? `<table><colgroup><col width="${width}"></colgroup><tbody><tr><td>a</td></tr></tbody></table>`
        : `<table><tbody><tr><${tag} width="${width}">a</${tag}></tr></tbody></table>`;

  for (const tag of ['table', 'td', 'th', 'col']) {
    it(`keeps pixels and percentages up to 100 on ${tag}`, () => {
      for (const width of ['100%', '50%', '5%', '300', '1200'])
        expect(run(cell(tag, width))).toContain(`width="${width}"`);
    });

    it(`drops other widths on ${tag}`, () => {
      for (const width of ['150%', '100em', 'abc', '%', '12345', '-5%'])
        expect(run(cell(tag, width))).not.toContain('width=');
    });
  }

  it('keeps pixels only on img', () => {
    expect(run('<img src="a.png" width="120">')).toContain('width="120"');
    expect(run('<img src="a.png" width="50%">')).not.toContain('width=');
    expect(run('<img src="a.png" width="abc">')).not.toContain('width=');
  });

  it('still needs the allow-list', () => {
    expect(clean('<table width="100%"><tbody><tr><td>a</td></tr></tbody></table>')).not.toContain(
      'width=',
    );
  });
});

function clean(html: string): string {
  return starEditorSanitize(html, document);
}

describe('list-style-type and float styles (#331)', () => {
  const optIn = {
    ...STAR_EDITOR_SANITIZE_DEFAULTS,
    styles: [...STAR_EDITOR_DEFAULT_STYLES, 'list-style-type', 'float'],
  };

  it('keeps the listed values when the names are allow-listed', () => {
    for (const value of [
      'disc',
      'circle',
      'square',
      'decimal',
      'decimal-leading-zero',
      'lower-alpha',
      'upper-alpha',
      'lower-roman',
      'upper-roman',
      'lower-greek',
      'none',
    ])
      expect(
        starEditorSanitize(
          `<ol style="list-style-type: ${value}"><li>a</li></ol>`,
          document,
          optIn,
        ),
      ).toBe(`<ol style="list-style-type: ${value}"><li>a</li></ol>`);
    for (const value of ['left', 'right', 'none'])
      expect(starEditorSafeStyle(`float: ${value}`, 'img', optIn.styles)).toBe(`float: ${value}`);
  });

  it('matches case-insensitively and trims', () => {
    expect(starEditorSafeStyle('list-style-type:  Lower-Alpha ', 'ol', optIn.styles)).toBe(
      'list-style-type: lower-alpha',
    );
    expect(starEditorSafeStyle('FLOAT: Right', 'img', optIn.styles)).toBe('float: right');
  });

  it('drops other values', () => {
    for (const value of ['inherit', 'armenian', 'url(x)', 'disc disc', '"x"', ''])
      expect(starEditorSafeStyle(`list-style-type: ${value}`, 'ol', optIn.styles)).toBe('');
    for (const value of ['inline-start', 'both', 'left !x', 'var(--x)', ''])
      expect(starEditorSafeStyle(`float: ${value}`, 'img', optIn.styles)).toBe('');
  });

  it('drops both without allow-listing, and the defaults stay unchanged', () => {
    expect(clean('<ol style="list-style-type: lower-alpha"><li>a</li></ol>')).toBe(
      '<ol><li>a</li></ol>',
    );
    expect(starEditorSafeStyle('float: left', 'img')).toBe('');
    expect(STAR_EDITOR_DEFAULT_STYLES).not.toContain('list-style-type');
    expect(STAR_EDITOR_DEFAULT_STYLES).not.toContain('float');
    expect(STAR_EDITOR_STYLES).toContain('list-style-type');
    expect(STAR_EDITOR_STYLES).toContain('float');
  });
});
