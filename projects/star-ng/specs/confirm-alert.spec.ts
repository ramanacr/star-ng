import { Component, ElementRef, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideStarUiText } from '@star-ng/ui/core';
import { StarConfirmHost, StarConfirmService } from '@star-ng/ui/dialog';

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

afterEach(() => document.querySelectorAll('.cdk-overlay-container').forEach((n) => n.remove()));

@Component({
  imports: [StarConfirmHost],
  template: `
    <button type="button" #target>Export</button>
    <star-confirm-host />
  `,
})
class Host {
  readonly target = viewChild.required<ElementRef<HTMLButtonElement>>('target');
}

const settle = async () => {
  for (let i = 0; i < 3; i++) {
    TestBed.tick();
    await new Promise((resolve) => setTimeout(resolve));
  }
};

async function setup() {
  const fixture = TestBed.createComponent(Host);
  await fixture.whenStable();
  const confirm = TestBed.inject(StarConfirmService);
  const dialog = () =>
    (fixture.nativeElement as HTMLElement).querySelector<HTMLDialogElement>('dialog[open]');
  const popup = () => document.querySelector<HTMLElement>('.star-popover');
  const footerButtons = (root: HTMLElement | null) =>
    [
      ...(root?.querySelectorAll('.star-dialog__footer button, .star-confirm__actions button') ??
        []),
    ].map((b) => b as HTMLButtonElement);
  return {
    fixture,
    confirm,
    dialog,
    popup,
    footerButtons,
    target: fixture.componentInstance.target(),
  };
}

describe('confirm alert', () => {
  it('shows a message with one OK button that gets the first focus, and resolves on it', async () => {
    const { confirm, dialog, footerButtons } = await setup();
    let done = false;
    const result = confirm.alert('The export is ready.', 'Export').then(() => (done = true));
    await settle();
    expect(dialog()?.textContent).toContain('The export is ready.');
    expect(dialog()?.textContent).toContain('Export');
    const buttons = footerButtons(dialog());
    expect(buttons.map((b) => b.textContent?.trim())).toEqual(['OK']);
    expect(dialog()!.querySelector('star-button[data-autofocus]')?.textContent?.trim()).toBe('OK');
    expect(done).toBe(false);
    buttons[0].click();
    await result;
    expect(done).toBe(true);
    await settle();
    expect(dialog()).toBeNull();
  });

  it('resolves when it is dismissed too', async () => {
    const { confirm } = await setup();
    const result = confirm.alert('Saved.');
    await settle();
    confirm.settle(false);
    await expect(result).resolves.toBeUndefined();
  });

  it('takes the options of ask: header, icon, acceptLabel and acceptVariant', async () => {
    const { confirm, dialog, footerButtons } = await setup();
    const result = confirm.alert({
      header: 'Session expired',
      message: 'Sign in again to continue.',
      icon: 'ph-bold ph-lock',
      acceptLabel: 'Sign in',
      severity: 'danger',
    });
    await settle();
    expect(dialog()!.querySelector('.ph-lock')).not.toBeNull();
    const [button] = footerButtons(dialog());
    expect(button.textContent?.trim()).toBe('Sign in');
    expect(button.className).toContain('star-btn--danger');
    button.click();
    await result;
  });

  it('describes the alertdialog with its message when a header names it (#36)', async () => {
    const { confirm, dialog, footerButtons } = await setup();
    const result = confirm.alert({ header: 'Session expired', message: 'Sign in again.' });
    await settle();
    const box = dialog()!;
    expect(box.getAttribute('role')).toBe('alertdialog');
    const describedBy = box.getAttribute('aria-describedby');
    expect(describedBy).toBeTruthy();
    expect(document.getElementById(describedBy!)?.textContent?.trim()).toBe('Sign in again.');
    footerButtons(box)[0].click();
    await result;

    // Without a header the message is the name: no description repeats it.
    const named = confirm.alert('Saved.');
    await settle();
    expect(dialog()!.getAttribute('aria-label')).toBe('Saved.');
    expect(dialog()!.hasAttribute('aria-describedby')).toBe(false);
    footerButtons(dialog())[0].click();
    await named;
  });

  it('shows in a popup next to target', async () => {
    const { confirm, popup, footerButtons, target } = await setup();
    const result = confirm.alert({ message: 'Copied to the clipboard.', target });
    await settle();
    expect(popup()?.textContent).toContain('Copied to the clipboard.');
    const buttons = footerButtons(popup());
    expect(buttons.map((b) => b.textContent?.trim())).toEqual(['OK']);
    buttons[0].click();
    await result;
  });

  it('labels the button with alertAccept of the UI text; ask keeps accept', async () => {
    TestBed.configureTestingModule({ providers: [provideStarUiText({ alertAccept: 'Got it' })] });
    const { confirm, dialog, footerButtons } = await setup();
    const alerted = confirm.alert('Done.');
    await settle();
    expect(footerButtons(dialog()).map((b) => b.textContent?.trim())).toEqual(['Got it']);
    confirm.settle(true);
    await alerted;
    await settle();

    const asked = confirm.ask({ message: 'Continue?' });
    await settle();
    expect(footerButtons(dialog()).map((b) => b.textContent?.trim())).toEqual([
      'Cancel',
      'Confirm',
    ]);
    confirm.settle(true);
    await asked;
  });
});
