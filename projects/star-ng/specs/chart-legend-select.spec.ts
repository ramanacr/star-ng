import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  StarChart,
  StarChartLegendItem,
  StarChartPointRef,
  StarChartPointSelectEvent,
  StarChartSeries,
  StarChartType,
} from '@star-ng/ui/chart';

@Component({
  imports: [StarChart, StarChartLegendItem],
  template: `
    <star-chart
      [type]="type()"
      title="Orders"
      [labels]="labels()"
      [series]="series()"
      [legendSelectsPoint]="selectsPoint()"
      [selectionMode]="selectionMode()"
      [(selected)]="selectedRefs"
      [(hiddenSeries)]="hidden"
      [(highlighted)]="highlighted"
      (pointSelect)="points.push($event)"
      (legendSelect)="legend.push($event)"
    >
      @if (ownLegend()) {
        <ng-template starChartLegendItem let-item>
          <span class="own-item">{{ item.label }}</span>
        </ng-template>
      }
    </star-chart>
  `,
})
class Host {
  readonly type = signal<StarChartType>('doughnut');
  readonly labels = signal(['North', 'South', 'West']);
  readonly series = signal<StarChartSeries[]>([{ label: 'Orders', data: [30, 20, 10] }]);
  readonly selectsPoint = signal(true);
  readonly selectionMode = signal<'none' | 'single' | 'multiple'>('none');
  readonly selectedRefs = signal<StarChartPointRef[]>([]);
  readonly hidden = signal<readonly number[]>([]);
  readonly highlighted = signal<number | null>(null);
  readonly ownLegend = signal(false);
  readonly points: StarChartPointSelectEvent[] = [];
  readonly legend: StarChartPointSelectEvent[] = [];
}

async function setup(change?: (host: Host) => void) {
  const fixture = TestBed.createComponent(Host);
  change?.(fixture.componentInstance);
  await fixture.whenStable();
  const el = fixture.nativeElement as HTMLElement;
  const rows = () =>
    Array.from(el.querySelectorAll<HTMLButtonElement>('.star-chart__legend button'));
  return { fixture, host: fixture.componentInstance, el, rows };
}

describe('StarChart legendSelect', () => {
  it('emits legendSelect with the slice for a doughnut legend row', async () => {
    const { fixture, host, rows } = await setup();
    rows()[1].click();
    await fixture.whenStable();
    expect(host.legend).toEqual([{ seriesIndex: 0, index: 1, value: 20 }]);
  });

  it('emits legendSelect for a pie legend row', async () => {
    const { fixture, host, rows } = await setup((h) => h.type.set('pie'));
    rows()[2].click();
    await fixture.whenStable();
    expect(host.legend).toEqual([{ seriesIndex: 0, index: 2, value: 10 }]);
  });

  it('also emits pointSelect and selects the slice by default (legendSelectsPoint true)', async () => {
    const { fixture, host, rows } = await setup((h) => h.selectionMode.set('single'));
    rows()[0].click();
    await fixture.whenStable();
    expect(host.points).toEqual([{ seriesIndex: 0, index: 0, value: 30 }]);
    expect(host.legend).toEqual(host.points);
    expect(host.selectedRefs()).toEqual([{ seriesIndex: 0, index: 0 }]);
  });

  it('with legendSelectsPoint false emits only legendSelect and keeps the selection', async () => {
    const { fixture, host, rows } = await setup((h) => {
      h.selectsPoint.set(false);
      h.selectionMode.set('single');
    });
    rows()[0].click();
    await fixture.whenStable();
    expect(host.legend).toEqual([{ seriesIndex: 0, index: 0, value: 30 }]);
    expect(host.points).toEqual([]);
    expect(host.selectedRefs()).toEqual([]);
  });

  it('keeps the shared highlight of a row', async () => {
    const { fixture, host, rows } = await setup((h) => h.selectsPoint.set(false));
    rows()[2].dispatchEvent(new FocusEvent('focus'));
    await fixture.whenStable();
    expect(host.highlighted()).toBe(2);
    expect(rows()[2].classList).toContain('star-chart__legend-row--active');
  });

  it('renders doughnut legend rows as buttons with an accessible name', async () => {
    const { el, rows } = await setup();
    expect(el.querySelector('.star-chart__legend')?.tagName).toBe('UL');
    expect(rows().length).toBe(3);
    rows().forEach((row, i) => {
      expect(row.tagName).toBe('BUTTON');
      expect(row.type).toBe('button');
      expect(row.textContent).toContain(['North', 'South', 'West'][i]);
    });
  });

  it('keeps the buttons and their names with a custom legend item', async () => {
    const { fixture, host, rows } = await setup((h) => h.ownLegend.set(true));
    expect(rows().map((row) => row.querySelector('.own-item')?.textContent)).toEqual([
      'North',
      'South',
      'West',
    ]);
    rows()[1].click();
    await fixture.whenStable();
    expect(host.legend.map((e) => e.index)).toEqual([1]);
  });

  it('emits the series index for a multi-series legend item and still toggles it', async () => {
    const { fixture, host, rows } = await setup((h) => {
      h.type.set('bar');
      h.series.set([
        { label: 'Online', data: [3, 4, 5] },
        { label: 'Store', data: [1, 2, 3] },
      ]);
    });
    expect(rows().map((row) => row.textContent?.trim())).toEqual(['Online', 'Store']);
    expect(rows()[1].getAttribute('aria-pressed')).toBe('true');
    rows()[1].click();
    await fixture.whenStable();
    expect(host.hidden()).toEqual([1]);
    expect(rows()[1].getAttribute('aria-pressed')).toBe('false');
    expect(host.legend).toEqual([{ seriesIndex: 1, index: -1, value: 0 }]);
    expect(host.points).toEqual([]);
    rows()[1].click();
    await fixture.whenStable();
    expect(host.hidden()).toEqual([]);
    expect(host.legend.length).toBe(2);
  });
});
