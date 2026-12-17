import { Component, PLATFORM_ID, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { StarDialog } from '@star-ng/ui/dialog';
import { StarSelect } from '@star-ng/ui/select';
import { StarAutoFocus } from '@star-ng/ui/utility';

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

/** jsdom has no layout and no ResizeObserver: a stand-in whose callbacks the tests run. */
class FakeResizeObserver {
  static readonly all = new Set<FakeResizeObserver>();
  constructor(private readonly callback: () => void) {
    FakeResizeObserver.all.add(this);
  }
  observe(): void {
    // Not needed.
  }
  disconnect(): void {
    FakeResizeObserver.all.delete(this);
  }
  /** Runs every observer, as the browser does after a change of size. */
  static flush(): void {
    for (const observer of [...FakeResizeObserver.all]) observer.callback();
  }
}

@Component({
  imports: [StarAutoFocus],
  template: `
    <button type="button" class="other">Other</button>
    <input class="other-input" aria-label="Search" />
    @if (shown()) {
      <input
        class="target"
        aria-label="Name"
        value="Order 1042"
        [starAutoFocus]="on()"
        [selectText]="select()"
      />
    }
    <div [hidden]="hidden()">
      <input class="later" aria-label="Note" [starAutoFocus]="laterOn()" />
    </div>
  `,
})
class Host {
  readonly shown = signal(false);
  readonly on = signal(true);
  readonly select = signal(false);
  readonly hidden = signal(true);
  readonly laterOn = signal(true);
}

function setup() {
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  const root = fixture.nativeElement as HTMLElement;
  document.body.appendChild(root);
  const query = <T extends HTMLElement>(selector: string) => root.querySelector<T>(selector);
  return { fixture, host: fixture.componentInstance, root, query };
}

describe('starAutoFocus', () => {
  beforeEach(() => {
    vi.stubGlobal('ResizeObserver', FakeResizeObserver);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    FakeResizeObserver.all.clear();
    (document.activeElement as HTMLElement | null)?.blur?.();
  });

  it('focuses an element that @if adds, after it is rendered', () => {
    const { fixture, host, query } = setup();
    query<HTMLButtonElement>('.other')!.focus();
    host.shown.set(true);
    fixture.detectChanges();
    const target = query<HTMLInputElement>('.target')!;
    expect(document.activeElement).toBe(target);
    expect(target.hasAttribute('data-autofocus')).toBe(true);
    // No text selection without selectText.
    expect(target.selectionStart).toBe(target.selectionEnd);
  });

  it('selectText selects the text of the input', () => {
    const { fixture, host, query } = setup();
    host.select.set(true);
    host.shown.set(true);
    fixture.detectChanges();
    const target = query<HTMLInputElement>('.target')!;
    expect(document.activeElement).toBe(target);
    expect(target.selectionStart).toBe(0);
    expect(target.selectionEnd).toBe('Order 1042'.length);
  });

  it('does nothing with [starAutoFocus]="false", and focuses when it turns true', () => {
    const { fixture, host, query } = setup();
    const other = query<HTMLButtonElement>('.other')!;
    other.focus();
    host.on.set(false);
    host.shown.set(true);
    fixture.detectChanges();
    const target = query<HTMLInputElement>('.target')!;
    expect(document.activeElement).toBe(other);
    expect(target.hasAttribute('data-autofocus')).toBe(false);
    host.on.set(true);
    fixture.detectChanges();
    expect(document.activeElement).toBe(target);
  });

  it('waits until a hidden element is visible, then focuses it once per appearance', () => {
    const { fixture, host, query } = setup();
    const later = query<HTMLInputElement>('.later')!;
    expect(document.activeElement).not.toBe(later);
    host.hidden.set(false);
    fixture.detectChanges();
    FakeResizeObserver.flush();
    expect(document.activeElement).toBe(later);

    // Once: the user moves on, a new size of the visible field does not take the focus back.
    const other = query<HTMLButtonElement>('.other')!;
    other.focus();
    FakeResizeObserver.flush();
    expect(document.activeElement).toBe(other);

    // Hidden and shown again: a new appearance (the focus did not move while it was hidden).
    host.hidden.set(true);
    fixture.detectChanges();
    FakeResizeObserver.flush();
    host.hidden.set(false);
    fixture.detectChanges();
    FakeResizeObserver.flush();
    expect(document.activeElement).toBe(later);
  });

  it('does not steal the focus when the user moved it before the element became visible', () => {
    const { fixture, host, query } = setup();
    const search = query<HTMLInputElement>('.other-input')!;
    search.focus();
    host.hidden.set(false);
    fixture.detectChanges();
    FakeResizeObserver.flush();
    expect(document.activeElement).toBe(search);
  });

  it('turning the input false cancels a pending focus', () => {
    const { fixture, host, query } = setup();
    host.laterOn.set(false);
    fixture.detectChanges();
    host.hidden.set(false);
    fixture.detectChanges();
    FakeResizeObserver.flush();
    expect(document.activeElement).not.toBe(query('.later'));
    expect(FakeResizeObserver.all.size).toBe(0);
  });

  it('works without ResizeObserver for an element that is visible when it is rendered', () => {
    vi.stubGlobal('ResizeObserver', undefined);
    const { fixture, host, query } = setup();
    host.shown.set(true);
    fixture.detectChanges();
    expect(document.activeElement).toBe(query('.target'));
  });

  it('does nothing on the server', () => {
    TestBed.configureTestingModule({ providers: [{ provide: PLATFORM_ID, useValue: 'server' }] });
    const { fixture, host, query } = setup();
    host.shown.set(true);
    host.hidden.set(false);
    fixture.detectChanges();
    FakeResizeObserver.flush();
    expect(document.activeElement).not.toBe(query('.target'));
    expect(document.activeElement).not.toBe(query('.later'));
    expect(FakeResizeObserver.all.size).toBe(0);
  });
});

@Component({
  imports: [StarAutoFocus, StarSelect],
  template: `<star-select starAutoFocus ariaLabel="City" [options]="cities" />`,
})
class SelectHost {
  readonly cities = ['Berlin', 'Lisbon'];
}

describe('starAutoFocus on a control host', () => {
  it('focuses the focusable element inside star-select', () => {
    const fixture = TestBed.createComponent(SelectHost);
    document.body.appendChild(fixture.nativeElement);
    fixture.detectChanges();
    const combobox = (fixture.nativeElement as HTMLElement).querySelector('[role="combobox"]');
    expect(combobox).not.toBeNull();
    expect(document.activeElement).toBe(combobox);
  });
});

@Component({
  imports: [StarAutoFocus, StarDialog],
  template: `
    <button type="button" class="opener">Sign in</button>
    <star-dialog [(visible)]="open" header="Sign in" [focusOnShow]="focusOnShow()">
      <input class="user" aria-label="User" />
      <input class="email" aria-label="E-mail" value="ana@example.com" starAutoFocus selectText />
    </star-dialog>
  `,
})
class DialogHost {
  readonly open = signal(false);
  readonly focusOnShow = signal(true);
}

describe('starAutoFocus inside star-dialog', () => {
  beforeEach(() => vi.stubGlobal('ResizeObserver', FakeResizeObserver));
  afterEach(() => {
    vi.unstubAllGlobals();
    FakeResizeObserver.all.clear();
  });

  function open(focusOnShow = true) {
    const fixture = TestBed.createComponent(DialogHost);
    document.body.appendChild(fixture.nativeElement);
    fixture.componentInstance.focusOnShow.set(focusOnShow);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    const opener = root.querySelector<HTMLButtonElement>('.opener')!;
    const email = root.querySelector<HTMLInputElement>('.email')!;
    // Hidden in the closed dialog: no focus yet.
    expect(document.activeElement).not.toBe(email);
    opener.focus();
    fixture.componentInstance.open.set(true);
    fixture.detectChanges();
    return { fixture, root, email };
  }

  it('the dialog focuses the marked element when it opens; the directive selects the text', () => {
    const { email } = open();
    // The dialog moved the focus in its open step (data-autofocus).
    expect(document.activeElement).toBe(email);
    FakeResizeObserver.flush();
    expect(document.activeElement).toBe(email);
    expect(email.selectionStart).toBe(0);
    expect(email.selectionEnd).toBe(email.value.length);
  });

  it('with focusOnShow false the dialog box takes the focus, then the directive moves it', () => {
    const { root, email } = open(false);
    expect(document.activeElement).toBe(root.querySelector('dialog'));
    FakeResizeObserver.flush();
    expect(document.activeElement).toBe(email);
  });
});
