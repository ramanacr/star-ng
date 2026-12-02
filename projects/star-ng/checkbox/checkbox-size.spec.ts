import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { StarCheckbox } from './checkbox';

// The size of the box. jsdom has no layout, so these tests read the host class that the rules of
// `_choice.scss` match; the box itself is measured in the browser by `e2e/control-sizes.spec.ts`.

@Component({
  imports: [StarCheckbox],
  template: `
    <star-checkbox id="default">Default</star-checkbox>
    <star-checkbox id="sized" [size]="size()">Sized</star-checkbox>
  `,
})
class Host {
  readonly size = signal<'sm' | 'md'>('sm');
}

describe('checkbox size', () => {
  it('is md by default, without a size class', async () => {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const host = fixture.nativeElement.querySelector('#default') as HTMLElement;
    expect(host.classList).toContain('star-check');
    expect(host.classList).not.toContain('star-check--sm');
  });

  it('adds star-check--sm for size sm and removes it for md', async () => {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const host = fixture.nativeElement.querySelector('#sized') as HTMLElement;
    expect(host.classList).toContain('star-check--sm');
    fixture.componentInstance.size.set('md');
    await fixture.whenStable();
    expect(host.classList).not.toContain('star-check--sm');
  });
});
