import { ChangeDetectionStrategy, Component, signal, ViewEncapsulation } from '@angular/core';
import { StarButton } from '@star-ng/ui/button';
import {
  STAR_EDITOR_FONT_FAMILIES,
  STAR_EDITOR_FULL_TOOLBAR,
  STAR_EDITOR_SANITIZE_DEFAULTS,
  StarEditor,
  StarEditorFontFamily,
  StarEditorSanitizeConfig,
  StarEditorSelectionChange,
  StarEditorToolbarItem,
  StarEditorToolbarTemplate,
  StarEditorUpload,
} from '@star-ng/ui/editor';
import { DOCS, DocsRow } from '../shared/docs';

@Component({
  encapsulation: ViewEncapsulation.None,
  styleUrl: './editor.page.scss',
  selector: 'docs-editor-page',
  imports: [DOCS, StarButton, StarEditor, StarEditorToolbarTemplate],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <docs-page
      heading="Editor"
      lead="A rich text field: an editable area with a formatting toolbar. The value is an HTML string."
      importFrom="import { StarEditor } from '@star-ng/ui/editor';"
    >
      <docs-example
        heading="Toolbar and value"
        source="editor/basic"
        [script]="basicScript"
        note="The toolbar has bold, italic, underline, heading, bulleted list, numbered list, clear formatting and link. The value is the HTML of the editing area. It is an empty string when the area has no text. The keyboard shortcuts of the browser also work in the area (for example Ctrl+B for bold). The bold, italic, underline and list buttons show aria-pressed for the text at the caret."
      >
        <div class="docs-stack">
          <star-editor
            [(value)]="note"
            ariaLabel="Delivery note"
            placeholder="Write the delivery note"
          />
          <pre class="docs-output" role="group" aria-label="Value of the editor">{{ note() }}</pre>
        </div>
      </docs-example>

      <docs-example
        heading="Change and selection events"
        source="editor/events"
        [script]="eventsScript"
        note="textChange emits after the user changed the content, with the sanitized HTML and the plain text; a value that you write does not emit. selectionChange emits the text offset, the length and the text of the selection when it moves in the area, and null when it leaves the area. PrimeNG onTextChange and onSelectionChange."
      >
        <div class="docs-stack">
          <star-editor
            [(value)]="eventsNote"
            ariaLabel="Order note"
            (textChange)="lastText.set($event.text)"
            (selectionChange)="selection.set($event)"
          />
          <p class="docs-output" role="status">
            Text: {{ lastText() || '(no change yet)' }}. Selection:
            {{
              selection()
                ? 'from ' + selection()!.index + ', ' + selection()!.length + ' characters'
                : 'outside the editor'
            }}.
          </p>
        </div>
      </docs-example>

      <docs-example
        heading="Full toolbar"
        source="editor/full-toolbar"
        [script]="fullScript"
        note="toolbar lists the commands in order; '|' starts a new group. STAR_EDITOR_FULL_TOOLBAR has every command: undo and redo, text style (paragraph, heading 1 to 3), font size, bold, italic, underline, strikethrough, subscript, superscript, inline code, text color and highlight (palette colors from the theme tokens, no color, or a custom color), font, bulleted, numbered and checklist lists, decrease and increase indent, quote, alignment to the start, the center and the end and justify (logical: the start is on the right in right-to-left), link, image, embed, table, horizontal line, special character, anchor, date and time, clear formatting, find and replace, HTML source, show blocks, preview, full screen, shortcuts and the accessibility check. Groups that do not fit in the width go into the More actions panel at the end of the toolbar."
      >
        <div class="docs-stack">
          <star-editor
            [(value)]="report"
            [toolbar]="fullToolbar"
            ariaLabel="Product announcement"
          />
          <pre class="docs-output" role="group" aria-label="Value of the full editor">{{
            report()
          }}</pre>
        </div>
      </docs-example>

      <docs-example
        heading="Lists, checklists and nesting"
        source="editor/lists"
        [script]="listsScript"
        note="The list buttons turn the selected paragraphs into items, change the kind of a list, or turn the items back into paragraphs. In a list item, Tab nests the item under the item before it and Shift+Tab takes it out one level; when the item cannot move, Tab leaves the area as usual. A checklist is a bulleted list with the class star-checklist and data-checked on each item: click the box or press Ctrl+Enter to check an item. Outside lists, the indent buttons indent the paragraph in steps."
      >
        <div class="docs-stack">
          <star-editor [(value)]="plan" [toolbar]="listToolbar" ariaLabel="Launch plan" />
        </div>
      </docs-example>

      <docs-example
        heading="Images and embeds"
        source="editor/media"
        [script]="mediaScript"
        note="The image button opens a panel: an image address or an image file, the alternative text (required, or check Decorative image), a caption (the image then goes in a figure with a figcaption) and a width. With an image selected, the button edits it. Click an image to select it: drag the handle at its corner to resize it, or Tab to the handle (a slider of the width) and use the arrow keys (Shift for bigger steps, Home and End). upload stores a chosen file and gives back its address; without it, the file goes into the HTML as a data: address. The embed button embeds a video or page whose player is on the embedHosts of the sanitize allow-list (empty by default, so no embeds); a known video page (YouTube, Vimeo) becomes its player. The frame needs a title and gets a sandbox."
      >
        <div class="docs-stack">
          <star-editor
            [(value)]="media"
            [toolbar]="mediaToolbar"
            [upload]="upload"
            [sanitize]="embedRules"
            ariaLabel="Release with images"
          />
        </div>
      </docs-example>

      <docs-example
        heading="Tables"
        source="editor/tables"
        [script]="tablesScript"
        note="The table button inserts a table: rows, columns and a header row (a thead row of th scope=col cells), or pick the size from the grid with a pointer. In a table, the button opens the table properties: borders (all, lines between rows, none) and alignment. Tab and Shift+Tab move between cells (at the last cell Tab leaves the area). Right click a cell, or press Shift+F10 or the context menu key, for the table menu: insert rows and columns, merge with the next cell or the cell below, split a merged cell, toggle the header row, properties, and delete. Drag the end edge of a cell, or press Alt+Shift+Arrow Left or Right in a cell, to resize its column."
      >
        <div class="docs-stack">
          <star-editor [(value)]="tables" [toolbar]="tableToolbar" ariaLabel="Price table" />
        </div>
      </docs-example>

      <docs-example
        heading="Find, counts, full screen and shortcuts"
        source="editor/productivity"
        [script]="productivityScript"
        note="Ctrl+F opens find and Ctrl+H find and replace (or the find button): match case and whole words only, Enter and Shift+Enter go to the next and the previous match, and the status says which match of how many. The matches show with the CSS Custom Highlight API where the browser has it. showCount shows the words and the characters under the area. The full screen button shows the editor over the whole window; Escape leaves. The keyboard button opens the list of shortcuts. markdownShortcuts turns on the input rules: # , ## and ### at the start of a paragraph make headings, > a quote, - or * a bulleted list, 1. a numbered list, [] a checklist, and **text** bold text."
      >
        <div class="docs-stack">
          <star-editor
            [(value)]="notes"
            [toolbar]="productivityToolbar"
            showCount
            markdownShortcuts
            ariaLabel="Release notes"
          />
        </div>
      </docs-example>

      <docs-example
        heading="Accessibility check"
        source="editor/accessibility"
        [script]="auditScript"
        note='The accessibility button checks the content: images without alternative text, links without text, skipped heading levels (the content may start at heading 2), tables without header cells and custom text colors with a contrast under 4.5:1. Go to selects the element in the area. Fix repairs it: the image becomes decorative (alt=""; give it a real description with the image button), the empty link goes, the heading gets the right level, the first row becomes a header row, the low contrast color goes. The list updates while you edit.'
      >
        <div class="docs-stack">
          <star-editor
            [(value)]="audited"
            [toolbar]="auditToolbar"
            ariaLabel="Checked announcement"
          />
        </div>
      </docs-example>

      <docs-example
        heading="HTML source view"
        source="editor/source"
        [script]="sourceScript"
        note="The source button switches the area to the HTML of the value, one block per line, and back. A pause in typing (300 ms) reads the source back: the sanitizer runs, legacy tags (font, center, strike, align) become current markup, and the value changes. A message under the source names an element that is not closed, and says when markup was removed or changed. In the source view only the source button works."
      >
        <div class="docs-stack">
          <star-editor
            [(value)]="sourceValue"
            [toolbar]="sourceToolbar"
            ariaLabel="Release source"
          />
          <pre class="docs-output" role="group" aria-label="Value of the source editor">{{
            sourceValue()
          }}</pre>
        </div>
      </docs-example>

      <docs-example
        heading="Own toolbar list"
        source="editor/own-toolbar"
        [script]="ownScript"
        note="Any list of command names works, for example a short toolbar for comments."
      >
        <div class="docs-stack">
          <star-editor [toolbar]="shortToolbar" ariaLabel="Short comment" minHeight="4rem" />
        </div>
      </docs-example>

      <docs-example
        heading="Plain text and a length limit"
        source="editor/text-limit"
        [script]="limitScript"
        note="With format text, the value is plain text: one line per paragraph, no markup. maxLength counts the characters of text (line breaks do not count). Typing stops at the limit. The counter under the area describes it, and a live message gives the characters left near the end. A signal form field with a maxLength rule sets it too."
      >
        <div class="docs-stack">
          <star-editor
            [(value)]="summary"
            format="text"
            [maxLength]="120"
            ariaLabel="Delivery summary"
          />
          <pre class="docs-output" role="group" aria-label="Value of the text editor">{{
            summary()
          }}</pre>
        </div>
      </docs-example>

      <docs-example
        heading="Paste as plain text"
        source="editor/paste"
        note="By default, pasted HTML is cleaned and sanitized before it goes in. The cleanup (after the paste cleaner of Aurora RTE) keeps the structure of a copy from Microsoft Word, Google Docs or a web page (headings, paragraphs, lists, tables, links, bold, italic, underline, strikethrough, subscript, superscript) and drops its look: fonts, sizes, black text, white backgrounds, classes and Office markup. Word list paragraphs become real lists, with their levels. Ctrl+Shift+V pastes plain text once; with pasteAsText, every paste inserts only the plain text. Copy formatted text from another page and paste it in both editors."
      >
        <div class="docs-stack">
          <star-editor ariaLabel="Pasted with formats" minHeight="4rem" />
          <star-editor pasteAsText ariaLabel="Pasted as plain text" minHeight="4rem" />
        </div>
      </docs-example>

      <docs-example
        heading="Own sanitizer allow-list"
        source="editor/allow-list"
        [script]="allowListScript"
        note="sanitize sets the allow-list: the elements that stay (other elements are unwrapped and keep their text), the attributes per element ('*' for every element), the URL protocols of links and images, and the hosts of embeds. Spread STAR_EDITOR_SANITIZE_DEFAULTS to start from the default list. Only the content classes that the editor writes (star-text-center, star-text-end, star-text-justify, star-checklist, star-editor-embed, star-editor-table and its --rows, --borderless, --center and --end look classes) stay, plus the classes that classes lists. Every address attribute that the list allows (href, src, cite, srcset and others) needs an allowed protocol; a protocol-relative address (//host) counts as https:, and ping never stays. This editor allows no images and only https: links. Script, style, SVG and form elements, event handlers and javascript:, vbscript: and data: addresses (except data: images) never pass, whatever the list says."
      >
        <div class="docs-stack">
          <star-editor
            [(value)]="strict"
            [sanitize]="strictRules"
            ariaLabel="Strict announcement"
          />
          <pre class="docs-output" role="group" aria-label="Value of the strict editor">{{
            strict()
          }}</pre>
        </div>
      </docs-example>

      <docs-example
        heading="Own toolbar template"
        source="editor/toolbar-slot"
        note="ng-template starEditorToolbar replaces the toolbar. Its context has exec(command, value?), isActive(command) and disabled. Give the container role toolbar and a name, and stop mousedown on the buttons so the text keeps its selection."
      >
        <div class="docs-stack">
          <star-editor ariaLabel="Release note" minHeight="4rem">
            <ng-template
              starEditorToolbar
              let-exec="exec"
              let-isActive="isActive"
              let-disabled="disabled"
            >
              <div
                class="star-toolbar star-editor__toolbar"
                role="toolbar"
                aria-label="Release note tools"
              >
                <button
                  type="button"
                  class="star-btn star-btn--ghost star-btn--sm"
                  [attr.aria-pressed]="isActive('bold')"
                  [disabled]="disabled"
                  (mousedown)="$event.preventDefault()"
                  (click)="exec('bold')"
                >
                  Bold
                </button>
                <button
                  type="button"
                  class="star-btn star-btn--ghost star-btn--sm"
                  [attr.aria-pressed]="isActive('code')"
                  [disabled]="disabled"
                  (mousedown)="$event.preventDefault()"
                  (click)="exec('code')"
                >
                  Code
                </button>
              </div>
            </ng-template>
          </star-editor>
        </div>
      </docs-example>

      <docs-example
        heading="Placeholder and height"
        source="editor/size"
        [script]="sizeScript"
        note="placeholder shows while the area is empty. minHeight is a CSS length for the smallest height of the area. The area grows with its content."
      >
        <div class="docs-stack">
          <star-editor
            [(value)]="comment"
            ariaLabel="Order comment"
            placeholder="Add a comment"
            minHeight="4rem"
          />
        </div>
      </docs-example>

      <docs-example
        heading="Disabled and read-only"
        source="editor/states"
        [script]="statesScript"
        note="disabled and readonly make the area not editable and turn off every toolbar control (buttons and the text style select). A disabled area also leaves the tab order. A read-only area keeps its focus, so a user can select and copy the text."
      >
        <div class="docs-stack">
          <star-editor [value]="saved()" ariaLabel="Saved note" readonly />
          <star-editor [value]="saved()" ariaLabel="Locked note" disabled />
        </div>
      </docs-example>

      <docs-example
        heading="Insert from outside and close panels"
        source="editor/insert"
        [script]="insertScript"
        note="insertText and insertHtml insert at the caret or replace the selection. When a button outside the editor has the focus, the insert goes where the caret was when the focus left the area, and at the end when the area never had the focus; the focus stays on the button. HTML goes through the sanitizer. Each insert is one undo step (Ctrl+Z in the area) and emits textChange. A disabled or read-only editor ignores both. focus() moves the focus back to the area, with the caret where it was. closePanels() closes every open panel and popup of the editor (colors, link, image, table, find, More actions) without applying it, and the value does not change; call it when the app hides the editor, for example when it closes a dialog. The editor also closes its panels when it is destroyed or set to disabled or readonly. Open the text color panel, then press Close panels."
      >
        <div class="docs-stack">
          <div class="docs-row">
            @for (field of mailFields; track field) {
              <star-button variant="secondary" (pressed)="mailEditor.insertText(field)">{{
                field
              }}</star-button>
            }
            <star-button variant="secondary" (pressed)="mailEditor.insertHtml(signature)"
              >Signature</star-button
            >
            <star-button variant="secondary" (pressed)="mailEditor.focus()"
              >Back to the text</star-button
            >
            <star-button variant="secondary" (pressed)="mailEditor.closePanels()"
              >Close panels</star-button
            >
          </div>
          <star-editor
            #mailEditor
            [(value)]="mail"
            [toolbar]="mailToolbar"
            ariaLabel="Order confirmation e-mail"
          />
          <pre class="docs-output" role="group" aria-label="Value of the e-mail editor">{{
            mail()
          }}</pre>
        </div>
      </docs-example>

      <docs-example
        heading="Literal colors for e-mail"
        source="editor/literal-colors"
        [script]="literalScript"
        note="By default, a palette color goes into the value as a theme token, for example var(--star-accent), so it follows the theme where the StarNG CSS is loaded. With colorOutput set to 'literal', the editor writes the color that the token has at that moment (#rrggbb, rgb() or rgba()), and the value has no var(. Use 'literal' for HTML that leaves the app, such as e-mail (e-mail clients do not support CSS variables) or exported HTML. The color panel still shows the theme swatches. Alignment works the same way: by default it is stored as the classes star-text-center, star-text-end and star-text-justify, which need the StarNG CSS; with alignOutput set to 'style', the editor writes an inline text-align on the block (the end is right, or left in right-to-left text) and the value has no star-text- class. For e-mail or exported HTML, use both: colorOutput set to 'literal' and alignOutput set to 'style'. Select a word and pick a text color or a highlight."
      >
        <div class="docs-stack">
          <star-editor
            [(value)]="newsletter"
            [toolbar]="colorToolbar"
            colorOutput="literal"
            ariaLabel="Newsletter text"
          />
          <pre class="docs-output" role="group" aria-label="Value with literal colors">{{
            newsletter()
          }}</pre>
        </div>
      </docs-example>

      <docs-example
        heading="Fonts"
        source="editor/fonts"
        [script]="fontsScript"
        note='fontFamily in toolbar adds the font select (it is in STAR_EDITOR_FULL_TOOLBAR as a group of its own after the colors, so that bold and italic stay in view in a medium-width editor; the select has a fixed width and long font names end with an ellipsis). It lists Default font, which removes the font, and the fontFamilies: a label and a CSS font-family list each (default STAR_EDITOR_FONT_FAMILIES: the system font, sans serif, serif, monospace and common web-safe fonts). Select text and pick a font, or pick one at the caret for the next text you type. The select shows the font at the caret, also a font of the value that is not in the list. The font goes into the value as style="font-family: …" on a span, in lower case. Like the text style select, it is one stop of the toolbar: the arrow keys move to it, Arrow Up and Arrow Down choose a font.'
      >
        <div class="docs-stack">
          <star-editor
            [(value)]="fonts"
            [toolbar]="fontToolbar"
            [fontFamilies]="fontList"
            ariaLabel="Newsletter heading"
          />
          <pre class="docs-output" role="group" aria-label="Value with fonts">{{ fonts() }}</pre>
        </div>
      </docs-example>

      <docs-example
        heading="Menu bar"
        source="editor/menubar"
        [script]="menubarScript"
        note="menubar shows a menu bar above the toolbar (default false). true gives the menus Edit, View, Insert, Format, Table and Tools, with every command of the editor, also those that are not in the toolbar, and the shortcut of each command; a list of StarEditorMenu sets your own menus. Text style, font and font size are submenus of their options; the Table menu has the cell commands of the table at the caret. Commands that cannot run now are off. It is a WAI-ARIA menu bar: press F10 or Alt+F9 in the area to move to it, the arrow keys to move between the menus and the items, and Escape to go back to the text."
      >
        <div class="docs-stack">
          <star-editor
            [(value)]="manual"
            [toolbar]="menubarToolbar"
            menubar
            ariaLabel="User guide"
          />
        </div>
      </docs-example>

      <docs-example
        heading="Special characters, anchors, date, show blocks and preview"
        source="editor/insert-tools"
        [script]="insertToolsScript"
        note="charmap opens a panel of special characters: search by a character, an English word (euro, e acute) or a code point (20AC), or pick a group (punctuation, currency, math, arrows, Latin accents, Greek); the arrow keys move between the characters and the recent ones show first. anchor inserts a named anchor (an a element with an id) at the caret or around the selected text, and edits or removes the anchor at the caret; the link form then suggests #name addresses. insertDateTime offers the date and the time of now in the formats of the locale (LOCALE_ID), inserted as text. showBlocks outlines the blocks of the area with their tag names; it is a view state, not in the value. preview shows the sanitized value in a dialog, without the editing area. Each panel closes with Escape, and closePanels() closes them too."
      >
        <div class="docs-stack">
          <star-editor [(value)]="guide" [toolbar]="insertToolbar" ariaLabel="Help page" />
          <pre class="docs-output" role="group" aria-label="Value of the help page">{{
            guide()
          }}</pre>
        </div>
      </docs-example>

      <docs-example
        heading="HTML from another editor"
        source="editor/legacy"
        [script]="legacyScript"
        note="HTML that another editor wrote (TinyMCE, CKEditor, Word) keeps its inline styles when the user edits it: font-family, font-size (with its unit: px, pt, em, rem or %), line-height, text-align, text-decoration, color, background-color, and on tables and cells width, height, border, border-color, border-style, border-width and border-collapse. Each value is checked, and the styles list of the sanitize option chooses the properties (default STAR_EDITOR_DEFAULT_STYLES, from the known STAR_EDITOR_STYLES, which also has padding, margin, font-weight and other layout properties to opt in). The font size select maps a size to the editor steps only when the user picks one. Type in the area: the value keeps the styles, written in the normalised form that the section What the editor does with HTML lists."
      >
        <div class="docs-stack">
          <star-editor [(value)]="legacy" ariaLabel="Imported page" />
          <pre class="docs-output" role="group" aria-label="Value of the imported page">{{
            legacy()
          }}</pre>
        </div>
      </docs-example>

      <docs-example
        heading="HTML that is sanitized"
        source="editor/sanitize"
        [script]="sanitizeScript"
        note="This value has a script element, an event handler, a style that is not allowed (position) next to an allowed one (color) and a javascript: link. The area shows the sanitized HTML: no script, no handler, only the color, and the link has no address. The value of the model is not changed until the user edits the area: then the model gets the sanitized HTML of the area. Type in the area and look at the value below."
      >
        <div class="docs-stack">
          <star-editor [(value)]="unsafe" ariaLabel="Sanitized content" />
          <pre class="docs-output" aria-label="Value after sanitizing">{{ unsafe() }}</pre>
        </div>
      </docs-example>

      <docs-api
        [of]="['StarEditor', 'StarEditorToolbarTemplate']"
        [slots]="slots"
        [cssVars]="cssVars"
        [keyboard]="keyboard"
      />

      <h2>What the editor does with HTML</h2>
      <p>
        The editor sanitizes HTML with its own allow-list sanitizer (the rules of Aurora RTE) in two
        places:
      </p>
      <ol>
        <li>
          <strong>Value to area.</strong> When the value changes from outside, the editor parses the
          value in an inert template (no script runs, no image loads), keeps only the allowed
          elements and attributes and sets the result as the <code>innerHTML</code> of the area.
          Script, style, iframe, object, SVG and form elements go with their content; unknown
          elements are unwrapped (their text stays); event handler attributes such as
          <code>onclick</code> go, and so do <code>id</code> and <code>name</code>, except a plain
          anchor name on a link (a letter, then letters, digits, <code>-</code> and <code>_</code>,
          not starting with <code>star-</code>); a link or image address needs an allowed protocol
          (<code>javascript:</code>, <code>vbscript:</code> and <code>data:</code> never pass,
          except a <code>data:</code> image); only known style properties with safe values stay (see
          the list below). Legacy <code>&lt;font&gt;</code>, <code>&lt;center&gt;</code>,
          <code>&lt;strike&gt;</code> and <code>align</code> become current markup. A link that
          opens a new tab gets <code>rel="noopener noreferrer"</code>.
        </li>
        <li>
          <strong>Area to value.</strong> After each edit (typing, a toolbar command, or a paste)
          the editor reads the <code>innerHTML</code> of the area, sanitizes it and stores the
          result in the model. The area itself is not rewritten, so the area can show something that
          the stored value does not contain (for example a style that the browser added during a
          paste).
        </li>
      </ol>
      <p>
        The style properties that stay by default (<code>STAR_EDITOR_DEFAULT_STYLES</code>, the
        default of the <code>styles</code> list of <code>sanitize</code>), each with a check of its
        value: <code>color</code> and <code>background-color</code> (hex, <code>rgb()</code>,
        <code>hsl()</code>, a color name or a <code>var(--star-…)</code> token),
        <code>font-family</code> (a list of plain or quoted names), <code>font-size</code> (a size
        name, or px, pt, em, rem or % up to a maximum, in its own unit),
        <code>line-height</code> (<code>normal</code>, a number up to 10 or a length),
        <code>text-align</code>, <code>text-decoration</code> (underline, line-through or none),
        <code>margin-inline-start</code> (the indentation), <code>width</code> and
        <code>height</code> (images, tables, cells, columns and embeds), and <code>border</code>,
        <code>border-color</code>, <code>border-style</code>, <code>border-width</code> and
        <code>border-collapse</code> (tables and cells). A table may keep its
        <code>border</code> attribute.
      </p>
      <p>
        The sanitizer also knows these properties, which stay only when the
        <code>styles</code> list names them (all known properties are in
        <code>STAR_EDITOR_STYLES</code>), for example HTML of e-mail templates:
        <code>padding</code> and <code>margin</code> (one to four lengths with a unit: px, pt, em,
        rem or %, up to a maximum, or <code>0</code>; <code>auto</code> for a margin) and their
        sides <code>padding-top</code>, <code>padding-right</code>, <code>padding-bottom</code>,
        <code>padding-left</code>, <code>margin-top</code>, <code>margin-right</code>,
        <code>margin-bottom</code> and <code>margin-left</code>; <code>font-weight</code> (normal,
        bold, bolder, lighter, 100 to 900); <code>font-style</code> (normal, italic, oblique);
        <code>vertical-align</code> (baseline, top, middle, bottom, text-top, text-bottom, sub,
        super); <code>display</code> (block, inline, inline-block, table, table-row, table-cell; not
        none, which would hide text from the user); <code>max-width</code> (a length or none);
        <code>list-style-type</code> (disc, circle, square, decimal, decimal-leading-zero,
        lower-alpha, upper-alpha, lower-roman, upper-roman, lower-greek, none); and
        <code>float</code> (left, right, none). Every name in the <code>styles</code> list needs a
        built-in validator: a name that is not in <code>STAR_EDITOR_STYLES</code> has no effect. For
        example
        <code
          >sanitize = &#123; ...STAR_EDITOR_SANITIZE_DEFAULTS, styles:
          [...STAR_EDITOR_DEFAULT_STYLES, 'padding', 'margin', 'font-weight'] &#125;</code
        >.
      </p>
      <p>The sanitizer normalises HTML from another editor in these ways:</p>
      <ul>
        <li>
          A <code>style</code> attribute is written as <code>name: value</code> pairs in lower case,
          joined by <code>; </code>, without a final <code>;</code> and without
          <code>!important</code>. A value that fails its check goes, and so does every property
          that is not in the <code>styles</code> list (by default for example <code>margin</code>,
          <code>padding</code> and <code>font-weight</code>, and always the <code>mso-</code>
          properties of Word).
        </li>
        <li>
          A <code>background</code> that is only a color becomes <code>background-color</code>.
        </li>
        <li>
          <code>&lt;font&gt;</code> becomes a <code>&lt;span&gt;</code> with a color and a size,
          <code>&lt;center&gt;</code> a centered <code>&lt;div&gt;</code>,
          <code>&lt;strike&gt;</code> an <code>&lt;s&gt;</code>, and an <code>align</code>
          attribute an alignment class.
        </li>
        <li>
          Classes go, except the content classes of the editor and the <code>classes</code> of the
          allow-list. Attributes outside the allow-list go (for example <code>cellpadding</code>,
          <code>cellspacing</code> and <code>valign</code>).
        </li>
        <li>
          A <code>&lt;span&gt;</code> without attributes is unwrapped, as is every element that is
          not in the allow-list (for example the <code>&lt;o:p&gt;</code> of Word).
        </li>
      </ul>
      <p>
        The model value is not sanitized when your code sets it. It stays as you set it until the
        user edits the area. Sanitizing in the editor is a protection for the editing area. It is
        not a protection for the place where you use the value. Sanitize the HTML again on the
        server before you store it, and use a sanitizer when you show the value in another page.
        Note that <code>[innerHTML]</code> uses the Angular sanitizer, which removes every
        <code>style</code> attribute (colors, sizes and indentation are then lost; alignment and
        checklists are classes and stay). Never mark the value as trusted without a server check.
      </p>
      <p>
        The area is treated as empty when it has no text (the stored value is an empty string). A
        value that has only an image, an embed or a divider is therefore stored as an empty string.
      </p>
      <p>
        The link button opens a small form under the toolbar: an address field, "Open in a new tab",
        Apply, Remove link (for a link at the caret) and Cancel. Escape cancels. The form accepts
        <code>https://</code>, <code>http://</code>, <code>mailto:</code> and
        <code>tel:</code> addresses and addresses on the same site (<code>/path</code>,
        <code>#part</code>). A host name such as <code>example.com/orders</code> gets
        <code>https://</code>. Any other address (for example <code>javascript:</code>) shows an
        error and makes no link. A link that opens in a new tab gets
        <code>rel="noopener noreferrer"</code>.
      </p>

      <h2>What the editor does not do</h2>
      <p>
        The editor has no real-time collaboration or presence, no track changes or comment threads,
        and no document model or extension SDK.
        <strong>Need collaboration or track changes?</strong> Use
        <a href="https://github.com/ramanacr/aurora-rte">Aurora RTE</a>, the rich text editor that
        many features of this editor come from.
      </p>

      <h2>Technical notes</h2>
      <p>
        Bold, italic, underline, strikethrough and the text style use
        <code>document.execCommand</code>. Browsers still support it, but it is no longer developed,
        and the HTML that it makes can differ between browsers. The other commands change the DOM
        directly. The editor keeps its own undo history of every change.
      </p>
    </docs-page>
  `,
})
export class EditorPage {
  protected readonly note = signal('');
  protected readonly comment = signal('');
  protected readonly saved = signal('<p>Leave the parcel at the <b>loading dock</b>.</p>');
  protected readonly unsafe = signal(
    '<p onclick="alert(1)" style="color: var(--star-danger); position: fixed">Order <b>ORD-1042</b> <script>alert(1)</script><a href="javascript:alert(1)">open</a></p>',
  );

  protected readonly report = signal(
    '<h2>Release 4.2 is here</h2><p>The <b>new dashboard</b> ships today with <span style="color: var(--star-accent)">faster reports</span> and <span style="background-color: var(--star-warning-soft)">saved filters</span>. Read the <a href="https://example.com/release">release notes</a>.</p>',
  );
  protected readonly plan = signal(
    '<ul class="star-checklist"><li data-checked="true">Write the release notes</li><li data-checked="false">Update the screenshots<ul class="star-checklist"><li data-checked="false">Dashboard</li><li data-checked="false">Reports</li></ul></li><li data-checked="false">Send the announcement</li></ul>',
  );
  protected readonly strict = signal(
    '<p>See the <a href="http://example.com/beta">beta notes</a> and the <a href="https://example.com/release">release notes</a>.</p><img src="https://example.com/logo.png" alt="Logo">',
  );
  protected readonly strictRules: StarEditorSanitizeConfig = {
    ...STAR_EDITOR_SANITIZE_DEFAULTS,
    tags: STAR_EDITOR_SANITIZE_DEFAULTS.tags.filter((tag) => tag !== 'img' && tag !== 'figure'),
    protocols: ['https:'],
  };
  protected readonly allowListScript = `readonly strictRules: StarEditorSanitizeConfig = {
  ...STAR_EDITOR_SANITIZE_DEFAULTS,
  tags: STAR_EDITOR_SANITIZE_DEFAULTS.tags.filter((tag) => tag !== 'img' && tag !== 'figure'),
  protocols: ['https:'],
};`;
  protected readonly media = signal(
    '<p>The release brings a new dashboard.</p><figure><img src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==" alt="Preview of the new dashboard" width="240"><figcaption>The new dashboard</figcaption></figure>',
  );
  protected readonly mediaToolbar: readonly StarEditorToolbarItem[] = [
    'bold',
    'italic',
    '|',
    'image',
    'embed',
    'link',
  ];
  /** A stand-in for a real upload: a local address of the file for this page. */
  protected readonly upload: StarEditorUpload = async (file) => URL.createObjectURL(file);
  protected readonly embedRules: StarEditorSanitizeConfig = {
    ...STAR_EDITOR_SANITIZE_DEFAULTS,
    embedHosts: ['www.youtube-nocookie.com', 'player.vimeo.com'],
  };
  protected readonly mediaScript = `readonly mediaToolbar: readonly StarEditorToolbarItem[] = ['bold', 'italic', '|', 'image', 'embed', 'link'];
// Store the file (for example on your server) and give back its address.
readonly upload: StarEditorUpload = async (file) => uploadToServer(file);
readonly embedRules: StarEditorSanitizeConfig = {
  ...STAR_EDITOR_SANITIZE_DEFAULTS,
  embedHosts: ['www.youtube-nocookie.com', 'player.vimeo.com'],
};`;
  protected readonly sourceValue = signal(
    '<h2>Release 4.2</h2><p>The <b>new dashboard</b> ships today.</p><ul><li>Faster reports</li><li>Saved filters</li></ul>',
  );
  protected readonly sourceToolbar: readonly StarEditorToolbarItem[] = [
    'formatBlock',
    'bold',
    'italic',
    '|',
    'source',
  ];
  protected readonly sourceScript = `readonly sourceToolbar: readonly StarEditorToolbarItem[] = ['formatBlock', 'bold', 'italic', '|', 'source'];`;
  protected readonly tables = signal(
    '<p>Plans of the new release:</p><table class="star-editor-table"><thead><tr><th scope="col">Plan</th><th scope="col">Reports</th><th scope="col">Price</th></tr></thead><tbody><tr><td>Basic</td><td>10</td><td>9</td></tr><tr><td>Team</td><td>Unlimited</td><td>29</td></tr></tbody></table>',
  );
  protected readonly tableToolbar: readonly StarEditorToolbarItem[] = [
    'bold',
    'italic',
    '|',
    'table',
  ];
  protected readonly tablesScript = `readonly tableToolbar: readonly StarEditorToolbarItem[] = ['bold', 'italic', '|', 'table'];`;
  protected readonly notes = signal(
    '<p>The new plan ships today. The plan has faster reports and saved filters.</p><p>Try the plan for free.</p>',
  );
  protected readonly productivityToolbar: readonly StarEditorToolbarItem[] = [
    'bold',
    'italic',
    '|',
    'find',
    'fullScreen',
    'shortcuts',
  ];
  protected readonly productivityScript = `readonly productivityToolbar: readonly StarEditorToolbarItem[] = [
  'bold', 'italic', '|', 'find', 'fullScreen', 'shortcuts',
];
// <star-editor [toolbar]="productivityToolbar" showCount markdownShortcuts />`;
  protected readonly audited = signal(
    '<h3>Release 4.2</h3><p>The new dashboard ships today.</p><table class="star-editor-table"><tbody><tr><td>Plan</td><td>Price</td></tr><tr><td>Basic</td><td>9</td></tr></tbody></table>',
  );
  protected readonly auditToolbar: readonly StarEditorToolbarItem[] = [
    'formatBlock',
    'textColor',
    '|',
    'accessibility',
  ];
  protected readonly auditScript = `readonly auditToolbar: readonly StarEditorToolbarItem[] = ['formatBlock', 'textColor', '|', 'accessibility'];`;
  protected readonly listToolbar: readonly StarEditorToolbarItem[] = [
    'insertUnorderedList',
    'insertOrderedList',
    'checklist',
    '|',
    'outdent',
    'indent',
  ];
  protected readonly listsScript = `readonly plan = signal('<ul class="star-checklist"><li data-checked="true">Write the release notes</li>…</ul>');
readonly listToolbar: readonly StarEditorToolbarItem[] = [
  'insertUnorderedList', 'insertOrderedList', 'checklist', '|', 'outdent', 'indent',
];`;
  protected readonly fullToolbar = STAR_EDITOR_FULL_TOOLBAR;
  protected readonly shortToolbar: readonly StarEditorToolbarItem[] = [
    'bold',
    'italic',
    '|',
    'link',
  ];
  protected readonly fullScript = `readonly report = signal('<h2>Release 4.2 is here</h2><p>The <b>new dashboard</b> ships today.</p>');
readonly fullToolbar = STAR_EDITOR_FULL_TOOLBAR;`;
  protected readonly ownScript = `readonly shortToolbar: readonly StarEditorToolbarItem[] = ['bold', 'italic', '|', 'link'];`;
  protected readonly summary = signal('Two boxes for Orchard Supply.\nDeliver before noon.');
  protected readonly limitScript = `readonly summary = signal('Two boxes for Orchard Supply.\\nDeliver before noon.');`;
  protected readonly basicScript = `readonly note = signal('');`;
  protected readonly eventsNote = signal('<p>Pack the order for the north warehouse.</p>');
  protected readonly lastText = signal('');
  protected readonly selection = signal<StarEditorSelectionChange | null>(null);
  protected readonly eventsScript = `readonly eventsNote = signal('<p>Pack the order for the north warehouse.</p>');
readonly lastText = signal('');
readonly selection = signal<StarEditorSelectionChange | null>(null);`;
  protected readonly sizeScript = `readonly comment = signal('');`;
  protected readonly statesScript = `readonly saved = signal('<p>Leave the parcel at the <b>loading dock</b>.</p>');`;
  protected readonly mailFields = ['{{FirstName}}', '{{OrderNumber}}'] as const;
  protected readonly signature = '<p><b>Orchard Supply</b><br>orders@example.com</p>';
  protected readonly mail = signal('<p>Hello ,</p><p>your order ships today.</p>');
  protected readonly mailToolbar: readonly StarEditorToolbarItem[] = [
    'bold',
    'italic',
    '|',
    'textColor',
    'link',
    'table',
    '|',
    'undo',
    'redo',
  ];
  protected readonly insertScript = `readonly mailFields = ['{{FirstName}}', '{{OrderNumber}}'] as const;
readonly signature = '<p><b>Orchard Supply</b><br>orders@example.com</p>';
readonly mail = signal('<p>Hello ,</p><p>your order ships today.</p>');
readonly mailToolbar: readonly StarEditorToolbarItem[] = [
  'bold', 'italic', '|', 'textColor', 'link', 'table', '|', 'undo', 'redo',
];
// When the app closes the dialog that holds the editor:
// this.editor().closePanels();`;
  protected readonly newsletter = signal(
    '<p>The spring sale starts on Monday: every plan costs less for a week.</p>',
  );
  protected readonly colorToolbar: readonly StarEditorToolbarItem[] = [
    'bold',
    '|',
    'textColor',
    'highlight',
  ];
  protected readonly literalScript = `readonly newsletter = signal('<p>The spring sale starts on Monday: every plan costs less for a week.</p>');
readonly colorToolbar: readonly StarEditorToolbarItem[] = ['bold', '|', 'textColor', 'highlight'];
// <star-editor [(value)]="newsletter" [toolbar]="colorToolbar" colorOutput="literal" />`;
  protected readonly fonts = signal(
    '<p><span style="font-family: georgia, serif">Spring catalog</span> for every store.</p>',
  );
  protected readonly fontToolbar: readonly StarEditorToolbarItem[] = [
    'bold',
    'italic',
    '|',
    'fontSize',
    'fontFamily',
  ];
  protected readonly fontList: readonly StarEditorFontFamily[] = [
    ...STAR_EDITOR_FONT_FAMILIES,
    { label: 'Rounded', value: "'Arial Rounded MT Bold', 'Trebuchet MS', sans-serif" },
  ];
  protected readonly fontsScript = `readonly fontToolbar: readonly StarEditorToolbarItem[] = ['bold', 'italic', '|', 'fontSize', 'fontFamily'];
readonly fontList: readonly StarEditorFontFamily[] = [
  ...STAR_EDITOR_FONT_FAMILIES,
  { label: 'Rounded', value: "'Arial Rounded MT Bold', 'Trebuchet MS', sans-serif" },
];
// <star-editor [(value)]="fonts" [toolbar]="fontToolbar" [fontFamilies]="fontList" />`;
  protected readonly manual = signal(
    '<h2>Getting started</h2><p>Create a project, then invite the team.</p><table class="star-editor-table"><tbody><tr><td>Plan</td><td>Seats</td></tr><tr><td>Basic</td><td>5</td></tr></tbody></table>',
  );
  protected readonly menubarToolbar: readonly StarEditorToolbarItem[] = [
    'undo',
    'redo',
    '|',
    'bold',
    'italic',
    'link',
  ];
  protected readonly menubarScript = `readonly menubarToolbar: readonly StarEditorToolbarItem[] = ['undo', 'redo', '|', 'bold', 'italic', 'link'];
// <star-editor [(value)]="manual" [toolbar]="menubarToolbar" menubar />
// Own menus:
readonly menus: readonly StarEditorMenu[] = [
  { label: 'Insert', items: ['link', 'image', '|', 'charmap', 'insertDateTime'] },
];
// <star-editor [menubar]="menus" />`;
  protected readonly guide = signal(
    '<h2>Returns</h2><p>Send the parcel back within 30 days.</p><h2>Terms</h2><p>Prices include tax.</p>',
  );
  protected readonly insertToolbar: readonly StarEditorToolbarItem[] = [
    'bold',
    'link',
    '|',
    'charmap',
    'anchor',
    'insertDateTime',
    '|',
    'showBlocks',
    'preview',
  ];
  protected readonly insertToolsScript = `readonly insertToolbar: readonly StarEditorToolbarItem[] = [
  'bold', 'link', '|', 'charmap', 'anchor', 'insertDateTime', '|', 'showBlocks', 'preview',
];`;
  protected readonly legacy = signal(
    '<p style="font-family: Georgia, serif; font-size: 14pt; line-height: 1.5;">Invoice <span style="color: #c0392b; background-color: #ffffff;">INV-204</span> is <span style="color: #1a1a1a; background-color: #fbeeb8;">due on Friday</span>.</p><table style="border-collapse: collapse; width: 100%;" border="1"><tbody><tr><td style="width: 50%; border: 1px solid #999999;">City</td><td style="border: 1px solid #999999;">Total</td></tr><tr><td style="border: 1px solid #999999;">Lisbon</td><td style="border: 1px solid #999999;">1 200</td></tr></tbody></table>',
  );
  protected readonly legacyScript = `// HTML that TinyMCE stored.
readonly legacy = signal(
  '<p style="font-family: Georgia, serif; font-size: 14pt; line-height: 1.5;">Invoice <span style="color: #c0392b; background-color: #ffffff;">INV-204</span> is …</p><table style="border-collapse: collapse; width: 100%;" border="1">…</table>',
);`;
  protected readonly sanitizeScript = `readonly unsafe = signal(
  '<p onclick="alert(1)" style="color: var(--star-danger); position: fixed">Order <b>ORD-1042</b> <script>alert(1)</script><a href="javascript:alert(1)">open</a></p>',
);`;

  protected readonly slots: readonly DocsRow[] = [
    {
      name: 'ng-template starEditorToolbar',
      description:
        'Replaces the toolbar. Context: exec(command, value?), isActive(command), disabled; $implicit is exec.',
    },
  ];
  protected readonly cssVars: readonly DocsRow[] = [
    { name: '--star-border', description: 'Border of the editor and line under the toolbar.' },
    { name: '--star-surface-muted', description: 'Background of the toolbar.' },
    {
      name: '--star-accent',
      description: 'Border color while the area has the focus, and the color of links in the text.',
    },
    { name: '--star-primary-soft', description: 'Background of a pressed toolbar button.' },
    { name: '--star-danger', description: 'Border when the control is invalid and touched.' },
    {
      name: '--star-editor-disabled-opacity',
      description: 'Opacity of a disabled editor. Default --star-state-disabled-opacity, else 0.5.',
    },
  ];
  protected readonly keyboard: readonly DocsRow[] = [
    {
      name: 'Tab / Shift+Tab',
      description: 'Moves between the toolbar (one tab stop) and the editing area.',
    },
    {
      name: 'ArrowLeft / ArrowRight / Home / End',
      description:
        'In the toolbar: moves between the buttons and the text style select. Only one toolbar control is in the tab order.',
    },
    {
      name: 'Arrow Up / Arrow Down',
      description: 'On the text style select: chooses the style.',
    },
    {
      name: 'Escape',
      description:
        'In a panel (link, colors, image, table, special character, anchor, date and time): closes it, and the focus goes back to the text.',
    },
    {
      name: 'Enter / Space',
      description: 'On a toolbar button: runs the command on the selected text.',
    },
    {
      name: 'Ctrl+B / Ctrl+I / Ctrl+U',
      description: 'In the area: bold, italic and underline, from the browser.',
    },
    {
      name: 'Ctrl+Z / Ctrl+Y (Ctrl+Shift+Z)',
      description: 'In the area: undo and redo, with the history of the editor (every change).',
    },
    {
      name: 'Tab / Shift+Tab in a list item',
      description:
        'Nests the item under the item before it, or takes it out one level. When the item cannot move, Tab leaves the area as usual.',
    },
    { name: 'Ctrl+Enter in a checklist item', description: 'Checks or unchecks the item.' },
    {
      name: 'Arrow keys / Home / End on the image handle',
      description:
        'Changes the width of the selected image (Shift for steps of 50 pixels). Escape goes back to the text.',
    },
    {
      name: 'Tab / Shift+Tab in a table cell',
      description: 'Moves to the next or the previous cell. At the last cell Tab leaves the area.',
    },
    {
      name: 'Shift+F10 / context menu key in a table cell',
      description: 'Opens the table menu. Escape closes it and the focus goes back to the cell.',
    },
    {
      name: 'Alt+Shift+Arrow Left / Right in a table cell',
      description: 'Makes the column of the cell narrower or wider (10 pixels).',
    },
    {
      name: 'Ctrl+F / Ctrl+H',
      description:
        'In the area: opens find, or find and replace. In the find field, Enter and Shift+Enter go to the next and the previous match; Escape closes and selects the match.',
    },
    { name: 'Escape in full screen', description: 'Leaves full screen.' },
    {
      name: 'F10 / Alt+F9',
      description:
        'In the area, with menubar: moves the focus to the menu bar. Arrow keys move between the menus and the items, Escape goes back to the text.',
    },
    {
      name: 'Arrow keys / Home / End in the special character panel',
      description:
        'Move between the characters (one tab stop per list). Enter inserts the character; Escape closes the panel.',
    },
    { name: 'Ctrl+Shift+V', description: 'In the area: pastes the clipboard as plain text.' },
    {
      name: 'Escape',
      description:
        'In the color panel or the More actions panel: closes it; the focus goes back to the text or to the More actions button.',
    },
  ];
}
