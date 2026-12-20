/**
 * DOM helpers of `star-editor`. They work on the editing area only and never on the server: the
 * editor calls them from event handlers.
 */

/** The zero-width space that holds the caret in an empty `code` element. */
const ZWSP = String.fromCharCode(0x200b);

/** Number of text characters in the area (line breaks and caret holders do not count). */
export function starEditorPlainLength(area: Node): number {
  return (area.textContent ?? '').split(ZWSP).join('').length;
}

/**
 * Elements that are content without text. They are the ones the sanitizer can keep: `video`,
 * `audio`, `object` and `embed` are dropped with their content, so they are not listed.
 */
const MEDIA_CONTENT = 'img,table,iframe,hr';

/**
 * True when the area has content: text (zero-width spaces and blanks do not count) or an image,
 * table, rule or embed. A body of only a `br` or zero-width spaces has none.
 */
export function starEditorHasContent(area: Element | DocumentFragment): boolean {
  const text = (area.textContent ?? '').split(ZWSP).join('');
  return text.trim() !== '' || area.querySelector(MEDIA_CONTENT) !== null;
}

/** Block elements that the toolbar formats or aligns. */
const BLOCKS = new Set(['P', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'LI', 'BLOCKQUOTE', 'DIV', 'PRE']);

/** Classes of the logical text alignment. Start is the default and has no class. */
export const STAR_EDITOR_ALIGN_CLASSES = {
  center: 'star-text-center',
  end: 'star-text-end',
  justify: 'star-text-justify',
} as const;

export type StarEditorAlignment = 'start' | 'center' | 'end' | 'justify';

/** The range of the selection when it is inside `area`, else `null`. */
export function starEditorRange(area: HTMLElement): Range | null {
  const selection = area.ownerDocument.getSelection();
  if (!selection?.rangeCount) return null;
  const range = selection.getRangeAt(0);
  return area.contains(range.commonAncestorContainer) ? range : null;
}

/** Selects `range` again (after a popover or a toolbar button took the focus). */
export function starEditorRestore(range: Range | null): void {
  if (!range) return;
  const selection = range.startContainer.ownerDocument?.getSelection();
  selection?.removeAllRanges();
  selection?.addRange(range);
}

/** The element of `node`, or its parent for a text node. */
function elementOf(node: Node | null): Element | null {
  return node instanceof Element ? node : (node?.parentElement ?? null);
}

/** The nearest ancestor of `node` (or `node`) inside `area` that has one of `tags`. */
export function starEditorClosest(
  node: Node | null,
  area: HTMLElement,
  tags: readonly string[],
): HTMLElement | null {
  for (let element = elementOf(node); element && element !== area; element = element.parentElement)
    if (tags.includes(element.tagName)) return element as HTMLElement;
  return null;
}

/** Tag names from `node` up to the area, the nearest first. */
export function starEditorPath(node: Node | null, area: HTMLElement): string[] {
  const tags: string[] = [];
  for (let element = elementOf(node); element && element !== area; element = element.parentElement)
    tags.push(element.tagName);
  return tags;
}

/** The block elements that the range touches. Text straight in the area is wrapped in a `p`. */
export function starEditorBlocks(area: HTMLElement, range: Range): HTMLElement[] {
  const doc = area.ownerDocument;
  // Moving a node resets a range boundary in it: keep the boundaries to set them again.
  const kept = [
    range.startContainer,
    range.startOffset,
    range.endContainer,
    range.endOffset,
  ] as const;
  // Loose inline content at the top level: put it in a paragraph first.
  for (const node of [...area.childNodes]) {
    if (node instanceof Element && BLOCKS.has(node.tagName)) continue;
    if (node instanceof Element && (node.tagName === 'UL' || node.tagName === 'OL')) continue;
    if (!range.intersectsNode(node)) continue;
    const paragraph = doc.createElement('p');
    area.insertBefore(paragraph, node);
    while (
      paragraph.nextSibling &&
      !(paragraph.nextSibling instanceof Element && BLOCKS.has(paragraph.nextSibling.tagName))
    ) {
      const next: ChildNode = paragraph.nextSibling;
      if (next instanceof Element && (next.tagName === 'UL' || next.tagName === 'OL')) break;
      paragraph.appendChild(next);
    }
  }
  if (area.contains(kept[0]) && area.contains(kept[2])) {
    range.setStart(kept[0], kept[1]);
    range.setEnd(kept[2], kept[3]);
  }
  const blocks = [...area.querySelectorAll<HTMLElement>([...BLOCKS].join(','))].filter((block) =>
    range.intersectsNode(block),
  );
  // Only the innermost blocks: a paragraph in a quote is aligned, not the quote.
  return blocks.filter(
    (block) => !blocks.some((other) => other !== block && block.contains(other)),
  );
}

/** True when `element` is laid out right to left. */
function isRtl(element: HTMLElement): boolean {
  const view = element.ownerDocument.defaultView;
  if (view?.getComputedStyle(element).direction === 'rtl') return true;
  return element.closest('[dir]')?.getAttribute('dir')?.toLowerCase() === 'rtl';
}

/**
 * The `text-align` value of a logical alignment for `block` (`alignOutput="style"`): `end` is
 * `right` in a left-to-right block and `left` in a right-to-left one, from the direction that the
 * block has now. `start` has none.
 */
function textAlignOf(block: HTMLElement, alignment: StarEditorAlignment): string {
  if (alignment === 'end') return isRtl(block) ? 'left' : 'right';
  return alignment === 'start' ? '' : alignment;
}

/** Removes the alignment classes and the `text-align` style of `block`. */
function clearAlignment(block: HTMLElement): void {
  block.classList.remove(...Object.values(STAR_EDITOR_ALIGN_CLASSES));
  block.style?.removeProperty('text-align');
  if (block.getAttribute('style') === '') block.removeAttribute('style');
  if (!block.classList.length) block.removeAttribute('class');
}

/** Gives `block` the alignment, as a class (`'class'`) or as a `text-align` style (`'style'`). */
function setAlignment(
  block: HTMLElement,
  alignment: StarEditorAlignment,
  output: 'class' | 'style',
): void {
  // Read the direction before the change: the alignment classes do not change it.
  const textAlign = output === 'style' ? textAlignOf(block, alignment) : '';
  clearAlignment(block);
  if (output === 'style') {
    if (textAlign) block.style.setProperty('text-align', textAlign);
  } else if (alignment !== 'start') block.classList.add(STAR_EDITOR_ALIGN_CLASSES[alignment]);
}

/**
 * Sets the logical alignment of the blocks of the range: with `output` `'class'` (default) as a
 * class, with `'style'` as an inline `text-align` (both kept by the sanitizer). A pasted or
 * migrated alignment of the other form gives way.
 */
export function starEditorAlign(
  area: HTMLElement,
  range: Range,
  alignment: StarEditorAlignment,
  output: 'class' | 'style' = 'class',
): void {
  for (const block of starEditorBlocks(area, range)) setAlignment(block, alignment, output);
}

/**
 * Turns the alignment classes in `root` into inline `text-align` styles (`alignOutput="style"`),
 * in place, so the HTML keeps its alignment without the StarNG CSS.
 */
export function starEditorStyleAlignment(root: HTMLElement): void {
  const classes = Object.entries(STAR_EDITOR_ALIGN_CLASSES) as [StarEditorAlignment, string][];
  const selector = classes.map(([, name]) => `.${name}`).join(',');
  for (const element of root.querySelectorAll<HTMLElement>(selector)) {
    const alignment = classes.find(([, name]) => element.classList.contains(name))![0];
    setAlignment(element, alignment, 'style');
  }
}

/**
 * The alignment of the block at `node`: from an alignment class, or from an inline `text-align`
 * (`left` and `right` are the start or the end by the direction of the block).
 */
export function starEditorAlignmentAt(node: Node | null, area: HTMLElement): StarEditorAlignment {
  const block = starEditorClosest(node, area, [...BLOCKS]);
  if (!block) return 'start';
  if (block.classList.contains(STAR_EDITOR_ALIGN_CLASSES.center)) return 'center';
  if (block.classList.contains(STAR_EDITOR_ALIGN_CLASSES.end)) return 'end';
  if (block.classList.contains(STAR_EDITOR_ALIGN_CLASSES.justify)) return 'justify';
  const textAlign = block.style?.getPropertyValue('text-align').trim().toLowerCase();
  if (textAlign === 'center' || textAlign === 'justify' || textAlign === 'end') return textAlign;
  if (textAlign === 'left' || textAlign === 'right')
    return (textAlign === 'right') !== isRtl(block) ? 'end' : 'start';
  return 'start';
}

/** Replaces `element` by its children. */
export function starEditorUnwrap(element: Element): void {
  const parent = element.parentNode;
  if (!parent) return;
  while (element.firstChild) parent.insertBefore(element.firstChild, element);
  parent.removeChild(element);
}

/** Inline code: removes the `code` around the selection, or puts the selection in one. */
export function starEditorToggleCode(area: HTMLElement, range: Range): void {
  const code = starEditorClosest(range.commonAncestorContainer, area, ['CODE']);
  if (code) {
    starEditorUnwrap(code);
    return;
  }
  const doc = area.ownerDocument;
  const element = doc.createElement('code');
  if (range.collapsed) {
    // An empty code element where the caret is: the next typed text goes in it.
    element.appendChild(doc.createTextNode('\u200b'));
    range.insertNode(element);
  } else {
    const content = range.extractContents();
    for (const inner of content.querySelectorAll('code')) starEditorUnwrap(inner);
    element.appendChild(content);
    range.insertNode(element);
  }
  range.selectNodeContents(element);
  starEditorRestore(range);
}
const BREAK_BEFORE = new Set([...BLOCKS, 'UL', 'OL', 'TR', 'BR']);

/**
 * Plain text of the area: block elements and line breaks become new lines. `innerText` does the
 * same in a browser, but needs layout, so the editor walks the nodes itself.
 */
export function starEditorText(root: Node): string {
  let text = '';
  const walk = (node: Node) => {
    if (node.nodeType === 3) {
      text += (node.nodeValue ?? '').replace(/\u200b/g, '');
      return;
    }
    if (!(node instanceof Element)) return;
    if (BREAK_BEFORE.has(node.tagName) && text && !text.endsWith('\n')) text += '\n';
    if (node.tagName === 'BR') return;
    for (const child of node.childNodes) walk(child);
    if (BLOCKS.has(node.tagName) && text && !text.endsWith('\n')) text += '\n';
  };
  walk(root);
  return text.replace(/\n+$/, '');
}

/** HTML for plain text: one paragraph per line, with the text escaped. */
export function starEditorTextToHtml(text: string): string {
  if (!text) return '';
  const escape = (line: string) =>
    line.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return text
    .split(/\r?\n/)
    .map((line) => `<p>${line ? escape(line) : '<br>'}</p>`)
    .join('');
}
