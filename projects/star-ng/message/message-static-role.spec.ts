import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { StarBanner } from '@star-ng/ui/banner';
import { StarMessage } from './message';

// A role written in the markup is kept: a notice that is on the page from the start is not a live
// region. Static attributes only, so the markup reads as an application writes it.
@Component({
  imports: [StarMessage, StarBanner],
  template: `
    <star-message class="note" role="note"
      >Use the email address of your work account.</star-message
    >
    <star-message class="plain" role="none" severity="error">No role.</star-message>
    <star-banner class="banner" role="note">Maintenance is planned for Sunday night.</star-banner>
  `,
})
class Host {}

describe('StarMessage and StarBanner: a role in the markup', () => {
  it('keeps note, and none renders no role attribute', async () => {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.note')!.getAttribute('role')).toBe('note');
    expect(el.querySelector('.plain')!.hasAttribute('role')).toBe(false);
    expect(el.querySelector('.banner')!.getAttribute('role')).toBe('note');
  });
});
