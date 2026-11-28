import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { App } from './app';

@Component({ template: '' })
class Blank {}

/** The group buttons (the expandable items) of the side navigation, by label. */
function groupButton(fixture: ComponentFixture<App>, label: string): HTMLButtonElement {
  const buttons = [
    ...fixture.nativeElement.querySelectorAll('button.star-app-sidebar__link[aria-expanded]'),
  ] as HTMLButtonElement[];
  const found = buttons.find((button) => button.textContent?.trim() === label);
  if (!found) throw new Error(`no group "${label}"`);
  return found;
}

function open(fixture: ComponentFixture<App>, label: string): boolean {
  return groupButton(fixture, label).getAttribute('aria-expanded') === 'true';
}

function openGroups(fixture: ComponentFixture<App>): string[] {
  return [
    ...fixture.nativeElement.querySelectorAll('button.star-app-sidebar__link[aria-expanded=true]'),
  ].map((button: HTMLElement) => button.textContent?.trim() ?? '');
}

async function setup(url: string): Promise<{ fixture: ComponentFixture<App>; router: Router }> {
  TestBed.configureTestingModule({
    providers: [provideRouter([{ path: '**', component: Blank }])],
  });
  const router = TestBed.inject(Router);
  await router.navigateByUrl(url);
  const fixture = TestBed.createComponent(App);
  await fixture.whenStable();
  return { fixture, router };
}

async function go(fixture: ComponentFixture<App>, router: Router, url: string): Promise<void> {
  await router.navigateByUrl(url);
  await fixture.whenStable();
}

describe('docs side navigation (star-app-sidebar)', () => {
  it('opens the group of the current page on load, and only that group', async () => {
    const { fixture } = await setup('/controls/table');
    expect(openGroups(fixture)).toEqual(['Table']);
    const link = fixture.nativeElement.querySelector('a[aria-current="page"]') as HTMLElement;
    expect(link.textContent?.trim()).toBe('Table');
    expect(fixture.nativeElement.querySelector('#docs-nav')?.tagName).toBe('STAR-APP-SIDEBAR');
  });

  it('opens no group on the home page', async () => {
    const { fixture } = await setup('/');
    expect(openGroups(fixture)).toEqual([]);
  });

  it('opens the group of the next page, and closes a group that only the page had opened', async () => {
    const { fixture, router } = await setup('/controls/table');
    await go(fixture, router, '/guides/dark-mode');
    expect(openGroups(fixture)).toEqual(['Guides']);
  });

  it('keeps a group that the visitor opened, and opens a closed group again on arrival', async () => {
    const { fixture, router } = await setup('/controls/table');
    groupButton(fixture, 'Buttons').click();
    await fixture.whenStable();
    expect(openGroups(fixture)).toEqual(['Buttons', 'Table']);

    // Leaving the page group closes it; the group of the visitor stays.
    await go(fixture, router, '/guides/dark-mode');
    expect(openGroups(fixture)).toEqual(['Guides', 'Buttons']);

    // The visitor closes the group of the page: it stays closed on the page ...
    groupButton(fixture, 'Guides').click();
    await fixture.whenStable();
    expect(open(fixture, 'Guides')).toBe(false);
    // ... and opens again when a navigation arrives in it.
    await go(fixture, router, '/guides/theming');
    expect(open(fixture, 'Guides')).toBe(true);
  });

  it('shows only the matches while searching, opens their groups and restores the state', async () => {
    const { fixture } = await setup('/controls/table');
    groupButton(fixture, 'Buttons').click();
    await fixture.whenStable();
    const before = openGroups(fixture);

    const input = fixture.nativeElement.querySelector('input[type=search]') as HTMLInputElement;
    input.value = 'switch';
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    const links = [
      ...fixture.nativeElement.querySelectorAll('a.star-app-sidebar__link'),
    ] as HTMLElement[];
    expect(links.map((link) => link.textContent?.trim())).toEqual([
      'Toggle switch',
      'Theme switch',
    ]);
    expect(openGroups(fixture)).toEqual(['Forms', 'Utilities']);

    // Closing a group during a search does not touch the state that the search will restore.
    groupButton(fixture, 'Forms').click();
    await fixture.whenStable();
    expect(open(fixture, 'Forms')).toBe(false);

    input.value = '';
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    expect(openGroups(fixture)).toEqual(before);
  });

  it('shows a visible "no match" text and no group', async () => {
    const { fixture } = await setup('/');
    const input = fixture.nativeElement.querySelector('input[type=search]') as HTMLInputElement;
    input.value = 'no-such-page';
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('.docs-nav__status')?.textContent).toContain(
      'No page matches “no-such-page”.',
    );
    expect(fixture.nativeElement.querySelectorAll('button.star-app-sidebar__link').length).toBe(0);
  });
});
