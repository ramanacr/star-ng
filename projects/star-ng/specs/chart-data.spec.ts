import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import {
  StarChart,
  starChartCsv,
  StarChartDecimationOptions,
  StarChartPlugin,
  StarChartPluginContext,
  StarChartSeries,
  StarChartType,
} from '@star-ng/ui/chart';

@Component({
  imports: [StarChart],
  template: `
    <star-chart
      [type]="type()"
      title="Sales"
      locale="en-GB"
      categoryLabel="Month"
      [labels]="labels()"
      [series]="series()"
      [decimation]="decimation()"
      [plugins]="plugins()"
      [valueFormat]="{ style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }"
    />
  `,
})
class Host {
  readonly type = signal<StarChartType>('bar');
  readonly labels = signal(['Jan', '=Feb', 'Mar, Apr']);
  readonly series = signal<StarChartSeries[]>([
    { label: 'Sales', data: [1200, -5, 20] },
    { label: 'Costs "net"', data: [4, 6, 8] },
  ]);
  readonly decimation = signal<boolean | StarChartDecimationOptions | undefined>(undefined);
  readonly plugins = signal<StarChartPlugin[]>([]);
}

async function setup(change?: (host: Host) => void) {
  const fixture = TestBed.createComponent(Host);
  change?.(fixture.componentInstance);
  await fixture.whenStable();
  const el = fixture.nativeElement as HTMLElement;
  const chart = fixture.debugElement.query(By.directive(StarChart)).componentInstance as StarChart;
  return { fixture, el, chart, host: fixture.componentInstance };
}

describe('starChartCsv', () => {
  it('quotes cells, guards formulas and keeps numbers', () => {
    expect(
      starChartCsv([
        ['a', 'b,c', 'say "hi"'],
        ['=SUM(A1)', -3, '-1,200'],
        ['+x', NaN, 'line\nbreak'],
      ]),
    ).toBe('a,"b,c","say ""hi"""\r\n\'=SUM(A1),-3,"-1,200"\r\n\'+x,,"line\nbreak"');
    expect(starChartCsv([['a;b', 1]], ';')).toBe('"a;b";1');
  });
});

describe('StarChart exportCsv', () => {
  it('writes the table: raw numbers, every series, and a guarded header', async () => {
    const { chart } = await setup();
    expect(chart.exportCsv()).toBe(
      ['Month,Sales,"Costs ""net"""', 'Jan,1200,4', "'=Feb,-5,6", '"Mar, Apr",20,8'].join('\r\n'),
    );
  });

  it('writes the values as shown with formatted, and a total for stacked bars', async () => {
    const { chart } = await setup((h) => h.type.set('stacked-bar'));
    const lines = chart.exportCsv({ formatted: true, separator: ';' }).split('\r\n');
    expect(lines[0]).toBe('Month;Sales;"Costs ""net""";Total');
    expect(lines[1]).toBe('Jan;€1,200;€4;€1,204');
  });

  it('writes slices with their share', async () => {
    const { chart } = await setup((h) => {
      h.type.set('pie');
      h.series.set([{ label: 'Share', data: [30, 10] }]);
      h.labels.set(['A', 'B']);
    });
    expect(chart.exportCsv().split('\r\n')).toEqual(['Category,Share,Share', 'A,30,75', 'B,10,25']);
  });
});

describe('StarChart decimation', () => {
  const long = (count: number) =>
    Array.from({ length: count }, (_, i) => Math.round(Math.sin(i / 30) * 100 + i / 10));
  const pathPoints = (el: HTMLElement) =>
    (el.querySelector('.star-chart__line')!.getAttribute('d')!.match(/[ML]/g) ?? []).length;

  it('draws fewer points above the threshold, and keeps the table and the export whole', async () => {
    const { el, chart } = await setup((h) => {
      h.type.set('line');
      h.labels.set(Array.from({ length: 1500 }, (_, i) => `P${i}`));
      h.series.set([{ label: 'Load', data: long(1500) }]);
      h.decimation.set({ threshold: 300 });
    });
    expect(pathPoints(el)).toBe(300);
    expect(el.querySelectorAll('.star-chart__target').length).toBe(300);
    expect(el.querySelectorAll('.star-chart__hit').length).toBe(300);
    expect(el.querySelectorAll('.star-chart__table tbody tr').length).toBe(1500);
    expect(chart.exportCsv().split('\r\n').length).toBe(1501);
  });

  it('draws every point with false, with bars, or under the threshold', async () => {
    const off = await setup((h) => {
      h.type.set('line');
      h.labels.set(Array.from({ length: 1500 }, (_, i) => `P${i}`));
      h.series.set([{ label: 'Load', data: long(1500) }]);
      h.decimation.set(false);
    });
    expect(pathPoints(off.el)).toBe(1500);
    TestBed.resetTestingModule();
    const under = await setup((h) => {
      h.type.set('line');
      h.labels.set(Array.from({ length: 900 }, (_, i) => `P${i}`));
      h.series.set([{ label: 'Load', data: long(900) }]);
    });
    // Not measured: the threshold is 1000.
    expect(pathPoints(under.el)).toBe(900);
  });

  it('keeps every peak and dip with min-max', async () => {
    const data = long(2000);
    data[777] = 9999;
    const { el } = await setup((h) => {
      h.type.set('area');
      h.labels.set(Array.from({ length: 2000 }, (_, i) => `P${i}`));
      h.series.set([{ label: 'Load', data }]);
      h.decimation.set({ algorithm: 'min-max', threshold: 200 });
    });
    expect(pathPoints(el)).toBeLessThanOrEqual(202);
    // The spike is the highest point: the line reaches the top of the plot there.
    const ys = (
      el
        .querySelector('.star-chart__line')!
        .getAttribute('d')!
        .match(/,(-?[\d.]+)/g) ?? []
    ).map((v) => Number(v.slice(1)));
    expect(Math.min(...ys)).toBeLessThan(40);
  });
});

describe('StarChart dense category labels', () => {
  it('shows every n-th label when the labels need more room than a band', async () => {
    const { el } = await setup((h) => {
      h.type.set('line');
      h.labels.set(Array.from({ length: 600 }, (_, i) => `T${String(i).padStart(3, '0')}`));
      h.series.set([{ label: 'Load', data: Array.from({ length: 600 }, (_, i) => i % 50) }]);
    });
    const shown = [...el.querySelectorAll('.star-chart__axis--category')].map((t) =>
      t.textContent!.trim(),
    );
    expect(shown.length).toBeGreaterThan(5);
    expect(shown.length).toBeLessThan(40);
    expect(shown[0]).toBe('T000');
  });
});

describe('StarChart plugin context', () => {
  it('gives the plot area, the scales and the merged options', async () => {
    let seen: StarChartPluginContext | null = null;
    const { fixture } = await setup((h) =>
      h.plugins.set([{ id: 'probe', afterDraw: (context) => (seen = context) }]),
    );
    await fixture.whenStable();
    const context = seen! as StarChartPluginContext;
    expect(context.plot).not.toBeNull();
    expect(context.horizontal).toBe(false);
    expect(context.options.animation?.enabled).toBe(true);
    const { left, top, width, height } = context.plot!;
    // Categories are in the plot, in order; a larger value is higher.
    expect(context.category(0)).toBeGreaterThan(left);
    expect(context.category(2)).toBeLessThan(left + width);
    expect(context.category(1)).toBeGreaterThan(context.category(0));
    expect(context.value(1000)).toBeLessThan(context.value(0));
    expect(context.value(0)).toBeLessThanOrEqual(top + height);
  });

  it('has no plot for a doughnut', async () => {
    let seen: StarChartPluginContext | null = null;
    await setup((h) => {
      h.type.set('doughnut');
      h.plugins.set([{ id: 'probe', afterDraw: (context) => (seen = context) }]);
    });
    const context = seen! as StarChartPluginContext;
    expect(context.plot).toBeNull();
    expect(context.category(0)).toBeNaN();
  });
});
