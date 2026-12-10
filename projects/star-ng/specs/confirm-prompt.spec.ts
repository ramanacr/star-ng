import { Component, ElementRef, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideStarNg } from '@star-ng/ui/core';
import {
  StarConfirmHost,
  StarConfirmService,
  StarConfirmTemplate,
  StarPromptOptions,
} from '@star-ng/ui/dialog';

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
    <button type="button" #target>Rename</button>
    <star-confirm-host />
  `,
})
class Host {
  readonly target = viewChild.required<ElementRef<HTMLButtonElement>>('target');
}

@Component({
  imports: [StarConfirmHost, StarConfirmTemplate],
  template: `
    <button type="button" #target>Rename</button>
    <star-confirm-host>
      <ng-template starConfirmTemplate="footer" let-accept="accept" let-reject="reject">
        <button type="button" (click)="accept()">Save</button>
        <button type="button" (click)="reject()">Back</button>
      </ng-template>
    </star-confirm-host>
  `,
})
class FooterHost extends Host {}

const settle = async () => {
  for (let i = 0; i < 3; i++) {
    TestBed.tick();
    await new Promise((resolve) => setTimeout(resolve));
  }
};

type Surface = 'dialog' | 'popup';

async function open(
  surface: Surface,
  options: Omit<StarPromptOptions, 'target'>,
  host: typeof Host = Host,
) {
  const fixture = TestBed.createComponent(host);
  await fixture.whenStable();
  const confirm = TestBed.inject(StarConfirmService);
  const target = fixture.componentInstance.target();
  target.nativeElement.focus();
  let answer: string | null | undefined;
  const result = confirm
    .prompt(surface === 'popup' ? { ...options, target } : options)
    .then((value) => (answer = value));
  await settle();
  const root = () =>
    surface === 'popup'
      ? document.querySelector<HTMLElement>('.star-popover')
      : (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>('dialog[open]');
  const input = () => root()?.querySelector<HTMLInputElement>('input.star-confirm__input') ?? null;
  const error = () => root()?.querySelector<HTMLElement>('.star-confirm__error') ?? null;
  const button = (label: string) =>
    [...(root()?.querySelectorAll('button') ?? [])].find((b) => b.textContent?.trim() === label)!;
  const type = async (value: string) => {
    input()!.value = value;
    input()!.dispatchEvent(new Event('input'));
    await settle();
  };
  const enter = async () => {
    input()!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    await settle();
  };
  const click = async (label: string) => {
    button(label).click();
    await settle();
  };
  return {
    confirm,
    result,
    answer: () => answer,
    root,
    input,
    error,
    button,
    type,
    enter,
    click,
  };
}

describe('confirm prompt', () => {
  for (const surface of ['dialog', 'popup'] as const) {
    describe(surface, () => {
      it('shows the start value and resolves the typed value on accept', async () => {
        const p = await open(surface, { message: 'New name', value: 'report.pdf' });
        expect(p.input()!.value).toBe('report.pdf');
        await p.type('summary.pdf');
        await p.click('Confirm');
        await p.result;
        expect(p.answer()).toBe('summary.pdf');
        expect(p.input()).toBeNull();
      });

      it('accepts with Enter in the field', async () => {
        const p = await open(surface, { message: 'New name' });
        await p.type('draft');
        await p.enter();
        await p.result;
        expect(p.answer()).toBe('draft');
      });

      it('does not accept with Enter while an input method composes text', async () => {
        const p = await open(surface, { message: 'New name' });
        p.input()!.dispatchEvent(
          new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, isComposing: true }),
        );
        await settle();
        expect(p.answer()).toBeUndefined();
        expect(p.input()).not.toBeNull();
        p.confirm.settle(false);
      });

      it('resolves null on reject', async () => {
        const p = await open(surface, { message: 'New name', value: 'kept' });
        await p.click('Cancel');
        await p.result;
        expect(p.answer()).toBeNull();
      });

      it('marks the field, not a button, for the first focus', async () => {
        const p = await open(surface, { message: 'New name' });
        expect(p.input()!.hasAttribute('data-autofocus')).toBe(true);
        expect(p.root()!.querySelectorAll('star-button[data-autofocus]').length).toBe(0);
        p.confirm.settle(false);
      });

      it('names the field by the message, or by the label', async () => {
        const p = await open(surface, { message: 'Name of the copy' });
        const labelledBy = p.input()!.getAttribute('aria-labelledby')!;
        expect(document.getElementById(labelledBy)?.textContent?.trim()).toBe('Name of the copy');
        p.confirm.settle(false);
        await settle();

        const q = await open(surface, { message: 'Copy the file', label: 'File name' });
        expect(q.input()!.hasAttribute('aria-labelledby')).toBe(false);
        const label = q.root()!.querySelector('label')!;
        expect(label.textContent?.trim()).toBe('File name');
        expect(label.htmlFor).toBe(q.input()!.id);
        q.confirm.settle(false);
      });

      it('passes type, placeholder, maxLength and autocomplete to the input', async () => {
        const p = await open(surface, {
          message: 'Email',
          type: 'email',
          placeholder: 'name@example.com',
          maxLength: 80,
          autocomplete: 'email',
          required: true,
        });
        const input = p.input()!;
        expect(input.type).toBe('email');
        expect(input.placeholder).toBe('name@example.com');
        expect(input.maxLength).toBe(80);
        expect(input.getAttribute('autocomplete')).toBe('email');
        expect(input.getAttribute('aria-required')).toBe('true');
        p.confirm.settle(false);
      });

      it('keeps a required question open with an error until a value is typed', async () => {
        const p = await open(surface, { message: 'New name', required: true, value: '  ' });
        await p.click('Confirm');
        expect(p.answer()).toBeUndefined();
        expect(p.error()?.textContent?.trim()).toBe('Enter a value.');
        expect(p.error()?.getAttribute('role')).toBe('alert');
        expect(p.input()!.getAttribute('aria-invalid')).toBe('true');
        expect(p.input()!.getAttribute('aria-describedby')).toBe(p.error()!.id);
        expect(document.activeElement).toBe(p.input());

        await p.type('final');
        expect(p.error()).toBeNull();
        expect(p.input()!.hasAttribute('aria-invalid')).toBe(false);
        await p.enter();
        await p.result;
        expect(p.answer()).toBe('final');
      });

      it('shows the text that validate returns and accepts once it returns null', async () => {
        const validate = vi.fn((value: string) =>
          /^[\w.-]+$/.test(value) ? null : 'Use letters, digits, dots and dashes.',
        );
        const p = await open(surface, { message: 'File name', validate });
        await p.type('my file');
        await p.enter();
        expect(p.answer()).toBeUndefined();
        expect(p.error()?.textContent?.trim()).toBe('Use letters, digits, dots and dashes.');
        expect(validate).toHaveBeenCalledWith('my file');

        await p.type('my-file');
        await p.click('Confirm');
        await p.result;
        expect(p.answer()).toBe('my-file');
      });
    });
  }

  it('validates the accept of a custom footer', async () => {
    const p = await open('dialog', { message: 'New name', required: true }, FooterHost);
    await p.click('Save');
    expect(p.answer()).toBeUndefined();
    expect(p.error()).not.toBeNull();
    await p.type('ok');
    await p.click('Save');
    await p.result;
    expect(p.answer()).toBe('ok');
  });

  it('settle(true) accepts the current value without validation', async () => {
    const p = await open('dialog', { message: 'New name', value: 'start', required: true });
    await p.type('');
    p.confirm.settle(true);
    await p.result;
    expect(p.answer()).toBe('');
  });

  it('queues a prompt after a question, each with its own answer', async () => {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const confirm = TestBed.inject(StarConfirmService);
    const asked = confirm.ask({ message: 'Continue?' });
    const prompted = confirm.prompt({ message: 'Name', value: 'A' });
    await settle();
    const dialog = () => (fixture.nativeElement as HTMLElement).querySelector('dialog[open]')!;
    expect(dialog().querySelector('input')).toBeNull();
    confirm.settle(true);
    await settle();
    expect(dialog().querySelector<HTMLInputElement>('input')!.value).toBe('A');
    confirm.settle(true);
    expect(await asked).toBe(true);
    expect(await prompted).toBe('A');
  });

  it('follows inputVariant filled of provideStarNg', async () => {
    TestBed.configureTestingModule({ providers: [provideStarNg({ inputVariant: 'filled' })] });
    const p = await open('dialog', { message: 'New name' });
    expect(p.input()!.classList).toContain('star-confirm__input--filled');
    p.confirm.settle(false);
  });
});
