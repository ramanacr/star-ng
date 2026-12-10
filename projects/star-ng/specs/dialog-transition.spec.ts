import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  provideStarDialogDefaults,
  StarConfirmHost,
  StarConfirmService,
  StarDialog,
  StarDialogService,
  StarDialogTransition,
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

const settle = async () => {
  for (let i = 0; i < 3; i++) {
    TestBed.tick();
    await new Promise((resolve) => setTimeout(resolve));
  }
};

@Component({
  imports: [StarDialog],
  template: `<star-dialog header="Details" [visible]="true" [transition]="transition()"
    >Body</star-dialog
  >`,
})
class Bound {
  readonly transition = signal<StarDialogTransition>('scale');
}

@Component({
  imports: [StarDialog],
  template: `<star-dialog header="Details" [visible]="true">Body</star-dialog>`,
})
class Unbound {}

@Component({ imports: [StarConfirmHost], template: `<star-confirm-host />` })
class ConfirmShell {}

@Component({ template: `<p>Opened</p>` })
class Content {}

const PRESETS = ['fade', 'zoom', 'slide', 'none'] as const;

function presetClasses(dialog: HTMLElement): string[] {
  return [...dialog.classList].filter((name) => name.startsWith('star-dialog--transition-'));
}

describe('dialog transition', () => {
  it('has no preset class for scale (the default), and one class per other preset', async () => {
    const fixture = TestBed.createComponent(Bound);
    await settle();
    const dialog = (fixture.nativeElement as HTMLElement).querySelector('dialog')!;
    expect(presetClasses(dialog)).toEqual([]);
    for (const preset of PRESETS) {
      fixture.componentInstance.transition.set(preset);
      await settle();
      expect(presetClasses(dialog)).toEqual([`star-dialog--transition-${preset}`]);
    }
  });

  it('takes the default of provideStarDialogDefaults', async () => {
    TestBed.configureTestingModule({
      providers: [provideStarDialogDefaults({ transition: 'fade' })],
    });
    const fixture = TestBed.createComponent(Unbound);
    await settle();
    const dialog = (fixture.nativeElement as HTMLElement).querySelector('dialog')!;
    expect(presetClasses(dialog)).toEqual(['star-dialog--transition-fade']);
  });

  it('passes the transition of StarDialogService.open, else the default', async () => {
    TestBed.configureTestingModule({
      providers: [provideStarDialogDefaults({ transition: 'zoom' })],
    });
    const dialogs = TestBed.inject(StarDialogService);
    const slide = dialogs.open(Content, { header: 'Slide', transition: 'slide' });
    await settle();
    const opened = () => [...document.querySelectorAll<HTMLElement>('dialog[open]')];
    expect(presetClasses(opened().at(-1)!)).toEqual(['star-dialog--transition-slide']);
    slide.close();
    await settle();
    const fallback = dialogs.open(Content, { header: 'Default' });
    await settle();
    expect(presetClasses(opened().at(-1)!)).toEqual(['star-dialog--transition-zoom']);
    fallback.close();
    await settle();
  });

  it('passes the transition of a confirm request and keeps it for the exit', async () => {
    const fixture = TestBed.createComponent(ConfirmShell);
    await settle();
    const confirm = TestBed.inject(StarConfirmService);
    const dialog = (fixture.nativeElement as HTMLElement).querySelector('dialog')!;
    const answer = confirm.ask({ message: 'Discard the draft?', transition: 'zoom' });
    await settle();
    expect(dialog.open).toBe(true);
    expect(presetClasses(dialog)).toEqual(['star-dialog--transition-zoom']);
    confirm.settle(true);
    await answer;
    await settle();
    // The exit runs with the motion of the entry.
    expect(presetClasses(dialog)).toEqual(['star-dialog--transition-zoom']);

    const notice = confirm.alert({ message: 'Saved.', transition: 'none' });
    await settle();
    expect(presetClasses(dialog)).toEqual(['star-dialog--transition-none']);
    confirm.settle(true);
    await notice;
  });
});
