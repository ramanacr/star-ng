import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import {
  provideStarCharts,
  StarChart,
  StarChartAnnotation,
  StarChartAxesOptions,
  StarChartDataLabelOptions,
  StarChartFormatOptions,
  StarChartSeries,
  StarChartType,
} from '@star-ng/ui/chart';

@Component({
  imports: [StarChart],
  template: `
    <div [attr.dir]="dir()">
      <star-chart
        [type]="type()"
        title="Sales"
        locale="en-GB"
        [labels]="labels()"
        [series]="series()"
        [format]="format()"
        [axes]="axes()"
        [dataLabels]="dataLabels()"
        [annotations]="annotations()"
        [min]="min()"
        [max]="max()"
        [table]="table()"
        [maxSlices]="null"
      />
    </div>
  `,
})
class Host {
  readonly dir = signal<'ltr' | 'rtl'>('ltr');
  readonly type = signal<StarChartType>('bar');
  readonly labels = signal(['Jan', 'Feb', 'Mar', 'Apr']);
  readonly series = signal<StarChartSeries[]>([{ label: 'Sales', data: [10, 30, 20, 40] }]);
  readonly format = signal<StarChartFormatOptions | undefined>(undefined);
  readonly axes = signal<StarChartAxesOptions | undefined>(undefined);
  readonly dataLabels = signal<boolean | StarChartDataLabelOptions | undefined>(undefined);
  readonly annotations = signal<StarChartAnnotation[] | undefined>(undefined);
  readonly min = signal<number | null>(null);
  readonly max = signal<number | null>(null);
  readonly table = signal(false);
}

async function setup(config?: Parameters<typeof provideStarCharts>[0]) {
  TestBed.configureTestingModule({ providers: config ? [provideStarCharts(config)] : [] });
  const fixture = TestBed.createComponent(Host);
  await fixture.whenStable();
  const el = fixture.nativeElement as HTMLElement;
  const texts = (selector: string) =>
    Array.from(el.querySelectorAll(selector)).map((n) => n.textContent!.trim());
  const valueTicks = () => texts('.star-chart__axis:not(.star-chart__axis--category)');
  const categoryText = () => texts('.star-chart__axis--category');
  const categoryX = () =>
    Array.from(el.querySelectorAll('.star-chart__axis--category')).map((n) =>
      Number(n.getAttribute('x')),
    );
  const description = () => el.querySelector('figure p.star-sr-only')!.textContent!.trim();
  const update = async (change: () => void) => {
    change();
    await fixture.whenStable();
  };
  return {
    fixture,
    host: fixture.componentInstance,
    el,
    texts,
    valueTicks,
    categoryText,
    categoryX,
    description,
    update,
  };
}

describe('StarChart formatters', () => {
  it('formats values, ticks, categories and shares with the given functions', async () => {
    const { host, el, texts, valueTicks, categoryText, update } = await setup();
    await update(() => {
      host.table.set(true);
      host.format.set({
        value: (v) => `${v} u`,
        tick: (v, context) => `${context.axis}:${v}`,
        category: (label, i) => `${i + 1}. ${label}`,
      });
    });
    expect(valueTicks()[0]).toBe('value:0');
    expect(categoryText()).toEqual(['1. Jan', '2. Feb', '3. Mar', '4. Apr']);
    expect(texts('tbody td')).toEqual(['10 u', '30 u', '20 u', '40 u']);
    expect(texts('tbody th')[0]).toBe('1. Jan');
    expect(
      Array.from(el.querySelectorAll('[data-point]')).map((n) => n.getAttribute('aria-label'))[1],
    ).toBe('Sales, 2. Feb: 30 u');
  });

  it('formats the ticks with the value formatter when no tick formatter is given', async () => {
    const { host, valueTicks, update } = await setup();
    await update(() => host.format.set({ value: (v) => `€${v}` }));
    expect(valueTicks()).toContain('€40');
  });

  it('formats the shares of a doughnut legend with format.percent', async () => {
    const { host, el, update } = await setup();
    await update(() => {
      host.type.set('doughnut');
      host.format.set({ percent: (p) => `${Math.round(p)} pct` });
    });
    const share = el.querySelector('.star-chart__legend-percent')!.textContent!.trim();
    expect(share).toBe('10 pct');
  });
});

describe('StarChart axes', () => {
  it('hides the tick text, the grid and the category names, and gives the room to the plot', async () => {
    const { host, el, valueTicks, categoryText, categoryX, update } = await setup();
    const before = categoryX()[0];
    expect(el.querySelectorAll('.star-chart__grid').length).toBeGreaterThan(0);
    await update(() => host.axes.set({ value: { show: false, grid: false } }));
    expect(valueTicks()).toEqual([]);
    expect(el.querySelectorAll('.star-chart__grid').length).toBe(0);
    expect(categoryX()[0]).toBeLessThan(before);
    await update(() => host.axes.set({ category: { show: false, grid: true } }));
    expect(categoryText()).toEqual([]);
    // 4 category grid lines and the value grid.
    expect(el.querySelectorAll('.star-chart__grid').length).toBeGreaterThan(4);
  });

  it('writes the axis titles along the axes', async () => {
    const { host, texts, el, update } = await setup();
    await update(() =>
      host.axes.set({ value: { title: 'Revenue' }, category: { title: 'Month' } }),
    );
    expect(texts('.star-chart__axis-title')).toEqual(['Revenue', 'Month']);
    const value = el.querySelector('.star-chart__axis-title')!;
    expect(value.getAttribute('transform')).toContain('rotate(-90');
  });

  it('draws a log axis with a tick at each power of ten', async () => {
    const { host, valueTicks, update } = await setup();
    await update(() => {
      host.series.set([{ label: 'Sales', data: [3, 40, 900, 0] }]);
      host.axes.set({ value: { scale: 'log' } });
    });
    expect(valueTicks()).toEqual(['1', '10', '100', '1,000']);
  });

  it('reverses the value axis and the category axis', async () => {
    const { host, el, categoryX, update } = await setup();
    const tickY = () =>
      Array.from(el.querySelectorAll('.star-chart__axis:not(.star-chart__axis--category)')).map(
        (n) => Number(n.getAttribute('y')),
      );
    const normal = tickY();
    expect(normal[0]).toBeGreaterThan(normal.at(-1)!);
    await update(() => host.axes.set({ value: { reverse: true }, category: { reverse: true } }));
    const reversed = tickY();
    expect(reversed[0]).toBeLessThan(reversed.at(-1)!);
    const x = categoryX();
    expect(x[0]).toBeGreaterThan(x[3]);
  });

  it("reverses the category axis in right-to-left only with reverse: 'rtl'", async () => {
    const { host, categoryX, update, fixture } = await setup();
    const chart = () =>
      fixture.debugElement.query(By.directive(StarChart)).componentInstance as StarChart;
    await update(() => host.axes.set({ category: { reverse: 'rtl' } }));
    expect(categoryX()[0]).toBeLessThan(categoryX()[3]);
    await update(() => host.dir.set('rtl'));
    // A `dir` change on an ancestor is measured on the next refresh.
    await update(() => chart().refresh());
    expect(categoryX()[0]).toBeGreaterThan(categoryX()[3]);
  });

  it('moves to the previous category with Arrow Right on a reversed axis', async () => {
    const { host, el, update } = await setup();
    await update(() => host.axes.set({ category: { reverse: true } }));
    const point = (col: number) => el.querySelector<HTMLElement>(`[data-point="0-${col}"]`)!;
    point(2).focus();
    point(2).dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(document.activeElement).toBe(point(1));
  });

  it('places the points of a time axis by date and shows the dates', async () => {
    const { host, categoryText, categoryX, update, fixture } = await setup();
    await update(() => {
      host.type.set('line');
      host.labels.set(['2026-01-01', '2026-01-02', '2026-01-30']);
      host.series.set([{ label: 'Sales', data: [1, 2, 3] }]);
      host.axes.set({ category: { type: 'time' } });
    });
    // 1 and 2 January are too close for both labels: the second is left out.
    expect(categoryText()).toEqual(['1 Jan', '30 Jan']);
    const dots = () =>
      Array.from(fixture.nativeElement.querySelectorAll('[data-point]')).map((n) =>
        parseFloat((n as HTMLElement).style.left),
      );
    const [a, b, c] = dots();
    // jsdom 31 rounds `style.left` to 6 significant digits: 2 decimals still tell 28 days from 27 or 29.
    expect((c - b) / (b - a)).toBeCloseTo(28, 2);
    // Bars keep equal room.
    await update(() => host.type.set('bar'));
    expect(categoryText()).toEqual(['1 Jan', '2 Jan', '30 Jan']);
    const [d, e, f] = categoryX();
    expect(f - e).toBeCloseTo(e - d, 5);
  });

  it('keeps the min and max inputs, over the app options', async () => {
    const { host, valueTicks, update } = await setup({
      defaults: { axes: { value: { max: 200 } } },
    });
    expect(valueTicks().at(-1)).toBe('200');
    await update(() => host.max.set(80));
    expect(valueTicks().at(-1)).toBe('80');
  });
});

describe('StarChart data labels', () => {
  it('writes the values on the bars, formatted', async () => {
    const { host, texts, update } = await setup();
    expect(texts('.star-chart__data-label')).toEqual([]);
    await update(() => host.dataLabels.set(true));
    expect(texts('.star-chart__data-label')).toEqual(['10', '30', '20', '40']);
    await update(() =>
      host.dataLabels.set({ show: true, format: (v, context) => `${context.index}:${v}` }),
    );
    expect(texts('.star-chart__data-label')).toEqual(['0:10', '1:30', '2:20', '3:40']);
  });

  it('leaves out the labels of segments smaller than minSize', async () => {
    const { host, texts, update } = await setup();
    await update(() => {
      host.type.set('stacked-bar');
      host.series.set([
        { label: 'A', data: [1, 50, 50, 50] },
        { label: 'B', data: [50, 50, 50, 50] },
      ]);
      host.dataLabels.set({ show: true, minSize: 16 });
    });
    expect(texts('.star-chart__data-label')).not.toContain('1');
    expect(texts('.star-chart__data-label').length).toBe(7);
  });

  it('labels the slices larger than minAngle, with the share in the context', async () => {
    const { host, texts, update } = await setup();
    await update(() => {
      host.type.set('doughnut');
      host.series.set([{ label: 'Sales', data: [10, 30, 20, 1] }]);
      host.dataLabels.set({ show: true, format: (_, context) => `${context.percent}%` });
    });
    expect(texts('.star-chart__data-label')).toEqual(['16.4%', '49.2%', '32.8%']);
  });

  it('labels the points of a line', async () => {
    const { host, texts, update } = await setup();
    await update(() => {
      host.type.set('line');
      host.dataLabels.set(true);
    });
    expect(texts('.star-chart__data-label')).toEqual(['10', '30', '20', '40']);
  });
});

describe('StarChart annotations', () => {
  it('draws a reference line, extends the axis to it and reads its label', async () => {
    const { host, el, valueTicks, description, update } = await setup();
    await update(() => host.annotations.set([{ type: 'line', value: 55, label: 'Target' }]));
    expect(el.querySelectorAll('.star-chart__annotation-line').length).toBe(1);
    expect(el.querySelector('.star-chart__annotation-label')!.textContent!.trim()).toBe('Target');
    expect(Number(valueTicks().at(-1))).toBeGreaterThanOrEqual(55);
    expect(description()).toContain('Marked: Target: 55.');
  });

  it('draws bands, category lines and points', async () => {
    const { host, el, description, update } = await setup();
    await update(() =>
      host.annotations.set([
        { type: 'band', from: 15, to: 25, label: 'Normal', color: 'success' },
        { type: 'line', axis: 'category', value: 1.5, label: 'Launch', dash: null },
        { type: 'point', index: 'Apr', value: 40, label: 'Peak' },
        { type: 'point', index: 'May', value: 40 },
      ]),
    );
    const band = el.querySelector<SVGRectElement>('.star-chart__annotation-band')!;
    expect(band.style.fill).toBe('var(--star-chart-status-success)');
    const line = el.querySelector('.star-chart__annotation-line')!;
    expect(line.getAttribute('x1')).toBe(line.getAttribute('x2'));
    expect(line.getAttribute('style') ?? '').not.toContain('dasharray');
    expect(el.querySelectorAll('.star-chart__annotation-point').length).toBe(1);
    expect(description()).toContain('Marked: Normal: 15 – 25; Launch: Mar; Peak: Apr, 40.');
  });

  it('draws no annotations on a doughnut', async () => {
    const { host, el, update } = await setup();
    await update(() => {
      host.type.set('doughnut');
      host.annotations.set([{ type: 'line', value: 5, label: 'Target' }]);
    });
    expect(el.querySelectorAll('[data-star-part^="annotation"]').length).toBe(0);
  });
});

describe('StarChart axes: development warnings', () => {
  it('warns once about values a log axis cannot show', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const { host, update } = await setup();
    await update(() => {
      host.series.set([{ label: 'Sales', data: [0, 10, 100, 5] }]);
      host.axes.set({ value: { scale: 'log' } });
    });
    await update(() => host.series.set([{ label: 'Sales', data: [-1, 10, 100, 5] }]));
    const messages = warn.mock.calls.map((call) => String(call[0]));
    expect(messages.filter((m) => m.includes('log axis')).length).toBe(1);
    warn.mockRestore();
  });
});
