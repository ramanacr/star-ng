import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  provideStarCharts,
  StarChart,
  StarChartCenter,
  StarChartLegendItem,
  StarChartOptions,
  StarChartPointSelectEvent,
  StarChartSeries,
  StarChartType,
} from '@star-ng/ui/chart';

@Component({
  imports: [StarChart, StarChartCenter, StarChartLegendItem],
  template: `
    <star-chart
      [type]="type()"
      title="Cases"
      [labels]="labels()"
      [series]="series()"
      [options]="options()"
      [theme]="theme()"
      [palette]="palette()"
      [colorMap]="colorMap()"
      [maxSlices]="maxSlices()"
      [legend]="legend()"
      [(highlighted)]="highlighted"
      (pointSelect)="selected.push($event)"
    >
      @if (center()) {
        <ng-template starChartCenter let-total let-highlighted="highlighted">
          <span class="own-center">{{ highlighted?.label ?? 'All' }}: {{ total }}</span>
        </ng-template>
      }
      @if (ownLegend()) {
        <ng-template starChartLegendItem let-item>
          <span class="own-item">{{ item.label }} ({{ item.active ? 'on' : 'off' }})</span>
        </ng-template>
      }
    </star-chart>
  `,
})
class Host {
  readonly type = signal<StarChartType>('doughnut');
  readonly labels = signal(['Open', 'In progress', 'On hold', 'Resolved', 'Closed']);
  readonly series = signal<StarChartSeries[]>([{ label: 'Cases', data: [20, 9, 15, 7, 10] }]);
  readonly options = signal<StarChartOptions | null>(null);
  readonly theme = signal<string | null>(null);
  readonly palette = signal<string | undefined>(undefined);
  readonly colorMap = signal<Record<string, string> | undefined>(undefined);
  readonly maxSlices = signal<number | null | undefined>(undefined);
  readonly legend = signal<boolean | 'label' | 'value' | 'percent' | 'detail' | undefined>(
    undefined,
  );
  readonly highlighted = signal<number | null>(null);
  readonly center = signal(false);
  readonly ownLegend = signal(false);
  readonly selected: StarChartPointSelectEvent[] = [];
}

async function setup(config?: Parameters<typeof provideStarCharts>[0]) {
  TestBed.configureTestingModule({ providers: config ? [provideStarCharts(config)] : [] });
  const fixture = TestBed.createComponent(Host);
  await fixture.whenStable();
  const el = fixture.nativeElement as HTMLElement;
  const slices = () => Array.from(el.querySelectorAll<SVGPathElement>('.star-chart__slice'));
  const rows = () =>
    Array.from(el.querySelectorAll<HTMLButtonElement>('.star-chart__legend button'));
  return { fixture, host: fixture.componentInstance, el, slices, rows };
}

describe('StarChart options: slices and colors', () => {
  it('folds into "Other" above 4 slices by default, and maxSlices null draws them all', async () => {
    const { fixture, host, slices, rows } = await setup();
    expect(slices().length).toBe(4);
    expect(rows().at(-1)!.textContent).toContain('Other');
    host.maxSlices.set(null);
    await fixture.whenStable();
    expect(slices().length).toBe(5);
    expect(rows().map((r) => r.querySelector('.star-chart__legend-label')!.textContent)).toEqual([
      'Open',
      'In progress',
      'On hold',
      'Resolved',
      'Closed',
    ]);
  });

  it('rounds the slices and leaves a gap by default, and the arc options change them', async () => {
    const { fixture, host, slices } = await setup();
    // Rounded corners add four corner arcs to the two edge arcs of a doughnut slice.
    expect(slices()[0].getAttribute('d')!.match(/A/g)!.length).toBe(6);
    host.options.set({ arc: { cornerRadius: 0, padAngle: 0 } });
    await fixture.whenStable();
    expect(slices()[0].getAttribute('d')!.match(/A/g)!.length).toBe(2);
  });

  it('uses the status palette, a colorMap, and per-point colors, in that order of strength', async () => {
    const { fixture, host, slices } = await setup();
    host.maxSlices.set(null);
    host.palette.set('status');
    await fixture.whenStable();
    expect(slices().map((s) => s.style.fill)).toEqual([
      'var(--star-chart-status-info)',
      'var(--star-chart-status-success)',
      'var(--star-chart-status-warning)',
      'var(--star-chart-status-danger)',
      'var(--star-chart-status-neutral)',
    ]);
    host.colorMap.set({ 'In progress': 'accent', Closed: '#123456' });
    await fixture.whenStable();
    expect(slices()[1].style.fill).toBe('var(--star-chart-status-accent)');
    expect(slices()[4].style.fill).toBe('rgb(18, 52, 86)');
    // A color function of the series picks per point, after colorMap.
    host.series.set([
      { label: 'Cases', data: [20, 9, 15, 7, 10], color: (c) => (c.value > 14 ? 'danger' : null) },
    ]);
    await fixture.whenStable();
    expect(slices()[0].style.fill).toBe('var(--star-chart-status-danger)');
    expect(slices()[1].style.fill).toBe('var(--star-chart-status-accent)');
    expect(slices()[2].style.fill).toBe('var(--star-chart-status-danger)');
    expect(slices()[4].style.fill).toBe('rgb(18, 52, 86)');
  });

  it('colors bars per point and per series', async () => {
    const { fixture, host, el } = await setup();
    host.type.set('bar');
    host.labels.set(['Jan', 'Feb', 'Mar']);
    host.series.set([
      { label: 'A', data: [1, -2, 3], color: (c) => (c.value < 0 ? 'danger' : null) },
      { label: 'B', data: [1, 2, 3], color: '#00ff00', colors: [null, '#0000ff'] },
    ]);
    await fixture.whenStable();
    const fills = Array.from(el.querySelectorAll<SVGPathElement>('.star-chart__bar')).map(
      (b) => b.style.fill,
    );
    expect(fills).toEqual([
      'var(--star-chart-1)',
      'rgb(0, 255, 0)',
      'var(--star-chart-status-danger)',
      'rgb(0, 0, 255)',
      'var(--star-chart-1)',
      'rgb(0, 255, 0)',
    ]);
    // The legend swatch shows the series color.
    const swatches = Array.from(
      el.querySelectorAll<HTMLElement>('.star-chart__legend .star-chart__swatch'),
    );
    expect(swatches.map((s) => s.style.background)).toEqual([
      'var(--star-chart-1)',
      'rgb(0, 255, 0)',
    ]);
  });
});

describe('StarChart options: cascade', () => {
  it('merges app defaults, type defaults, the theme, options and inputs in that order', async () => {
    const { fixture, host, el, rows } = await setup({
      defaults: { legend: { display: 'percent' }, maxSlices: null },
      types: { doughnut: { legend: { display: 'value' } } },
      themes: { brand: { palette: 'brand', legend: { position: 'bottom' } } },
      palettes: { brand: ['#111111', '#222222'] },
    });
    // Type layer over the app layer.
    expect(rows()[0].textContent!.replace(/\s+/g, ' ').trim()).toBe('Open 20');
    expect(rows().length).toBe(5);
    host.theme.set('brand');
    await fixture.whenStable();
    const chart = el.querySelector('star-chart')!;
    expect(chart.classList).toContain('star-chart-theme-brand');
    expect(chart.classList).toContain('star-chart--legend-bottom');
    expect(chart.classList).toContain('star-chart');
    expect(el.querySelector<SVGPathElement>('.star-chart__slice')!.style.fill).toBe(
      'rgb(17, 17, 17)',
    );
    // [options] over the theme, single inputs over [options].
    host.options.set({ legend: { display: 'detail', position: 'start' } });
    host.legend.set('label');
    await fixture.whenStable();
    expect(chart.classList).toContain('star-chart--legend-start');
    expect(rows()[0].textContent!.replace(/\s+/g, ' ').trim()).toBe('Open');
  });

  it('hides the legend with false and shows a single item with true', async () => {
    const { fixture, host, el } = await setup();
    host.legend.set(false);
    await fixture.whenStable();
    expect(el.querySelector('.star-chart__legend')).toBeNull();
    host.type.set('bar');
    host.legend.set(true);
    await fixture.whenStable();
    expect(el.querySelectorAll('.star-chart__legend button').length).toBe(1);
  });

  it('warns in development mode about more than 8 series and an unknown palette', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const { fixture, host } = await setup();
    host.type.set('line');
    host.labels.set(['a']);
    host.series.set(Array.from({ length: 9 }, (_, i) => ({ label: `S${i}`, data: [i] })));
    host.palette.set('missing');
    await fixture.whenStable();
    TestBed.tick();
    const messages = warn.mock.calls.map((c) => String(c[0]));
    expect(messages.some((m) => m.includes('9 series'))).toBe(true);
    expect(messages.some((m) => m.includes('palette "missing"'))).toBe(true);
    warn.mockRestore();
  });
});

describe('StarChart options: highlight, legend and center', () => {
  it('shares the highlighted index between slices, rows and the outside', async () => {
    const { fixture, host, slices, rows } = await setup();
    rows()[2].dispatchEvent(new MouseEvent('mouseenter'));
    await fixture.whenStable();
    expect(host.highlighted()).toBe(2);
    expect(slices()[2].style.transform).toMatch(/^translate\(/);
    expect(slices()[0].classList).toContain('star-chart__mark--dim');
    host.highlighted.set(0);
    await fixture.whenStable();
    expect(rows()[0].classList).toContain('star-chart__legend-row--active');
    expect(rows()[2].classList).not.toContain('star-chart__legend-row--active');
    host.options.set({ arc: { hoverOffset: 0 } });
    await fixture.whenStable();
    expect(slices()[0].style.transform).toBe('');
  });

  it('selects a slice from its legend row', async () => {
    const { fixture, host, rows } = await setup();
    rows()[1].click();
    await fixture.whenStable();
    expect(host.selected).toEqual([{ seriesIndex: 0, index: 1, value: 15 }]);
  });

  it('renders the center and legend item templates with their context', async () => {
    const { fixture, host, el, rows } = await setup();
    host.center.set(true);
    host.ownLegend.set(true);
    await fixture.whenStable();
    expect(el.querySelector('.star-chart__total')).toBeNull();
    expect(el.querySelector('.own-center')!.textContent).toBe('All: 61');
    host.highlighted.set(1);
    await fixture.whenStable();
    expect(el.querySelector('.own-center')!.textContent).toBe('On hold: 61');
    // The template fills the button; the button and its behaviour stay.
    expect(rows()[1].querySelector('.own-item')!.textContent).toBe('On hold (on)');
    expect(rows()[0].querySelector('.own-item')!.textContent).toBe('Open (off)');
  });
});

describe('StarChart options: bars and lines', () => {
  it('shapes bars with the bar options', async () => {
    const { fixture, host, el } = await setup();
    host.type.set('bar');
    host.labels.set(['Jan']);
    host.series.set([{ label: 'A', data: [5] }]);
    await fixture.whenStable();
    const bar = () => el.querySelector<SVGPathElement>('.star-chart__bar')!.getAttribute('d')!;
    expect(bar()).toContain('Q');
    host.options.set({ bar: { cornerRadius: 0, maxWidth: 40 } });
    await fixture.whenStable();
    expect(bar()).not.toContain('Q');
    // A 40 wide bar: from the x of M to the x of H.
    const [, from, to] = bar().match(/^M(-?[\d.]+),.*H(-?[\d.]+)/)!;
    expect(Number(to) - Number(from)).toBeCloseTo(40, 1);
  });

  it('draws monotone and step curves, and styles the line width and dash', async () => {
    const { fixture, host, el } = await setup();
    host.type.set('line');
    host.labels.set(['a', 'b', 'c', 'd']);
    host.series.set([{ label: 'A', data: [1, 3, 2, 4] }]);
    host.options.set({ line: { curve: 'monotone', width: 3, dash: '6 4' } });
    await fixture.whenStable();
    const line = el.querySelector<SVGPathElement>('.star-chart__line')!;
    expect(line.getAttribute('d')).toContain('C');
    expect(line.style.strokeWidth).toBe('3');
    expect(line.style.strokeDasharray.replace(',', '')).toBe('6 4');
    host.options.set({ line: { curve: 'step' } });
    await fixture.whenStable();
    expect(line.getAttribute('d')).toMatch(/H.*V/);
    expect(line.style.strokeWidth).toBe('');
  });
});
