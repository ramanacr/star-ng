/**
 * The HTML sanitizer of `star-editor`: one allow-list for the value, a paste, a drop and the
 * source view. The rules follow the sanitizer of Aurora RTE (MIT, same owner,
 * https://github.com/ramanacr/aurora-rte, `security-policy.ts` and `html.ts`): restricted elements
 * go with their content, unknown elements are unwrapped, event handlers go, URLs need an allowed
 * protocol (`javascript:`, `vbscript:` and `data:` never, except `data:` images), and legacy
 * tags are migrated. The HTML is parsed in an inert `template` (no script runs, no image loads)
 * and walked as a DOM, not with regular expressions.
 */

/** The allow-list of the sanitizer (see `sanitize` of `star-editor`). */
export interface StarEditorSanitizeConfig {
  /** Elements that stay (lower case). Other elements are unwrapped: their content stays. */
  readonly tags: readonly string[];
  /** Attributes that stay, per element; `'*'` is for every element. */
  readonly attributes: Readonly<Record<string, readonly string[]>>;
  /** Protocols of `href` and `src`, for example `'https:'`. Relative addresses always pass. */
  readonly protocols: readonly string[];
  /**
   * Hosts whose pages an `iframe` may show (the embed blocks), for example
   * `'www.youtube-nocookie.com'`. Empty (the default): no `iframe`.
   */
  readonly embedHosts?: readonly string[];
  /**
   * Classes that stay besides the content classes of the editor (alignment, checklist, embed and
   * table classes). Other classes go, so the value cannot borrow the look of page overlays.
   */
  readonly classes?: readonly string[];
  /**
   * Style properties that stay in `style` attributes, from the ones the sanitizer knows
   * (`STAR_EDITOR_STYLES`). Default `STAR_EDITOR_DEFAULT_STYLES`; layout properties such as
   * `padding`, `margin` and `font-weight` stay only when this list names them. Every value is
   * checked: a length needs a unit and a maximum, a color is a hex, `rgb()`, `hsl()`, named or
   * `var(--star-…)` color, a font family is a list of names. Other properties go.
   *
   * A name in this list also needs a built-in validator, else its declarations still go. The
   * names that have one are `STAR_EDITOR_STYLES`: the defaults, `padding`, `margin` and their
   * sides, `font-weight`, `font-style`, `vertical-align`, `display`, `max-width`,
   * `list-style-type` and `float`. Any other name has no effect.
   */
  readonly styles?: readonly string[];
}

/** The default allow-list. Spread it to make an own one. */
export const STAR_EDITOR_SANITIZE_DEFAULTS: StarEditorSanitizeConfig = {
  tags: [
    'p',
    'br',
    'h1',
    'h2',
    'h3',
    'h4',
    'h5',
    'h6',
    'b',
    'strong',
    'i',
    'em',
    'u',
    's',
    'del',
    'ins',
    'sub',
    'sup',
    'code',
    'pre',
    'kbd',
    'mark',
    'small',
    'abbr',
    'q',
    'cite',
    'blockquote',
    'ul',
    'ol',
    'li',
    'dl',
    'dt',
    'dd',
    'a',
    'span',
    'div',
    'hr',
    'img',
    'figure',
    'figcaption',
    'table',
    'caption',
    'colgroup',
    'col',
    'thead',
    'tbody',
    'tfoot',
    'tr',
    'th',
    'td',
  ],
  attributes: {
    '*': ['class', 'title', 'dir', 'lang', 'style'],
    a: ['href', 'target', 'rel', 'id', 'name'],
    img: ['src', 'alt', 'width', 'height'],
    ol: ['start', 'reversed', 'type'],
    li: ['value', 'data-checked'],
    th: ['colspan', 'rowspan', 'scope'],
    td: ['colspan', 'rowspan'],
    table: ['border'],
    col: ['span'],
    colgroup: ['span'],
    iframe: ['src', 'title', 'width', 'height', 'allowfullscreen'],
  },
  protocols: ['http:', 'https:', 'mailto:', 'tel:'],
  embedHosts: [],
};

/**
 * Attributes of every embed frame, in the value and in the live area: a sandbox without
 * same-origin access or top navigation, no referrer, lazy loading.
 */
export const STAR_EDITOR_FRAME_ATTRIBUTES: readonly (readonly [string, string])[] = [
  ['sandbox', 'allow-scripts allow-popups allow-presentation'],
  ['loading', 'lazy'],
  ['referrerpolicy', 'no-referrer'],
];

/** Elements that go with their content, even when an allow-list names them. */
const DROP = new Set([
  'script',
  'style',
  'template',
  'noscript',
  'noembed',
  'noframes',
  'object',
  'embed',
  'applet',
  'svg',
  'math',
  'textarea',
  'select',
  'option',
  'optgroup',
  'button',
  'input',
  'form',
  'base',
  'meta',
  'link',
  'title',
  'head',
  'frame',
  'frameset',
  'xmp',
  'plaintext',
  'audio',
  'video',
  'source',
  'track',
  'canvas',
  'portal',
  'dialog',
]);

/** Protocols that never pass. */
const NEVER_PROTOCOLS = new Set(['javascript:', 'vbscript:', 'data:', 'file:', 'blob:']);

/** `data:` images that an `img` may show (no SVG: it can carry script in other contexts). */
const DATA_IMAGE = /^data:image\/(png|jpe?g|gif|webp|avif|bmp);base64,[a-z0-9+/=]+$/i;

/**
 * The name of an anchor (`id` or `name` of an `a`): a letter, then up to 63 letters, digits, `-`
 * and `_`. Names that start with `star-` are left out, so the content cannot take the ids of the
 * editor's own elements (the area, its panels and their labels).
 */
export const STAR_EDITOR_ANCHOR_NAME = /^(?!star-)[a-z][a-z0-9_-]{0,63}$/i;

/** `width` of `img` (and every other tag that is not listed below): pixels. */
const WIDTH_PIXELS = /^\d{1,4}$/;

/** `width` of tables, cells and columns: pixels, or a percentage up to 100. */
const WIDTH_PIXELS_OR_PERCENT = /^(?:\d{1,4}|(?:100|\d{1,2})%)$/;
const PERCENT_WIDTH_TAGS = new Set(['table', 'td', 'th', 'col']);

/** The rule for the value of attribute `name` on `tag`, or `undefined` (free text). */
function attributeRule(tag: string, name: string): RegExp | undefined {
  if (name === 'width') return PERCENT_WIDTH_TAGS.has(tag) ? WIDTH_PIXELS_OR_PERCENT : WIDTH_PIXELS;
  return Object.hasOwn(ATTRIBUTE_VALUES, name) ? ATTRIBUTE_VALUES[name] : undefined;
}

/** Values of attributes that are not free text (`width` depends on the tag: `attributeRule`). */
const ATTRIBUTE_VALUES: Readonly<Record<string, RegExp>> = {
  height: /^\d{1,4}$/,
  colspan: /^\d{1,3}$/,
  rowspan: /^\d{1,3}$/,
  span: /^\d{1,3}$/,
  start: /^-?\d{1,6}$/,
  value: /^-?\d{1,6}$/,
  type: /^[1aAiI]$/,
  scope: /^(row|col|rowgroup|colgroup)$/,
  dir: /^(ltr|rtl|auto)$/,
  'data-checked': /^(true|false)$/,
  reversed: /^(|reversed)$/,
  allowfullscreen: /^(|allowfullscreen|true)$/,
  border: /^\d{1,2}$/,
  id: STAR_EDITOR_ANCHOR_NAME,
  name: STAR_EDITOR_ANCHOR_NAME,
};

const LENGTH = (max: Readonly<Record<string, number>>) => (value: string) => {
  const match = /^(\d{1,5}(?:\.\d{1,4})?)(px|pt|em|rem|%)$/.exec(value);
  return !!match && match[2] in max && Number(match[1]) <= max[match[2]];
};

const COLOR =
  /^(#[0-9a-f]{3,8}|(rgb|rgba|hsl|hsla)\([\d\s.,%/]{1,40}\)|[a-z]{3,20}|var\(--star-[a-z0-9-]{1,40}\))$/;

/** A font family: a quoted or a plain name of letters, digits, spaces, `-` and `_`. */
const FONT_FAMILY = /^(?:'[a-z0-9 _-]{1,60}'|"[a-z0-9 _-]{1,60}"|[a-z0-9_-][a-z0-9 _-]{0,59})$/;

const BORDER_STYLE = /^(none|hidden|solid|dashed|dotted|double|groove|ridge|inset|outset)$/;
const BORDER_WIDTH = (value: string) =>
  /^(thin|medium|thick|0)$/.test(value) || LENGTH({ px: 20, pt: 15, em: 2, rem: 2 })(value);

/** The space separated parts of a value; a space inside parentheses does not separate. */
const PARTS = (value: string) => value.split(/\s+(?![^(]*\))/);

/** A `border` shorthand: up to three parts, each a width, a style or a color. */
const BORDER = (value: string) => {
  const parts = PARTS(value);
  return (
    parts.length <= 3 &&
    parts.every((part) => BORDER_WIDTH(part) || BORDER_STYLE.test(part) || COLOR.test(part))
  );
};

/** One to four parts (the sides of a box), each passing `check`. */
const SIDES = (check: (part: string) => boolean) => (value: string) => {
  const parts = PARTS(value);
  return parts.length <= 4 && parts.every(check);
};

/** A length of a box side (padding, margin): `0`, or a length with a unit up to a maximum. */
const BOX_LENGTH = (value: string) =>
  value === '0' || LENGTH({ px: 500, pt: 375, em: 50, rem: 50, '%': 100 })(value);

/** A margin side: a box length or `auto`. */
const MARGIN = (value: string) => value === 'auto' || BOX_LENGTH(value);

/** Style properties that stay, with a check of the value. */
const STYLES: Readonly<Record<string, (value: string) => boolean>> = {
  color: (value) => COLOR.test(value),
  'background-color': (value) => COLOR.test(value),
  'font-family': (value) =>
    value.length <= 200 && value.split(',').every((name) => FONT_FAMILY.test(name.trim())),
  'font-size': (value) =>
    /^(x-small|small|medium|large|x-large|xx-large|smaller|larger)$/.test(value) ||
    LENGTH({ px: 96, pt: 72, em: 6, rem: 6, '%': 400 })(value),
  'line-height': (value) =>
    value === 'normal' ||
    (/^\d{1,2}(?:\.\d{1,4})?$/.test(value) && Number(value) <= 10) ||
    LENGTH({ px: 200, pt: 150, em: 10, rem: 10, '%': 1000 })(value),
  'text-align': (value) => /^(left|right|center|justify|start|end)$/.test(value),
  'text-decoration': (value) =>
    /^(none|underline|line-through|underline line-through)$/.test(value),
  'margin-inline-start': LENGTH({ em: 40, rem: 40 }),
  width: (value) =>
    value === 'auto' || LENGTH({ px: 4000, pt: 3000, '%': 100, em: 200, rem: 200 })(value),
  height: (value) => value === 'auto' || LENGTH({ px: 4000, em: 200, rem: 200 })(value),
  border: BORDER,
  'border-color': SIDES((part) => COLOR.test(part)),
  'border-style': SIDES((part) => BORDER_STYLE.test(part)),
  'border-width': SIDES(BORDER_WIDTH),
  'border-collapse': (value) => /^(collapse|separate)$/.test(value),
  // Opt-in (not in STAR_EDITOR_DEFAULT_STYLES): layout of e-mail and document HTML.
  padding: SIDES(BOX_LENGTH),
  'padding-top': BOX_LENGTH,
  'padding-right': BOX_LENGTH,
  'padding-bottom': BOX_LENGTH,
  'padding-left': BOX_LENGTH,
  margin: SIDES(MARGIN),
  'margin-top': MARGIN,
  'margin-right': MARGIN,
  'margin-bottom': MARGIN,
  'margin-left': MARGIN,
  'font-weight': (value) => /^(normal|bold|bolder|lighter|[1-9]00)$/.test(value),
  'font-style': (value) => /^(normal|italic|oblique)$/.test(value),
  'vertical-align': (value) =>
    /^(baseline|top|middle|bottom|text-top|text-bottom|sub|super)$/.test(value),
  display: (value) => /^(block|inline|inline-block|table|table-row|table-cell)$/.test(value),
  'max-width': (value) =>
    value === 'none' || LENGTH({ px: 4000, pt: 3000, '%': 100, em: 200, rem: 200 })(value),
  'list-style-type': (value) =>
    /^(disc|circle|square|decimal|decimal-leading-zero|lower-alpha|upper-alpha|lower-roman|upper-roman|lower-greek|none)$/.test(
      value,
    ),
  float: (value) => /^(left|right|none)$/.test(value),
};

/** Elements that may have a `width` and `height` style. */
const SIZED = new Set(['img', 'table', 'td', 'th', 'col', 'iframe']);

/** Style properties that only table elements keep. */
const TABLE_STYLES = new Set([
  'border',
  'border-color',
  'border-style',
  'border-width',
  'border-collapse',
]);
const TABLE_TAGS = new Set(['table', 'td', 'th']);

/**
 * The style properties that the sanitizer keeps by default, each with a check of its value:
 * `color`, `background-color`, `font-family`, `font-size`, `line-height`, `text-align`,
 * `text-decoration`, `margin-inline-start`, `width` and `height` (images, tables, cells, columns
 * and embeds), and `border`, `border-color`, `border-style`, `border-width` and
 * `border-collapse` (tables and cells). This is the default of the `styles` list of
 * `StarEditorSanitizeConfig`.
 */
export const STAR_EDITOR_DEFAULT_STYLES: readonly string[] = [
  'color',
  'background-color',
  'font-family',
  'font-size',
  'line-height',
  'text-align',
  'text-decoration',
  'margin-inline-start',
  'width',
  'height',
  'border',
  'border-color',
  'border-style',
  'border-width',
  'border-collapse',
];

/**
 * Every style property that the sanitizer knows, the list that the `styles` of
 * `StarEditorSanitizeConfig` chooses from: `STAR_EDITOR_DEFAULT_STYLES`, and these, which stay
 * only when `styles` names them: `padding` and `margin` (one to four lengths with a unit, or
 * `0`; `auto` for a margin) and their sides (`padding-top` … `margin-left`), `font-weight`
 * (`normal`, `bold`, `bolder`, `lighter`, `100` to `900`), `font-style` (`normal`, `italic`,
 * `oblique`), `vertical-align` (`baseline`, `top`, `middle`, `bottom`, `text-top`, `text-bottom`,
 * `sub`, `super`), `display` (`block`, `inline`, `inline-block`, `table`, `table-row`,
 * `table-cell`; not `none`, which would hide content from the user) and `max-width` (a length or
 * `none`), `list-style-type` (`disc`, `circle`, `square`, `decimal`, `decimal-leading-zero`,
 * `lower-alpha`, `upper-alpha`, `lower-roman`, `upper-roman`, `lower-greek`, `none`) and `float`
 * (`left`, `right`, `none`).
 */
export const STAR_EDITOR_STYLES: readonly string[] = Object.keys(STYLES);

/**
 * The content classes that the editor writes, kept on every element. Host and state classes of
 * the control (`star-editor--full-screen` …) are not content and never stay.
 */
export const STAR_EDITOR_CONTENT_CLASSES: ReadonlySet<string> = new Set([
  'star-text-center',
  'star-text-end',
  'star-text-justify',
  'star-checklist',
  'star-editor-embed',
  'star-editor-table',
  'star-editor-table--rows',
  'star-editor-table--borderless',
  'star-editor-table--center',
  'star-editor-table--end',
]);

/** Attributes that hold an address (besides `href` and `src`), checked like `href`. */
const URL_ATTRIBUTES = new Set(['cite', 'poster', 'background', 'action', 'data', 'longdesc']);

/**
 * The declarations of a `style` attribute that the editor keeps, as `name: value` in lower case,
 * joined by `'; '`. `!important` goes, and a `background` that is only a color becomes
 * `background-color`. `allowed` (default `STAR_EDITOR_DEFAULT_STYLES`) chooses the properties
 * from `STAR_EDITOR_STYLES`.
 */
export function starEditorSafeStyle(
  style: string,
  tag?: string,
  allowed: readonly string[] = STAR_EDITOR_DEFAULT_STYLES,
): string {
  const sized = !tag || SIZED.has(tag);
  const table = !tag || TABLE_TAGS.has(tag);
  const kept: string[] = [];
  for (const declaration of style.split(';')) {
    const colon = declaration.indexOf(':');
    if (colon < 0) continue;
    let name = declaration.slice(0, colon).trim().toLowerCase();
    const value = declaration
      .slice(colon + 1)
      .replace(/!\s*important/i, '')
      .trim()
      .toLowerCase();
    // A `background` that is only a color (Word, older editors) is the background color.
    if (name === 'background' && COLOR.test(value)) name = 'background-color';
    if ((name === 'width' || name === 'height') && !sized) continue;
    if (TABLE_STYLES.has(name) && !table) continue;
    if (!allowed.includes(name)) continue;
    if (Object.hasOwn(STYLES, name) && STYLES[name](value)) kept.push(`${name}: ${value}`);
  }
  return kept.join('; ');
}

/**
 * True when `url` may stay in an `href` or `src`: a relative address, or one of `protocols`.
 * Control characters and spaces are ignored for the check, as browsers ignore them in a scheme.
 * With `image`, a `data:` image and a `blob:` address pass too.
 */
export function starEditorUrlAllowed(
  url: string,
  protocols: readonly string[],
  image: boolean,
): boolean {
  // eslint-disable-next-line no-control-regex
  const bare = url.replace(/[\u0000- \u007f-\u009f]/g, '');
  const scheme = /^([a-z][a-z0-9+.-]*):/i.exec(bare)?.[1]?.toLowerCase();
  // A protocol-relative address takes the protocol of the page: it needs https.
  if (!scheme && bare.startsWith('//')) return protocols.includes('https:');
  if (!scheme) return !bare.startsWith('\\') && !/^\/\\/.test(bare);
  if (image && scheme === 'data') return DATA_IMAGE.test(bare);
  if (image && scheme === 'blob') return true;
  const protocol = `${scheme}:`;
  return !NEVER_PROTOCOLS.has(protocol) && protocols.includes(protocol);
}

/** `<font size>` 1 to 7 as a font size of the editor (3 is the normal size). */
const FONT_SIZES: Readonly<Record<string, string>> = {
  '1': '0.875em',
  '2': '0.875em',
  '4': '1.25em',
  '5': '1.5em',
  '6': '2em',
  '7': '2em',
};

/** Classes of the logical alignment (the start has none). */
const ALIGN_CLASSES: Readonly<Record<string, string>> = {
  center: 'star-text-center',
  right: 'star-text-end',
  end: 'star-text-end',
  justify: 'star-text-justify',
};

function rename(element: Element, tag: string): Element {
  const next = element.ownerDocument.createElement(tag);
  for (const attribute of [...element.attributes])
    next.setAttribute(attribute.name, attribute.value);
  while (element.firstChild) next.appendChild(element.firstChild);
  element.replaceWith(next);
  return next;
}

/**
 * Turns legacy markup into current markup, in place: `<font>` into a `<span>` with a color and a
 * size, `<center>` into a centered `<div>`, `<strike>` into `<s>`, and the `align` attribute
 * into an alignment class. Returns the number of changes.
 */
export function starEditorMigrateLegacy(root: ParentNode): number {
  let count = 0;
  for (const font of [...root.querySelectorAll('font')]) {
    const styles: string[] = [];
    const color = font.getAttribute('color');
    if (color) styles.push(`color: ${color}`);
    const size = FONT_SIZES[font.getAttribute('size')?.trim() ?? ''];
    if (size) styles.push(`font-size: ${size}`);
    const span = font.ownerDocument.createElement('span');
    if (styles.length) span.setAttribute('style', styles.join('; '));
    while (font.firstChild) span.appendChild(font.firstChild);
    font.replaceWith(span);
    count++;
  }
  for (const center of [...root.querySelectorAll('center')]) {
    rename(center, 'div').classList.add(ALIGN_CLASSES['center']);
    count++;
  }
  for (const strike of [...root.querySelectorAll('strike')]) {
    rename(strike, 's');
    count++;
  }
  for (const aligned of [...root.querySelectorAll('[align]')]) {
    const align = ALIGN_CLASSES[aligned.getAttribute('align')!.trim().toLowerCase()];
    aligned.removeAttribute('align');
    if (align) aligned.classList.add(align);
    count++;
  }
  return count;
}

/** Sets the `rel` tokens of a link: other tokens stay, `opener` goes, `add` is added. */
function setRel(anchor: Element, add: readonly string[]): void {
  const tokens = (anchor.getAttribute('rel') ?? '')
    .toLowerCase()
    .split(/\s+/)
    .filter((token) => token && token !== 'opener');
  for (const token of add) if (!tokens.includes(token)) tokens.push(token);
  if (tokens.length) anchor.setAttribute('rel', tokens.join(' '));
  else anchor.removeAttribute('rel');
}

/** A link that opens a new tab cannot reach back to this page (reverse tabnabbing). */
function safeTarget(anchor: Element): void {
  if (!anchor.hasAttribute('target')) return;
  const target = anchor.getAttribute('target')!.trim().toLowerCase();
  if (!target || target === '_self' || target === '_parent' || target === '_top') {
    anchor.removeAttribute('target');
    setRel(anchor, []);
  } else {
    anchor.setAttribute('target', '_blank');
    setRel(anchor, ['noopener', 'noreferrer']);
  }
}

function allowedEmbed(src: string, hosts: readonly string[]): boolean {
  if (!hosts.length || !/^https:\/\//i.test(src)) return false;
  try {
    return hosts.includes(new URL(src).host.toLowerCase());
  } catch {
    return false;
  }
}

function cleanAttributes(element: Element, tag: string, config: StarEditorSanitizeConfig): void {
  const allowed = new Set([...(config.attributes['*'] ?? []), ...(config.attributes[tag] ?? [])]);
  for (const { name, value } of [...element.attributes]) {
    const lower = name.toLowerCase();
    let keep =
      allowed.has(lower) &&
      !/^on/.test(lower) &&
      !lower.includes(':') &&
      lower !== 'srcdoc' &&
      lower !== 'formaction' &&
      lower !== 'ping';
    const rule = keep ? attributeRule(tag, lower) : undefined;
    if (rule) keep = rule.test(value.trim());
    if (keep && (lower === 'href' || lower === 'src'))
      keep = starEditorUrlAllowed(value, config.protocols, lower === 'src' && tag === 'img');
    if (keep && URL_ATTRIBUTES.has(lower))
      keep = starEditorUrlAllowed(value, config.protocols, false);
    if (keep && lower === 'srcset')
      keep = value
        .split(',')
        .every((candidate) =>
          starEditorUrlAllowed(candidate.trim().split(/\s+/)[0] ?? '', config.protocols, true),
        );
    if (keep && lower === 'src' && tag === 'iframe')
      keep = allowedEmbed(value.trim(), config.embedHosts ?? []);
    if (!keep) {
      element.removeAttribute(name);
      continue;
    }
    if (lower === 'class') {
      const own = config.classes ?? [];
      const classes = value
        .split(/\s+/)
        .filter((name) => name && (STAR_EDITOR_CONTENT_CLASSES.has(name) || own.includes(name)));
      if (classes.length) element.setAttribute(name, classes.join(' '));
      else element.removeAttribute(name);
    } else if (lower === 'style') {
      const style = starEditorSafeStyle(value, tag, config.styles);
      if (style) element.setAttribute(name, style);
      else element.removeAttribute(name);
    } else if (/[<>]/.test(value)) {
      // HTML does not escape < and > in attribute values: a later parse in another context
      // (for example in a noscript element) could read them as markup.
      element.setAttribute(name, value.replace(/[<>]/g, ''));
    }
  }
  if (tag === 'a') safeTarget(element);
}

function walk(parent: ParentNode, config: StarEditorSanitizeConfig, tags: Set<string>): void {
  for (const node of [...parent.childNodes]) {
    if (node.nodeType === 3) continue;
    if (node.nodeType !== 1) {
      node.remove();
      continue;
    }
    const element = node as Element;
    const tag = element.localName.toLowerCase();
    const embed =
      tag === 'iframe' &&
      allowedEmbed(element.getAttribute('src')?.trim() ?? '', config.embedHosts ?? []);
    if ((DROP.has(tag) || tag === 'iframe') && !embed) {
      element.remove();
      continue;
    }
    if (element.namespaceURI !== 'http://www.w3.org/1999/xhtml') {
      element.remove();
      continue;
    }
    if (!tags.has(tag) && !embed) {
      walk(element, config, tags);
      element.replaceWith(...element.childNodes);
      continue;
    }
    cleanAttributes(element, tag, config);
    if (embed) {
      // An embed shows another site: no content, a sandbox without same-origin access.
      element.replaceChildren();
      for (const [name, value] of STAR_EDITOR_FRAME_ATTRIBUTES) element.setAttribute(name, value);
      continue;
    }
    walk(element, config, tags);
    if (tag === 'span' && !element.attributes.length) element.replaceWith(...element.childNodes);
  }
}

function once(html: string, doc: Document, config: StarEditorSanitizeConfig): string {
  const template = doc.createElement('template');
  template.innerHTML = html;
  starEditorMigrateLegacy(template.content);
  walk(template.content, config, new Set(config.tags.map((tag) => tag.toLowerCase())));
  return template.innerHTML;
}

/**
 * Sanitizes `html` with the allow-list `config` (default `STAR_EDITOR_SANITIZE_DEFAULTS`).
 * The result is stable: sanitizing it again gives the same HTML (a second pass runs when the first
 * result parses differently, as a guard against mutation on a new parse).
 *
 * HTML from another editor (TinyMCE, CKEditor, Word) keeps its allowed inline styles; these
 * normalisations apply:
 * - a `style` attribute is written as `name: value` pairs in lower case, joined by `'; '`, without
 *   a final `;` and without `!important`; a value that fails its check goes, and so does a
 *   property that is not in `styles` (by default for example `margin`, `padding`, `font-weight`,
 *   and always the `mso-` properties of Word);
 * - a `background` that is only a color becomes `background-color`;
 * - `<font>` becomes a `<span>` with `color` and `font-size`, `<center>` a centered `<div>`,
 *   `<strike>` an `<s>`, and an `align` attribute an alignment class;
 * - classes go, except the content classes of the editor and the `classes` of the config;
 * - attributes that are not in the list go (for example `cellpadding`, `cellspacing`, `valign`);
 * - a `<span>` without attributes is unwrapped, as is every element that is not in `tags`.
 */
export function starEditorSanitize(
  html: string,
  doc: Document,
  config: StarEditorSanitizeConfig = STAR_EDITOR_SANITIZE_DEFAULTS,
): string {
  if (!html) return '';
  let result = once(html, doc, config);
  for (let pass = 0; pass < 2; pass++) {
    const again = once(result, doc, config);
    if (again === result) break;
    result = again;
  }
  return result;
}
