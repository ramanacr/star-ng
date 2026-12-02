/**
 * Runs the command of a chosen menu item once the menus have closed. Not public API.
 *
 * `CdkMenuItem` emits `triggered` first and closes the menus (and returns the focus to the
 * trigger) right after it. A command that ran at once and opened another popup lost it: the
 * second menu closed the first one, then the close of the first menu moved the focus back to its
 * trigger, and the second menu closed when the focus left it, so both were gone and the focus was
 * on `body` (a dialog remembered the removed item as the place to return the focus to). The
 * microtask runs after the close, still in the same event: close, return the focus, then run the
 * command, the same order as the overflow panel of `star-editor` and the flyout of `star-ribbon`.
 */
export function starRunAfterMenuClose(run: () => void): void {
  queueMicrotask(run);
}
