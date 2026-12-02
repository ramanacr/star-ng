// Id lists of `aria-describedby`, `aria-labelledby` and `aria-controls` (IDREFS). One helper for
// every control and directive that adds an id to an element it shares with other code, so the id
// is merged into the list instead of replacing it. `tools/aria-ids.test.mjs` keeps the raw writes
// of these attributes in this file.

/** Attributes that hold a list of ids. */
export type ɵStarIdRefAttribute = 'aria-describedby' | 'aria-labelledby' | 'aria-controls';

/** Elements that take the focus with Tab. */
export const ɵSTAR_FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), ' +
  'textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * The ids of one or more id lists, in order, without duplicates and empty entries. An entry may
 * hold several ids separated by spaces.
 */
export function ɵstarIdList(...lists: readonly (string | null | undefined)[]): string[] {
  const ids: string[] = [];
  for (const list of lists) {
    for (const id of (list ?? '').split(/\s+/)) {
      if (id && !ids.includes(id)) ids.push(id);
    }
  }
  return ids;
}

interface IdRefs {
  /** Ids that this helper keeps in the attribute, with the number of owners of each. */
  readonly ids: Map<string, number>;
  observer: MutationObserver | null;
}

const registry = new WeakMap<Element, Map<ɵStarIdRefAttribute, IdRefs>>();

function write(element: Element, attribute: ɵStarIdRefAttribute, ids: readonly string[]): void {
  const value = ids.join(' ');
  if (value) {
    if (element.getAttribute(attribute) !== value) element.setAttribute(attribute, value);
  } else if (element.hasAttribute(attribute)) {
    element.removeAttribute(attribute);
  }
}

/** Puts back the owned ids that another writer (a binding, the application) has removed. */
function restore(element: Element, attribute: ɵStarIdRefAttribute, refs: IdRefs): void {
  const current = ɵstarIdList(element.getAttribute(attribute));
  const missing = [...refs.ids.keys()].filter((id) => !current.includes(id));
  if (missing.length) write(element, attribute, [...current, ...missing]);
}

/**
 * Adds `id` at the end of the id list `attribute` of `element` and keeps the ids that other code
 * wrote. Returns the function that removes it again, and only it. While the id is added, a
 * binding or a script that writes the whole attribute (for example `[attr.aria-describedby]` of a
 * control) does not drop it: the id is put back at the end. Several owners can add the same id;
 * it leaves with the last one.
 *
 * Browser only in practice: on the server the id is written once, without the observer.
 */
export function ɵstarAddIdRef(
  element: Element,
  attribute: ɵStarIdRefAttribute,
  id: string,
): () => void {
  let byAttribute = registry.get(element);
  if (!byAttribute) registry.set(element, (byAttribute = new Map()));
  let refs = byAttribute.get(attribute);
  if (!refs) byAttribute.set(attribute, (refs = { ids: new Map(), observer: null }));
  const owned = refs;
  owned.ids.set(id, (owned.ids.get(id) ?? 0) + 1);
  restore(element, attribute, owned);
  if (!owned.observer && typeof MutationObserver !== 'undefined') {
    owned.observer = new MutationObserver(() => restore(element, attribute, owned));
    owned.observer.observe(element, { attributes: true, attributeFilter: [attribute] });
  }
  let released = false;
  return () => {
    if (released) return;
    released = true;
    const count = (owned.ids.get(id) ?? 1) - 1;
    if (count > 0) {
      owned.ids.set(id, count);
      return;
    }
    owned.ids.delete(id);
    write(
      element,
      attribute,
      ɵstarIdList(element.getAttribute(attribute)).filter((entry) => entry !== id),
    );
    if (!owned.ids.size) {
      owned.observer?.disconnect();
      byAttribute.delete(attribute);
    }
  };
}

/**
 * The element of `host` that takes the focus: the focused element inside it, else the host when
 * it is focusable, else its first focusable descendant, else the host. A description added to a
 * component host such as `star-button` then reaches the native button inside it.
 */
export function ɵstarFocusTarget(host: HTMLElement): HTMLElement {
  const active = host.ownerDocument?.activeElement;
  if (active instanceof HTMLElement && host.contains(active)) return active;
  if (host.matches(ɵSTAR_FOCUSABLE)) return host;
  return host.querySelector<HTMLElement>(ɵSTAR_FOCUSABLE) ?? host;
}
