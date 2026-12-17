import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { StarSelect } from './select';
import { provideStarSelectDefaults } from './select-defaults';

const CITIES = ['Berlin', 'Paris', 'Pune'];

@Component({
  imports: [StarSelect],
  template: `
    <star-select
      [options]="cities"
      [(value)]="city"
      [checkmark]="checkmark()"
      [filter]="filter()"
      ariaLabel="City"
    />
  `,
})
class Host {
  readonly cities = CITIES;
  readonly city = signal<string | null>('Paris');
  readonly checkmark = signal(true);
  readonly filter = signal(false);
}

@Component({
  imports: [StarSelect],
  template: `<star-select [options]="cities" [(value)]="city" ariaLabel="City" />`,
})
class PlainHost {
  readonly cities = CITIES;
  readonly city = signal<string | null>('Paris');
}

function selectedOption(): HTMLElement {
  return document.querySelector<HTMLElement>('[role=option][aria-selected=true]')!;
}

describe('StarSelect checkmark', () => {
  afterEach(() => document.querySelectorAll('.cdk-overlay-container').forEach((n) => n.remove()));

  async function setup(checkmark: boolean, filter = false) {
    const fixture = TestBed.createComponent(Host);
    fixture.componentInstance.checkmark.set(checkmark);
    fixture.componentInstance.filter.set(filter);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    el.querySelector<HTMLElement>('[role=combobox]')!.click();
    await fixture.whenStable();
    return fixture;
  }

  it('draws the check icon on the selected option by default', async () => {
    const fixture = TestBed.createComponent(PlainHost);
    await fixture.whenStable();
    (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>('[role=combobox]')!.click();
    await fixture.whenStable();
    expect(selectedOption().querySelector('[data-star-part=selectedIcon]')).not.toBeNull();
  });

  it('with checkmark false, draws no icon in any row and keeps aria-selected and the selected class', async () => {
    await setup(false);
    const rows = [...document.querySelectorAll<HTMLElement>('[role=option]')];
    expect(rows.length).toBe(3);
    expect(document.querySelectorAll('[data-star-part=selectedIcon]').length).toBe(0);
    expect(document.querySelectorAll('.star-listbox__check').length).toBe(0);
    const selected = selectedOption();
    expect(selected.textContent?.trim()).toBe('Paris');
    expect(selected.classList).toContain('star-listbox__option--selected');
    // Only the label is in the row: nothing keeps space for the icon.
    expect(selected.children.length).toBe(1);
  });

  it('works on the filtered select', async () => {
    await setup(false, true);
    expect(document.querySelector('[role=searchbox], input[type=text]')).not.toBeNull();
    expect(selectedOption()).not.toBeNull();
    expect(document.querySelectorAll('[data-star-part=selectedIcon]').length).toBe(0);
  });

  it('takes the app default from provideStarSelectDefaults', async () => {
    TestBed.configureTestingModule({
      providers: [provideStarSelectDefaults({ checkmark: false })],
    });
    const fixture = TestBed.createComponent(PlainHost);
    await fixture.whenStable();
    (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>('[role=combobox]')!.click();
    await fixture.whenStable();
    expect(selectedOption()).not.toBeNull();
    expect(document.querySelectorAll('[data-star-part=selectedIcon]').length).toBe(0);
  });

  it('an input in the template wins over the default', async () => {
    TestBed.configureTestingModule({
      providers: [provideStarSelectDefaults({ checkmark: false })],
    });
    await setup(true);
    expect(selectedOption().querySelector('[data-star-part=selectedIcon]')).not.toBeNull();
  });
});
