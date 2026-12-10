import { Component, effect, inject, Injector } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { StarDialogPoint, StarDialogRef, StarDialogService } from '@star-ng/ui/dialog';

// jsdom has no HTMLDialogElement methods. Minimal stand-ins (real browsers implement these).
const dialogProto = HTMLDialogElement.prototype as Partial<HTMLDialogElement>;
dialogProto.showModal ??= function (this: HTMLDialogElement) {
  this.setAttribute('open', '');
};
dialogProto.show ??= dialogProto.showModal;
dialogProto.close ??= function (this: HTMLDialogElement) {
  if (!this.hasAttribute('open')) return;
  this.removeAttribute('open');
  this.dispatchEvent(new Event('close'));
};

/** jsdom has no layout: the dialog measures as this box (window 1024 x 768). */
const BOX = { left: 100, top: 50, width: 300, height: 200 };

const settle = async () => {
  for (let i = 0; i < 3; i++) {
    TestBed.tick();
    await new Promise((resolve) => setTimeout(resolve));
  }
};

function key(target: Element, name: string, init: KeyboardEventInit = {}): void {
  target.dispatchEvent(
    new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true, ...init }),
  );
}

@Component({ template: `<p>Order ORD-1042</p>` })
class OrderContent {
  readonly ref = inject(StarDialogRef);
}

async function open() {
  const dialogs = TestBed.inject(StarDialogService);
  const ref = dialogs.open(OrderContent, {
    header: 'Order',
    draggable: true,
    resizable: true,
    maximizable: true,
  });
  await settle();
  const dialog = [...document.querySelectorAll<HTMLDialogElement>('dialog[open]')].at(-1)!;
  dialog.getBoundingClientRect = () => DOMRect.fromRect({ x: BOX.left, y: BOX.top, ...BOX });
  return { ref, dialog };
}

describe('StarDialogRef state signals', () => {
  it('starts with no position, no size and not maximized', async () => {
    const { ref } = await open();
    expect(ref.position()).toBeNull();
    expect(ref.size()).toBeNull();
    expect(ref.maximized()).toBe(false);
    ref.close();
    await settle();
  });

  it('follows a keyboard move and a keyboard resize', async () => {
    const { ref, dialog } = await open();
    key(dialog.querySelector('[aria-label="Move dialog"]')!, 'ArrowRight', { altKey: true });
    await settle();
    expect(ref.position()).toEqual({ x: 110, y: 50 });

    key(dialog.querySelector('[aria-label="Resize dialog"]')!, 'ArrowDown', { shiftKey: true });
    await settle();
    expect(ref.size()).toEqual({ width: 300, height: 210 });
    ref.close();
    await settle();
  });

  it('follows the maximize and restore button', async () => {
    const { ref, dialog } = await open();
    const button = () => dialog.querySelector<HTMLButtonElement>('.star-dialog__maximize')!;
    button().click();
    await settle();
    expect(ref.maximized()).toBe(true);
    button().click();
    await settle();
    expect(ref.maximized()).toBe(false);
    ref.close();
    await settle();
  });

  it('is readable from the opened component and works in an effect', async () => {
    const { ref, dialog } = await open();
    const seen: (StarDialogPoint | null)[] = [];
    const watcher = effect(() => seen.push(ref.position()), {
      injector: TestBed.inject(Injector),
    });
    await settle();
    key(dialog.querySelector('[aria-label="Move dialog"]')!, 'ArrowDown', { altKey: true });
    await settle();
    expect(seen).toEqual([null, { x: 100, y: 60 }]);
    // The signals are read-only.
    expect('set' in ref.position).toBe(false);
    watcher.destroy();
    ref.close();
    await settle();
  });
});
