import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { StarButton } from '@star-ng/ui/button';
import { StarDatePicker } from '@star-ng/ui/date-picker';
import { StarSelect } from '@star-ng/ui/select';

@Component({
  selector: 'app-root',
  imports: [StarButton, StarDatePicker, StarSelect],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <star-button
      variant="primary"
      leadingIcon="ph-bold ph-check"
      (pressed)="count.set(count() + 1)"
    >
      Saved {{ count() }} times
    </star-button>
    <star-select ariaLabel="Land" [options]="countries" [(value)]="country" />
    <star-date-picker ariaLabel="Datum" [(value)]="date" />
  `,
})
export class App {
  readonly count = signal(0);
  readonly countries = ['Deutschland', 'Österreich', 'Schweiz'];
  readonly country = signal<string | null>('Schweiz');
  readonly date = signal<Date | null>(new Date(2026, 0, 15));
}
