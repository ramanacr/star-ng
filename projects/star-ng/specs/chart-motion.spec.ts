import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  StarChart,
  StarChartAnimationOptions,
  StarChartOptions,
  StarChartPointRef,
  StarChartResponsiveRule,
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
      [labels]="labels"
      [series]="series()"
      [options]="options()"
      [animation]="animation()"
      [selectionMode]="mode()"
      [(selected)]="selected"
      [responsive]="responsive()"
      [horizontal]="horizontal()"
    />
  `,
})
class Host {
  readonly type = signal<StarChartType>('bar');
  readonly labels = ['Jan', 'Feb', 'Mar'];
  readonly series = signal<StarChartSeries[]>([
    { label: 'Sales', data: [10, -5, 20] },
    { label: 'Costs', data: [4, 6, 8] },
  ]);
  readonly options = signal<StarChartOptions | null>(null);
  readonly animation = signal<boolean | StarChartAnimationOptions | undefined>(undefined);
  readonly mode = signal<'none' | 'single' | 'multiple' | undefined>(undefined);
  readonly selected = signal<readonly StarChartPointRef[]>([]);
  readonly responsive = signal<StarChartResponsiveRule[] | undefined>(undefined);
  readonly horizontal = signal(false);
}

async function setup(change?: (host: Host) => void) {
  const fixture = TestBed.createComponent(Host);
  change?.(fixture.componentInstance);
  await fixture.whenStable();
  const el = fixture.nativeElement as HTMLElement;
  const chart = el.querySelector<HTMLElement>('star-chart')!;
  return { fixture, el, chart, host: fixture.componentInstance };
}

describe('StarChart animation', () => {
  it('animates the marks by default, with the duration, easing and stagger as CSS values', async () => {
    const { chart, el } = await setup();
    expect(chart.classList).toContain('star-chart--animate');
    expect(chart.style.getPropertyValue('--star-chart-duration')).toBe('400ms');
    expect(chart.style.getPropertyValue('--star-chart-stagger')).toBe('30ms');
    expect(chart.style.getPropertyValue('--star-chart-easing')).toBe('cubic-bezier(0.2, 0, 0, 1)');
    const bars = el.querySelectorAll<SVGElement>('.star-chart__bar');
    // The delay of a bar follows its category; a negative bar grows from its base, downwards.
    expect(bars[2].style.getPropertyValue('--star-chart-i')).toBe('1');
    expect(bars[2].classList).toContain('star-chart__bar--back');
    expect(bars[0].classList).not.toContain('star-chart__bar--back');
  });

  it('turns off with false, and takes its settings from the options', async () => {
    const off = await setup((h) => h.animation.set(false));
    expect(off.chart.classList).not.toContain('star-chart--animate');
    TestBed.resetTestingModule();
    const { chart } = await setup((h) =>
      h.options.set({ animation: { duration: 900, easing: 'linear', stagger: -5 } }),
    );
    expect(chart.style.getPropertyValue('--star-chart-duration')).toBe('900ms');
    expect(chart.style.getPropertyValue('--star-chart-easing')).toBe('linear');
    // A negative stagger is 0.
    expect(chart.style.getPropertyValue('--star-chart-stagger')).toBe('0ms');
  });

  it('marks a horizontal chart, so its bars grow sideways', async () => {
    const { chart } = await setup((h) => h.horizontal.set(true));
    expect(chart.classList).toContain('star-chart--horizontal');
  });
});

describe('StarChart selection', () => {
  const targets = (el: HTMLElement) => el.querySelectorAll<HTMLElement>('.star-chart__target');

  it('selects nothing by default, but still reports the point', async () => {
    const { el, host, fixture } = await setup();
    targets(el)[0].click();
    await fixture.whenStable();
    expect(host.selected()).toEqual([]);
    expect(el.querySelector('.star-chart__mark--selected')).toBeNull();
  });

  it('selects one point at a time in single mode, and a second click clears it', async () => {
    const { el, host, fixture } = await setup((h) => h.mode.set('single'));
    targets(el)[0].click();
    await fixture.whenStable();
    expect(host.selected()).toEqual([{ seriesIndex: 0, index: 0 }]);
    targets(el)[1].click();
    await fixture.whenStable();
    expect(host.selected()).toEqual([{ seriesIndex: 0, index: 1 }]);
    const target = targets(el)[1];
    expect(target.classList).toContain('star-chart__target--selected');
    expect(target.getAttribute('aria-label')).toMatch(/, selected$/);
    expect(el.querySelectorAll('.star-chart__bar.star-chart__mark--selected').length).toBe(1);
    targets(el)[1].click();
    await fixture.whenStable();
    expect(host.selected()).toEqual([]);
  });

  it('adds and removes points in multiple mode, and follows the model from outside', async () => {
    const { el, host, fixture } = await setup((h) => h.mode.set('multiple'));
    targets(el)[0].click();
    targets(el)[2].click();
    await fixture.whenStable();
    expect(host.selected()).toEqual([
      { seriesIndex: 0, index: 0 },
      { seriesIndex: 0, index: 2 },
    ]);
    targets(el)[0].click();
    await fixture.whenStable();
    expect(host.selected()).toEqual([{ seriesIndex: 0, index: 2 }]);

    host.selected.set([{ seriesIndex: 1, index: 1 }]);
    await fixture.whenStable();
    const selected = el.querySelectorAll('.star-chart__target--selected');
    expect(selected.length).toBe(1);
    expect(selected[0].getAttribute('aria-label')).toContain('Costs');
  });

  it('outlines a selected slice of a doughnut', async () => {
    const { el, fixture } = await setup((h) => {
      h.type.set('doughnut');
      h.series.set([{ label: 'Share', data: [10, 5, 20] }]);
      h.options.set({ selection: { mode: 'single' } });
    });
    targets(el)[2].click();
    await fixture.whenStable();
    const slices = el.querySelectorAll('.star-chart__slice');
    expect(slices[2].classList).toContain('star-chart__mark--selected');
    expect(slices[0].classList).not.toContain('star-chart__mark--selected');
  });
});

describe('StarChart responsive rules', () => {
  let report: ((entries: { target?: Element; contentRect: { width: number } }[]) => void) | null;
  let observed: Element[] = [];
  const original = globalThis.ResizeObserver;
  beforeEach(() => {
    report = null;
    observed = [];
    globalThis.ResizeObserver = class {
      constructor(callback: typeof report) {
        report = callback;
      }
      observe(target: Element): void {
        observed.push(target);
      }
      disconnect(): void {
        report = null;
      }
    } as unknown as typeof ResizeObserver;
  });
  afterEach(() => {
    globalThis.ResizeObserver = original;
  });

  it('merges the rules that hold for the width of the chart, in order', async () => {
    const { el, chart, fixture } = await setup((h) =>
      h.responsive.set([
        {
          maxWidth: 480,
          options: { legend: { position: 'bottom' }, animation: { enabled: false } },
        },
        { maxWidth: 320, options: { legend: { show: false } } },
        { minWidth: 900, options: { legend: { position: 'end' } } },
      ]),
    );
    expect(observed).toContain(chart);
    // Not measured yet: no rule holds.
    expect(chart.classList).not.toContain('star-chart--legend-bottom');
    const at = async (width: number) => {
      report!([{ target: chart, contentRect: { width } }]);
      await fixture.whenStable();
    };
    await at(400);
    expect(chart.classList).toContain('star-chart--legend-bottom');
    expect(chart.classList).not.toContain('star-chart--animate');
    expect(el.querySelector('.star-chart__legend')).not.toBeNull();
    await at(300);
    expect(el.querySelector('.star-chart__legend')).toBeNull();
    await at(1000);
    expect(chart.classList).toContain('star-chart--legend-end');
    expect(chart.classList).toContain('star-chart--animate');
  });

  it('reads rules from the options too', async () => {
    const { chart, fixture } = await setup((h) =>
      h.options.set({
        responsive: [{ maxWidth: 500, options: { legend: { position: 'start' } } }],
      }),
    );
    report!([{ target: chart, contentRect: { width: 500 } }]);
    await fixture.whenStable();
    expect(chart.classList).toContain('star-chart--legend-start');
  });
});
