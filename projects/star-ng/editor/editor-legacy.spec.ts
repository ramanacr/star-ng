import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { StarEditor } from './editor';
import {
  STAR_EDITOR_SANITIZE_DEFAULTS,
  STAR_EDITOR_STYLES,
  starEditorSafeStyle,
  starEditorSanitize,
} from './editor-sanitize';

// Round trip of HTML from other editors (#294): loaded and saved without edits, the allowed
// inline styles stay. The expected HTML differs from the source only by the documented
// normalisations (lower case `name: value` pairs, no final `;`, `background` as
// `background-color`, no classes or attributes outside the allow-list, no `mso-` styles).

const TINYMCE = `<h2 style="text-align: center;">Quarterly report</h2>
<p style="font-family: 'courier new', courier, monospace; font-size: 14pt; line-height: 1.5;">Order <span style="color: #e03e2d;">12</span> and <span style="background-color: #fbeeb8;">invoice 7</span>, <span style="text-decoration: underline;">due</span>.</p>
<table style="border-collapse: collapse; width: 100%;" border="1"><colgroup><col style="width: 50%;"><col style="width: 50%;"></colgroup><tbody><tr><td style="width: 49.9%; border: 1px solid #000000;">City</td><td>Total</td></tr></tbody></table>`;

const CKEDITOR = `<p style="text-align:right"><span style="font-family:Georgia,serif"><span style="font-size:18px">Project plan</span></span></p>
<p><span style="color:#e74c3c">Late</span> <span style="background-color:#f1c40f">items</span></p>
<table border="1" cellpadding="1" cellspacing="1" style="width:500px"><tbody><tr><td>Order</td></tr></tbody></table>
<figure class="table"><table style="border-color:hsl(0, 0%, 60%);border-style:solid;"><tbody><tr><td style="border-color:hsl(0, 0%, 60%);border-style:solid;border-width:1px;">Invoice</td></tr></tbody></table></figure>
<p style="line-height:2"><span style="font-family:'Times New Roman', Times, serif;font-size:16px;">Text</span></p>`;

const WORD = `<p class=MsoNormal style='margin-bottom:0cm;line-height:107%'><span style='font-size:12.0pt;line-height:107%;font-family:"Calibri",sans-serif;mso-fareast-font-family:Calibri;color:#1F3864'>Invoice summary<o:p></o:p></span></p>
<p class=MsoNormal align=center style='text-align:center'><span style='background:yellow;mso-highlight:yellow'>Paid</span></p>
<table class=MsoTableGrid border=1 cellspacing=0 cellpadding=0 style='border-collapse:collapse;border:none'><tr><td width=200 valign=top style='width:150.0pt;border:solid windowtext 1.0pt;padding:0cm 5.4pt 0cm 5.4pt'><p class=MsoNormal>City</p></td></tr></table>`;

const clean = (html: string) => starEditorSanitize(html, document);

const TINYMCE_OUT = `<h2 style="text-align: center">Quarterly report</h2>
<p style="font-family: 'courier new', courier, monospace; font-size: 14pt; line-height: 1.5">Order <span style="color: #e03e2d">12</span> and <span style="background-color: #fbeeb8">invoice 7</span>, <span style="text-decoration: underline">due</span>.</p>
<table style="border-collapse: collapse; width: 100%" border="1"><colgroup><col style="width: 50%"><col style="width: 50%"></colgroup><tbody><tr><td style="width: 49.9%; border: 1px solid #000000">City</td><td>Total</td></tr></tbody></table>`;

const CKEDITOR_OUT = `<p style="text-align: right"><span style="font-family: georgia,serif"><span style="font-size: 18px">Project plan</span></span></p>
<p><span style="color: #e74c3c">Late</span> <span style="background-color: #f1c40f">items</span></p>
<table border="1" style="width: 500px"><tbody><tr><td>Order</td></tr></tbody></table>
<figure><table style="border-color: hsl(0, 0%, 60%); border-style: solid"><tbody><tr><td style="border-color: hsl(0, 0%, 60%); border-style: solid; border-width: 1px">Invoice</td></tr></tbody></table></figure>
<p style="line-height: 2"><span style="font-family: 'times new roman', times, serif; font-size: 16px">Text</span></p>`;

const WORD_OUT = `<p style="line-height: 107%"><span style="font-size: 12.0pt; line-height: 107%; font-family: &quot;calibri&quot;,sans-serif; color: #1f3864">Invoice summary</span></p>
<p class="star-text-center" style="text-align: center"><span style="background-color: yellow">Paid</span></p>
<table border="1" style="border-collapse: collapse; border: none"><tbody><tr><td style="width: 150.0pt; border: solid windowtext 1.0pt"><p>City</p></td></tr></tbody></table>`;

const SOURCES = [
  ['TinyMCE', TINYMCE, TINYMCE_OUT],
  ['CKEditor', CKEDITOR, CKEDITOR_OUT],
  ['Word', WORD, WORD_OUT],
] as const;

describe('starEditorSanitize: legacy HTML round trip', () => {
  for (const [name, source, expected] of SOURCES) {
    it(`keeps the inline styles of ${name} HTML, with the documented normalisations`, () => {
      const once = starEditorSanitize(source, document);
      expect(once).toBe(expected);
      // A second save changes nothing.
      expect(starEditorSanitize(once, document)).toBe(once);
    });
  }

  it('keeps the unit of a font size', () => {
    for (const size of ['11pt', '14px', '1.2em', '0.9rem', '120%', 'large'])
      expect(starEditorSafeStyle(`font-size: ${size}`)).toBe(`font-size: ${size}`);
  });

  it('checks the values of the legacy styles', () => {
    expect(starEditorSafeStyle('font-family: url(https://example.com/x)')).toBe('');
    expect(starEditorSafeStyle('font-family: a{b}')).toBe('');
    expect(starEditorSafeStyle('font-family: "a\\" b"')).toBe('');
    expect(starEditorSafeStyle('font-family: expression(alert(1))')).toBe('');
    expect(starEditorSafeStyle('line-height: 99')).toBe('');
    expect(starEditorSafeStyle('line-height: 5000px')).toBe('');
    expect(starEditorSafeStyle('text-decoration: blink')).toBe('');
    expect(starEditorSafeStyle('border: 1px solid url(x)')).toBe('');
    expect(starEditorSafeStyle('border: 1px solid red red red')).toBe('');
    expect(starEditorSafeStyle('border-color: var(--evil)')).toBe('');
    expect(starEditorSafeStyle('background: url(https://example.com/x.png)')).toBe('');
    expect(starEditorSafeStyle('border-collapse: inherit')).toBe('');
  });

  it('keeps borders only on tables and cells', () => {
    expect(clean('<p style="border: 1px solid red; color: red">a</p>')).toBe(
      '<p style="color: red">a</p>',
    );
    expect(
      clean('<table style="border: 1px solid red"><tbody><tr><td>a</td></tr></tbody></table>'),
    ).toBe('<table style="border: 1px solid red"><tbody><tr><td>a</td></tr></tbody></table>');
    expect(clean('<p border="1">a</p>')).toBe('<p>a</p>');
    expect(clean('<table border="x"><tbody><tr><td>a</td></tr></tbody></table>')).toBe(
      '<table><tbody><tr><td>a</td></tr></tbody></table>',
    );
  });

  it('limits the styles to the styles list of the config', () => {
    expect(STAR_EDITOR_STYLES).toContain('font-family');
    const config = { ...STAR_EDITOR_SANITIZE_DEFAULTS, styles: ['color'] };
    expect(
      starEditorSanitize(
        '<p style="color: red; font-family: arial; line-height: 2">a</p>',
        document,
        config,
      ),
    ).toBe('<p style="color: red">a</p>');
  });
});

@Component({
  imports: [StarEditor],
  template: `<star-editor [(value)]="html" ariaLabel="Notes" />`,
})
class LegacyHost {
  readonly html = signal('');
}

describe('StarEditor: legacy HTML round trip', () => {
  for (const [name, source, expected] of SOURCES) {
    it(`saves ${name} HTML that the user did not change with its inline styles`, async () => {
      const fixture = TestBed.createComponent(LegacyHost);
      fixture.componentInstance.html.set(source);
      await fixture.whenStable();
      const area = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>(
        '.star-editor__area',
      )!;
      // An input event without a change stores the area as it is.
      area.dispatchEvent(new Event('input'));
      await fixture.whenStable();
      expect(fixture.componentInstance.html()).toBe(expected);
    });
  }
});
