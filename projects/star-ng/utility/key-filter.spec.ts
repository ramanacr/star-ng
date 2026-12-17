import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { form } from '@angular/forms/signals';
import { provideStarUiText, StarAnnouncer } from '@star-ng/ui/core';
import { STAR_UI_TEXT_DE } from '@star-ng/ui/i18n/de';
import {
  StarKeyFilter,
  starKeyFilterAllowed,
  StarKeyFilterRule,
  starKeyFilterValidator,
} from '@star-ng/ui/utility';
import { starKeyFilterAllows, starKeyFilterClean } from './key-filter-rules';

@Component({
  imports: [StarKeyFilter, ReactiveFormsModule],
  template: `
    <input
      aria-label="Value"
      [attr.type]="type()"
      [attr.maxlength]="maxlength()"
      [starKeyFilter]="rule()"
      [validateOnly]="validateOnly()"
      [announceRefused]="announce()"
      [refusedMessage]="refusedMessage()"
      [formControl]="control"
      (validChange)="valid.set($event)"
    />
  `,
})
class Host {
  readonly rule = signal<StarKeyFilterRule>('int');
  readonly validateOnly = signal(false);
  readonly announce = signal(false);
  readonly refusedMessage = signal<string | null>(null);
  readonly type = signal('text');
  readonly maxlength = signal<number | null>(null);
  readonly control = new FormControl('');
  readonly valid = signal<boolean | null>(null);
}

function setup(
  rule: StarKeyFilterRule = 'int',
  validateOnly = false,
  extra: { type?: string; maxlength?: number } = {},
) {
  const fixture = TestBed.createComponent(Host);
  fixture.componentInstance.rule.set(rule);
  fixture.componentInstance.validateOnly.set(validateOnly);
  if (extra.type) fixture.componentInstance.type.set(extra.type);
  if (extra.maxlength) fixture.componentInstance.maxlength.set(extra.maxlength);
  fixture.detectChanges();
  const input = fixture.nativeElement.querySelector('input') as HTMLInputElement;
  return { fixture, input, host: fixture.componentInstance };
}

/** Fires `beforeinput` and returns true when the directive blocked it. */
function type(input: HTMLInputElement, data: string, init: Partial<InputEventInit> = {}): boolean {
  const event = new InputEvent('beforeinput', {
    data,
    inputType: 'insertText',
    cancelable: true,
    bubbles: true,
    ...init,
  });
  input.dispatchEvent(event);
  return event.defaultPrevented;
}

function paste(input: HTMLInputElement, text: string, name = 'paste'): boolean {
  const event = new Event(name, { cancelable: true, bubbles: true });
  const data = { getData: () => text };
  Object.defineProperty(event, 'clipboardData', { value: data });
  Object.defineProperty(event, 'dataTransfer', { value: data });
  input.dispatchEvent(event);
  return event.defaultPrevented;
}

describe('starKeyFilter presets', () => {
  const cases: [StarKeyFilterRule, string, string][] = [
    ['int', '-120', '1.5'],
    ['pint', '120', '-1'],
    ['num', '-1.5,2', '1e5'],
    ['pnum', '1.5,2', '-1.5'],
    ['money', "1'250.00", '$5'],
    ['hex', 'C0ffee', 'g'],
    ['alpha', 'Zoë_München', 'a1'],
    ['alpha', 'Zoé', '-'],
    ['alphanum', 'Order_42', 'a-b'],
    ['alphanum', 'नमस्ते1', '!'],
    ['email', 'ana.ruiz+b@example.com', 'a b'],
    [/[A-Z]/, 'ABC', 'abc'],
  ];
  for (const [rule, ok, bad] of cases) {
    it(`${rule}: allows "${ok}" and blocks "${bad}"`, () => {
      expect(starKeyFilterAllows(rule, ok)).toBe(true);
      expect(starKeyFilterAllows(rule, bad)).toBe(false);
    });
  }

  it('starKeyFilterClean keeps the allowed characters', () => {
    expect(starKeyFilterClean('int', 'a1b2-3')).toBe('12-3');
    expect(starKeyFilterClean(/[a-z]/g, 'a1b')).toBe('ab');
  });
});

describe('starKeyFilter directive', () => {
  it('blocks a key that the filter does not allow', () => {
    const { input } = setup('int');
    expect(type(input, '7')).toBe(false);
    expect(type(input, 'x')).toBe(true);
    // Deleting is never blocked.
    expect(type(input, '', { inputType: 'deleteContentBackward', data: null })).toBe(false);
  });

  it('inserts only the allowed characters of a paste', () => {
    const { input, host } = setup('int');
    input.value = '1';
    input.setSelectionRange(1, 1);
    expect(paste(input, '2a3')).toBe(true);
    expect(input.value).toBe('123');
    expect(host.control.value).toBe('123');
    // A clean paste goes through as usual.
    expect(paste(input, '45')).toBe(false);
  });

  it('filters a paste on type="email" and type="number", which have no selection API', () => {
    const email = setup('email', false, { type: 'email' });
    email.input.value = 'ana';
    expect(() => paste(email.input, '@exa mple.com')).not.toThrow();
    expect(email.input.value).toBe('ana@example.com');
    expect(email.host.control.value).toBe('ana@example.com');

    TestBed.resetTestingModule();
    const number = setup('int', false, { type: 'number' });
    number.input.value = '1';
    expect(() => paste(number.input, '2a')).not.toThrow();
    expect(number.input.value).toBe('12');
  });

  it('cleans after an IME composition on type="number" without throwing', () => {
    const { input } = setup('int', false, { type: 'number' });
    input.dispatchEvent(new CompositionEvent('compositionstart'));
    Object.defineProperty(input, 'value', { configurable: true, writable: true, value: '1a2' });
    expect(() => input.dispatchEvent(new CompositionEvent('compositionend'))).not.toThrow();
    expect(input.value).toBe('12');
  });

  it('a paste keeps to maxlength (the hex example of the guide)', () => {
    const { input, host } = setup('hex', false, { maxlength: 6 });
    input.value = 'c0f';
    input.setSelectionRange(3, 3);
    expect(paste(input, 'fe-e-aa')).toBe(true);
    expect(input.value).toBe('c0ffee');
    expect(host.control.value).toBe('c0ffee');
  });

  it('filters a drop like a paste', () => {
    const { input } = setup('int');
    input.value = '';
    expect(paste(input, '4x2', 'drop')).toBe(true);
    expect(input.value).toBe('42');
  });

  it('keeps the native move when a drag starts in the same field', () => {
    const { input } = setup('int');
    input.value = '12';
    input.dispatchEvent(new Event('dragstart', { bubbles: true }));
    expect(paste(input, '4x2', 'drop')).toBe(false);
    input.dispatchEvent(new Event('dragend', { bubbles: true }));
    expect(paste(input, '4x2', 'drop')).toBe(true);
  });

  it('never clears or sets a custom validity message of the host app', () => {
    const { input, fixture, host } = setup('int');
    input.setCustomValidity('Taken');
    input.value = '12';
    input.dispatchEvent(new Event('input'));
    host.control.setValue('34');
    fixture.detectChanges();
    expect(input.validationMessage).toBe('Taken');

    host.validateOnly.set(true);
    fixture.detectChanges();
    host.validateOnly.set(false);
    fixture.detectChanges();
    // The directive set no message of its own, so the message of the app stays.
    expect(input.validationMessage).toBe('Taken');
  });

  it('removes its own message when validateOnly ends', () => {
    const { input, fixture, host } = setup('int', true);
    input.value = '1x';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(input.validationMessage).not.toBe('');
    host.validateOnly.set(false);
    fixture.detectChanges();
    expect(input.validationMessage).toBe('');
  });

  it('does not block during IME composition and cleans the value after it', () => {
    const { input, host } = setup('alpha');
    input.dispatchEvent(new CompositionEvent('compositionstart'));
    expect(type(input, 'か1', { inputType: 'insertCompositionText', isComposing: true })).toBe(
      false,
    );
    expect(type(input, '1')).toBe(false);
    input.value = 'かな1';
    input.dispatchEvent(new CompositionEvent('compositionend'));
    expect(input.value).toBe('かな');
    expect(host.control.value).toBe('かな');
    expect(type(input, '1')).toBe(true);
  });

  it('validateOnly does not block and sets an error instead', () => {
    const { input, host, fixture } = setup('int', true);
    expect(type(input, 'x')).toBe(false);
    expect(paste(input, 'x')).toBe(false);
    input.value = '12x';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(host.valid()).toBe(false);
    expect(host.control.hasError('starKeyFilter')).toBe(true);
    expect(input.validationMessage).toBe('The value has a character that is not allowed.');
    expect(input.classList).toContain('star-key-filter--invalid');

    input.value = '12';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(host.valid()).toBe(true);
    expect(host.control.valid).toBe(true);
    expect(input.classList).not.toContain('star-key-filter--invalid');
  });

  it('validateOnly checks a value set by code, and emits only when the result changes', () => {
    const { input, host, fixture } = setup('int', true);
    host.valid.set(null);
    host.control.setValue('1x');
    fixture.detectChanges();
    expect(host.control.hasError('starKeyFilter')).toBe(true);
    expect(input.classList).toContain('star-key-filter--invalid');
    expect(input.validationMessage).not.toBe('');
    expect(host.valid()).toBe(false);
    host.valid.set(null);
    host.control.setValue('2x');
    fixture.detectChanges();
    expect(host.valid()).toBeNull();
    // A new rule checks the value again.
    host.rule.set(/[\dx]/);
    fixture.detectChanges();
    expect(host.control.valid).toBe(true);
    expect(host.valid()).toBe(true);
  });
});

describe('starKeyFilter control keys and shortcuts', () => {
  const keys: [string, KeyboardEventInit][] = [
    ['ArrowLeft', {}],
    ['ArrowRight', {}],
    ['ArrowUp', {}],
    ['Home', {}],
    ['End', {}],
    ['Backspace', {}],
    ['Delete', {}],
    ['Tab', {}],
    ['Tab', { shiftKey: true }],
    ['Enter', {}],
    ['Escape', {}],
    ['a', { ctrlKey: true }],
    ['c', { ctrlKey: true }],
    ['v', { ctrlKey: true }],
    ['x', { ctrlKey: true }],
    ['z', { ctrlKey: true }],
    ['z', { metaKey: true }],
    ['y', { ctrlKey: true }],
  ];
  for (const [key, init] of keys) {
    const name = `${init.ctrlKey ? 'Ctrl+' : ''}${init.metaKey ? 'Meta+' : ''}${init.shiftKey ? 'Shift+' : ''}${key}`;
    it(`never blocks ${name}`, () => {
      const { input } = setup('pint');
      const event = new KeyboardEvent('keydown', { key, cancelable: true, bubbles: true, ...init });
      input.dispatchEvent(event);
      expect(event.defaultPrevented).toBe(false);
    });
  }

  it('never blocks deleting, undo, redo, a line break by the browser or a paste that is clean', () => {
    const { input } = setup('pint');
    for (const inputType of [
      'deleteContentBackward',
      'deleteContentForward',
      'deleteWordBackward',
      'deleteByCut',
      'historyUndo',
      'historyRedo',
    ]) {
      expect(type(input, '', { inputType, data: null })).toBe(false);
    }
    expect(type(input, '', { inputType: 'insertFromPaste', data: null })).toBe(false);
    expect(paste(input, '42')).toBe(false);
  });
});

describe('starKeyFilter announceRefused', () => {
  function announced(rule: StarKeyFilterRule = 'pint') {
    const announce = vi.spyOn(TestBed.inject(StarAnnouncer), 'announce').mockResolvedValue();
    const result = setup(rule);
    return { ...result, announce };
  }

  it('is off by default', () => {
    const { input, announce } = announced();
    expect(type(input, 'x')).toBe(true);
    expect(paste(input, '1x')).toBe(true);
    expect(announce).not.toHaveBeenCalled();
  });

  it('announces a refused key, a filtered paste and a filtered drop politely', () => {
    const { input, host, fixture, announce } = announced();
    host.announce.set(true);
    fixture.detectChanges();
    expect(type(input, '5')).toBe(false);
    expect(announce).not.toHaveBeenCalled();
    expect(type(input, '-')).toBe(true);
    expect(announce).toHaveBeenLastCalledWith(
      'A character that is not allowed was left out.',
      'polite',
      { source: 'starKeyFilter' },
    );
    expect(paste(input, '1-2')).toBe(true);
    expect(paste(input, '3a', 'drop')).toBe(true);
    expect(announce).toHaveBeenCalledTimes(3);
    // A clean paste says nothing.
    expect(paste(input, '42')).toBe(false);
    expect(announce).toHaveBeenCalledTimes(3);
  });

  it('announces when an IME composition is cleaned', () => {
    const { input, host, fixture, announce } = announced('alpha');
    host.announce.set(true);
    fixture.detectChanges();
    input.dispatchEvent(new CompositionEvent('compositionstart'));
    input.value = 'かな1';
    input.dispatchEvent(new CompositionEvent('compositionend'));
    expect(announce).toHaveBeenCalledTimes(1);
  });

  it('uses refusedMessage, and says nothing with validateOnly', () => {
    const { input, host, fixture, announce } = announced();
    host.announce.set(true);
    host.refusedMessage.set('Digits only');
    fixture.detectChanges();
    type(input, 'x');
    expect(announce).toHaveBeenLastCalledWith('Digits only', 'polite', { source: 'starKeyFilter' });
    host.validateOnly.set(true);
    fixture.detectChanges();
    announce.mockClear();
    expect(type(input, 'x')).toBe(false);
    expect(announce).not.toHaveBeenCalled();
  });

  it('reads the keyFilterRefused UI text (German pack)', () => {
    TestBed.configureTestingModule({ providers: [provideStarUiText(STAR_UI_TEXT_DE)] });
    const { input, host, fixture, announce } = announced();
    host.announce.set(true);
    fixture.detectChanges();
    type(input, 'x');
    expect(announce).toHaveBeenLastCalledWith(
      'Ein unzulässiges Zeichen wurde ausgelassen.',
      'polite',
      { source: 'starKeyFilter' },
    );
  });
});

describe('starKeyFilter validators', () => {
  it('starKeyFilterValidator gives reactive forms the error starKeyFilter', () => {
    const control = new FormControl<string | number | null>('', [starKeyFilterValidator('pint')]);
    expect(control.valid).toBe(true);
    control.setValue('12');
    expect(control.valid).toBe(true);
    control.setValue('-12');
    expect(control.errors).toEqual({ starKeyFilter: true });
    control.setValue(42);
    expect(control.valid).toBe(true);
    control.setValue(null);
    expect(control.valid).toBe(true);
    const custom = new FormControl('AB1', [starKeyFilterValidator(/[A-Z]/)]);
    expect(custom.hasError('starKeyFilter')).toBe(true);
  });

  it('starKeyFilterAllowed is a Signal Forms rule (error kind starKeyFilter)', () => {
    const model = signal({ code: 'c0ffee', port: '8080' });
    const order = TestBed.runInInjectionContext(() =>
      form(model, (path) => {
        starKeyFilterAllowed(path.code, 'hex');
        starKeyFilterAllowed(path.port, 'pint', { message: () => 'Digits only' });
      }),
    );
    expect(order.code().valid()).toBe(true);
    expect(order.port().valid()).toBe(true);
    model.set({ code: 'xyz', port: '-1' });
    expect(order.code().errors()).toEqual([
      expect.objectContaining({
        kind: 'starKeyFilter',
        message: 'The value has a character that is not allowed.',
      }),
    ]);
    expect(order.port().errors()).toEqual([
      expect.objectContaining({ kind: 'starKeyFilter', message: 'Digits only' }),
    ]);
  });
});
