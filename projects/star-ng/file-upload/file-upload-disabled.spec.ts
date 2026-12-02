import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { StarFileUpload } from './file-upload';

@Component({
  imports: [StarFileUpload],
  template: `<star-file-upload [disabled]="disabled()" />`,
})
class Host {
  readonly disabled = signal(false);
}

describe('StarFileUpload disabled drop zone', () => {
  it('marks the drop zone as a disabled group, so its dimmed text is part of an inactive control', async () => {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const zone = () => (fixture.nativeElement as HTMLElement).querySelector('.star-upload__zone')!;
    expect(zone().getAttribute('role')).toBe('group');
    expect(zone().hasAttribute('aria-disabled')).toBe(false);
    fixture.componentInstance.disabled.set(true);
    await fixture.whenStable();
    expect(zone().getAttribute('aria-disabled')).toBe('true');
  });
});
