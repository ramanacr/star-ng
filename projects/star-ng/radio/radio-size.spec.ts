import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { StarRadio, StarRadioGroup } from './radio';

// The size of the radios. jsdom has no layout, so these tests read the host class that the rules
// of `_choice.scss` match; the circle itself is measured in the browser by
// `e2e/control-sizes.spec.ts`.

@Component({
  imports: [StarRadioGroup, StarRadio],
  template: `
    <star-radio-group id="plain" ariaLabel="Plain">
      <star-radio value="a">A</star-radio>
    </star-radio-group>
    <star-radio-group id="group" ariaLabel="Group" [size]="groupSize()">
      <star-radio id="inherit" value="a">A</star-radio>
      <star-radio id="own" value="b" [size]="ownSize()">B</star-radio>
    </star-radio-group>
  `,
})
class Host {
  readonly groupSize = signal<'sm' | 'md'>('sm');
  readonly ownSize = signal<'sm' | 'md' | null>('md');
}

describe('radio size', () => {
  async function setup() {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const el = (selector: string) => fixture.nativeElement.querySelector(selector) as HTMLElement;
    return { fixture, host: fixture.componentInstance, el };
  }

  it('is md by default, without a size class', async () => {
    const { el } = await setup();
    expect(el('#plain star-radio').classList).not.toContain('star-radio--sm');
  });

  it('takes the size of the group unless the radio has its own', async () => {
    const { fixture, host, el } = await setup();
    expect(el('#inherit').classList).toContain('star-radio--sm');
    expect(el('#own').classList).not.toContain('star-radio--sm');
    // Back to null: the radio follows the group again.
    host.ownSize.set(null);
    await fixture.whenStable();
    expect(el('#own').classList).toContain('star-radio--sm');
    host.groupSize.set('md');
    await fixture.whenStable();
    expect(el('#inherit').classList).not.toContain('star-radio--sm');
    expect(el('#own').classList).not.toContain('star-radio--sm');
    // A radio of size sm in a group of size md.
    host.ownSize.set('sm');
    await fixture.whenStable();
    expect(el('#own').classList).toContain('star-radio--sm');
  });
});
