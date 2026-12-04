import { EnvironmentProviders, InjectionToken, makeEnvironmentProviders } from '@angular/core';

/**
 * Chart options: the settings that `provideStarCharts`, a named theme, the `options` input and the
 * single inputs of `star-chart` share. Each layer merges over the one before it (objects merge,
 * arrays and other values replace):
 *
 * library defaults → `provideStarCharts({ defaults })` → `types[type]` → `themes[theme]` →
 * `[options]` → single inputs (`[arc]`, `[legend]`, `palette`…) → series → point.
 *
 * Everything is optional: a chart with only `type`, `title`, `labels` and `series` is complete.
 */
export interface StarChartOptions {
  /**
   * Colors of the series (or of the slices and the sectors): `'categorical'` (default: the tokens
   * `--star-chart-1…8`), `'status'` (`--star-chart-status-*`, in the order info, success, warning,
   * danger, neutral, accent), the name of a palette of `provideStarCharts({ palettes })`, or a list
   * of CSS colors.
   */
  readonly palette?: StarChartPalette;
  /**
   * A color per category label or series label (or series `id`), so a category keeps its color when
   * the data is filtered or sorted. A value is a CSS color or a status key (`'info'`, `'success'`,
   * `'warning'`, `'danger'`, `'neutral'`, `'accent'`).
   */
  readonly colorMap?: Readonly<Record<string, string>>;
  /** Doughnut, pie and (in part) polar area: shape of the slices. */
  readonly arc?: StarChartArcOptions;
  /** Bar charts: shape of the bars. */
  readonly bar?: StarChartBarOptions;
  /** Line and area charts (and line series of a combo chart). */
  readonly line?: StarChartLineOptions;
  /** The legend. */
  readonly legend?: StarChartLegendOptions;
  /**
   * Doughnut and pie: the most slices that are drawn. With more categories, the largest
   * `maxSlices - 1` are drawn and the rest are one "Other" slice. `null` draws every category.
   * Default 4: the first 4 categorical colors stay apart in every pair.
   */
  readonly maxSlices?: number | null;
  /**
   * Formatter functions: values (tooltip, table, legend, data labels, accessible names), axis
   * ticks, category names and shares. Without them, `valueFormat` and `locale` apply.
   */
  readonly format?: StarChartFormatOptions;
  /** Bar, stacked bar, line and area charts: the value axes and the category axis. */
  readonly axes?: StarChartAxesOptions;
  /** Values written on the marks: bars, stacked segments, line points and slices. Off by default. */
  readonly dataLabels?: StarChartDataLabelOptions;
  /**
   * Bar, stacked bar, line and area charts: reference lines, bands and marked points. Their
   * labels are read out with the description of the chart.
   */
  readonly annotations?: readonly StarChartAnnotation[];
  /** How the marks come in: on by default, off with `{ enabled: false }` or reduced motion. */
  readonly animation?: StarChartAnimationOptions;
  /** Clicking, Enter or Space on a data point selects it (`selected`). Default `'none'`. */
  readonly selection?: StarChartSelectionOptions;
  /**
   * Options for a width of the chart: every rule whose `minWidth` and `maxWidth` hold for the
   * width of the chart element merges its `options` over the others, in order. Highcharts
   * `responsive.rules`, ApexCharts `responsive`.
   */
  readonly responsive?: readonly StarChartResponsiveRule[];
  /**
   * Line and area charts with more points than `threshold`: each line keeps the points that
   * keep its shape. The table, the export and the description keep every value. Chart.js
   * `decimation`.
   */
  readonly decimation?: StarChartDecimationOptions;
}

/** Fewer points for long lines. */
export interface StarChartDecimationOptions {
  /** Default true. It applies only above `threshold`, to line and area charts without bars. */
  readonly enabled?: boolean;
  /**
   * `'lttb'` (Largest-Triangle-Three-Buckets) keeps the shape; `'min-max'` keeps every peak and
   * dip. Default `'lttb'`.
   */
  readonly algorithm?: 'lttb' | 'min-max';
  /**
   * Most points to draw per line. Default: twice the width of the plot in pixels, at least
   * 200 (1000 before the plot is measured).
   */
  readonly threshold?: number;
}

/** The entry animation of the marks. */
export interface StarChartAnimationOptions {
  /** Default true. Reduced motion turns it off whatever this says. */
  readonly enabled?: boolean;
  /** Length of the animation of one mark, in milliseconds. Default 400. */
  readonly duration?: number;
  /** A CSS easing function. Default `cubic-bezier(0.2, 0, 0, 1)`. */
  readonly easing?: string;
  /** Delay between one category and the next, in milliseconds. Default 30. */
  readonly stagger?: number;
}

/** Which data points can be selected. */
export interface StarChartSelectionOptions {
  /** `'single'`: one at a time. `'multiple'`: each click adds or removes one. Default `'none'`. */
  readonly mode?: 'none' | 'single' | 'multiple';
}

/** A data point: its series (0 for doughnut, pie and polar area) and its category. */
export interface StarChartPointRef {
  readonly seriesIndex: number;
  readonly index: number;
}

/** Options for a range of chart widths, in CSS pixels. */
export interface StarChartResponsiveRule {
  /** The rule holds up to this width (inclusive). */
  readonly maxWidth?: number;
  /** The rule holds from this width (inclusive). */
  readonly minWidth?: number;
  readonly options: Omit<StarChartOptions, 'responsive'>;
}

/** What a formatter function knows about the value it formats. */
export interface StarChartFormatContext {
  /**
   * Where the text goes: `'value'` (tooltip, table, legend, accessible names), `'tick'` (an axis),
   * `'label'` (a data label) or `'total'` (a total of a stack or a doughnut).
   */
  readonly target: 'value' | 'tick' | 'label' | 'total';
  /** Ticks: the axis. */
  readonly axis?: 'value' | 'secondary';
  /** Category of the value, when it has one. */
  readonly index?: number;
  /** Series of the value, when it has one (its position in `series`). */
  readonly seriesIndex?: number;
  /** Data labels of doughnut and pie slices: the share of the slice, 0 to 100. */
  readonly percent?: number;
}

/** Turns a number into text. */
export type StarChartValueFormatter = (value: number, context: StarChartFormatContext) => string;

/** Formatter functions. A missing one keeps the default text. */
export interface StarChartFormatOptions {
  /** Values: tooltip, table, legend, data labels, totals and accessible names. */
  readonly value?: StarChartValueFormatter;
  /**
   * Ticks of the value axes (an axis `format` wins). Default: `value`, else `valueFormat` with
   * just enough decimals for the ticks.
   */
  readonly tick?: StarChartValueFormatter;
  /**
   * Category names on the axis, in the tooltip, in the table and in accessible names (the
   * category axis `format` wins).
   */
  readonly category?: (label: string, index: number) => string;
  /** Shares in percent (doughnut and pie legend, percent stacks): `percent` is 0 to 100. */
  readonly percent?: (percent: number) => string;
}

/** A value axis. */
export interface StarChartValueAxisOptions {
  /** `false` hides the tick text and gives the room to the plot. Default `true`. */
  readonly show?: boolean;
  /** Grid lines at the ticks. Default `true`. */
  readonly grid?: boolean;
  /** Lower end. Default: from the data (with 0 on a linear axis). */
  readonly min?: number | null;
  /** Upper end. Default: from the data. */
  readonly max?: number | null;
  /** Distance between the ticks (linear axis). Default: a round step. */
  readonly stepSize?: number | null;
  /**
   * `'linear'` (default) or `'log'`: powers of ten are the same distance apart. A log axis draws
   * values that are 0 or less at its lower end.
   */
  readonly scale?: 'linear' | 'log';
  /** Larger values at the bottom (or at the start of a horizontal bar chart). Default `false`. */
  readonly reverse?: boolean;
  /** Title of the axis, written along it. Default none (the secondary axis: its series names). */
  readonly title?: string | null;
  /** Text of the ticks of this axis. */
  readonly format?: StarChartValueFormatter;
}

/** The category axis. */
export interface StarChartCategoryAxisOptions {
  /** `false` hides the category names and gives the room to the plot. Default `true`. */
  readonly show?: boolean;
  /** A grid line at each category. Default `false`. */
  readonly grid?: boolean;
  /**
   * Last category first. `'rtl'` reverses the axis only when the chart is in a right-to-left
   * context, so time runs the way the page reads. Default `false`.
   */
  readonly reverse?: boolean | 'rtl';
  /** Title of the axis. Default none. */
  readonly title?: string | null;
  /**
   * `'time'`: the labels are dates (ISO 8601 text, such as `'2026-03-01'`). They are shown with
   * `dateFormat`, and line and area charts place the points by date, so a gap in time is a gap
   * on the axis. Default `'category'`.
   */
  readonly type?: 'category' | 'time';
  /** Time axis: `Intl.DateTimeFormat` options of the dates. Default: day and short month. */
  readonly dateFormat?: Intl.DateTimeFormatOptions;
  /** Text of each category. */
  readonly format?: (label: string, index: number) => string;
}

/** The axes of bar, stacked bar, line and area charts. */
export interface StarChartAxesOptions {
  /** The value axis (the secondary series have their own). */
  readonly value?: StarChartValueAxisOptions;
  /** The second value axis, at the end of the plot (series with `axis: 'secondary'`). */
  readonly secondary?: StarChartValueAxisOptions;
  /** The category axis. */
  readonly category?: StarChartCategoryAxisOptions;
}

/** Values written on the marks. */
export interface StarChartDataLabelOptions {
  /** Draws the labels. Default `false`. */
  readonly show?: boolean;
  /**
   * `'auto'` (default): after the end of a bar, in the middle of a segment or a slice, above a
   * line point. `'inside'`: inside the end of a bar. `'center'`: in the middle of a bar.
   * `'outside'`: after the end of a bar, and outside a slice.
   */
  readonly position?: 'auto' | 'inside' | 'outside' | 'center';
  /** Slices smaller than this angle, in degrees, have no label. Default 14. */
  readonly minAngle?: number;
  /** Bars and segments shorter than this, in plot units, have no label inside. Default 16. */
  readonly minSize?: number;
  /** Text of the labels. Default: the value format. */
  readonly format?: StarChartValueFormatter;
}

/** Common fields of the annotations. */
export interface StarChartAnnotationBase {
  /** Text drawn next to the annotation and read with the description of the chart. */
  readonly label?: string;
  /** A CSS color or a status key. Default: `--star-chart-annotation`. */
  readonly color?: string;
}

/**
 * A reference line. On a value axis at a value (`axis: 'value'`, default, or `'secondary'`); on
 * the category axis at a category index (fractions fall between two categories).
 */
export interface StarChartLineAnnotation extends StarChartAnnotationBase {
  readonly type: 'line';
  readonly value: number;
  readonly axis?: 'value' | 'secondary' | 'category';
  /** Dash pattern. Default `'4 4'`; `null` is solid. */
  readonly dash?: string | null;
}

/** A band between two values of an axis (category axis: two category indexes). */
export interface StarChartBandAnnotation extends StarChartAnnotationBase {
  readonly type: 'band';
  readonly from: number;
  readonly to: number;
  readonly axis?: 'value' | 'secondary' | 'category';
}

/** A marked point: a category (index or label) and a value. */
export interface StarChartPointAnnotation extends StarChartAnnotationBase {
  readonly type: 'point';
  readonly index: number | string;
  readonly value: number;
  readonly axis?: 'value' | 'secondary';
}

export type StarChartAnnotation =
  StarChartLineAnnotation | StarChartBandAnnotation | StarChartPointAnnotation;

/** A palette: a built-in name, a name of `provideStarCharts({ palettes })`, or CSS colors. */
export type StarChartPalette = 'categorical' | 'status' | (string & {}) | readonly string[];

/** Keys of the status palette (tokens `--star-chart-status-<key>`). */
export type StarChartStatusKey = 'info' | 'success' | 'warning' | 'danger' | 'neutral' | 'accent';

export const STAR_CHART_STATUS_KEYS: readonly StarChartStatusKey[] = [
  'info',
  'success',
  'warning',
  'danger',
  'neutral',
  'accent',
];

/** Shape of the doughnut and pie slices. Angles in degrees, 0 at the top, clockwise. */
export interface StarChartArcOptions {
  /**
   * Doughnut: radius of the hole, in plot units (the outer radius is 110) or as a percent of the
   * outer radius (`'64%'`). The pie has no hole.
   */
  readonly innerRadius?: number | `${number}%`;
  /** Rounded corners of each slice, in plot units. Smaller slices get smaller corners. Default 4. */
  readonly cornerRadius?: number;
  /**
   * Gap between the slices, in degrees at the rim. The gap has the same width all the way to the
   * center (its edges are parallel), so a pie keeps a gap at its center. Default 1.2 (polar
   * area: 0).
   */
  readonly padAngle?: number;
  /** Where the first slice starts. Default 0 (the top). */
  readonly startAngle?: number;
  /** Where the last slice ends. Default 360: a full circle. 180 with `startAngle: -90` is a half doughnut. */
  readonly endAngle?: number;
  /** How far the highlighted slice moves out, in plot units. Default 6; 0 keeps it in place. */
  readonly hoverOffset?: number;
}

/** Shape of the bars. Sizes in plot units (the plot is 640 wide). */
export interface StarChartBarOptions {
  /** Rounded end of each bar. Default 4. */
  readonly cornerRadius?: number;
  /** Widest bar. Default 28. */
  readonly maxWidth?: number;
  /** Share of the category band that a group of bars may fill, from 0 to 1. Default 0.7. */
  readonly widthRatio?: number;
  /** Gap between the bars of one category. Default 2. */
  readonly gap?: number;
}

/** Line and area charts. */
export interface StarChartLineOptions {
  /** Line width, in plot units. Default 2. */
  readonly width?: number;
  /**
   * `'linear'` (default) joins the points with straight lines. `'monotone'` draws a smooth curve
   * that never overshoots the data. `'step'` keeps each value until the next point.
   */
  readonly curve?: 'linear' | 'monotone' | 'step';
  /** Dash pattern of the lines (SVG `stroke-dasharray`, for example `'6 4'`). Default solid. */
  readonly dash?: string | null;
}

/** What a legend row shows. */
export type StarChartLegendDisplay = 'label' | 'value' | 'percent' | 'detail';

export interface StarChartLegendOptions {
  /** `false` hides the legend. Default: shown when the chart has 2 items or more. */
  readonly show?: boolean;
  /** Above, below, or at the start or the end of the plot. Default `'top'` (doughnut and pie: `'end'`). */
  readonly position?: 'top' | 'bottom' | 'start' | 'end';
  /**
   * Doughnut and pie: `'label'`, `'value'` (label and value), `'percent'` (label and share), or
   * `'detail'` (label, value, share and a bar of the share). Default `'detail'`; other chart types
   * show the label.
   */
  readonly display?: StarChartLegendDisplay;
}

/** App-wide chart configuration (`provideStarCharts`). */
export interface StarChartConfig {
  /** Options of every chart. */
  readonly defaults?: StarChartOptions;
  /** Options per chart type, over `defaults`. */
  readonly types?: Readonly<Partial<Record<string, StarChartOptions>>>;
  /** Named option sets, picked with the `theme` input of a chart. */
  readonly themes?: Readonly<Record<string, StarChartOptions>>;
  /** Named palettes, picked with `palette="<name>"`. */
  readonly palettes?: Readonly<Record<string, readonly string[]>>;
}

export const STAR_CHART_CONFIG = new InjectionToken<StarChartConfig>('STAR_CHART_CONFIG', {
  providedIn: 'root',
  factory: () => ({}),
});

/**
 * App-wide chart options, themes and palettes:
 *
 * ```ts
 * provideStarCharts({
 *   defaults: { bar: { cornerRadius: 6 } },
 *   types: { doughnut: { legend: { position: 'end' } } },
 *   themes: { compact: { legend: { display: 'label' } } },
 *   palettes: { brand: ['#0f6cbd', '#c2410c', '#15803d'] },
 * })
 * ```
 */
export function provideStarCharts(config: StarChartConfig): EnvironmentProviders {
  return makeEnvironmentProviders([{ provide: STAR_CHART_CONFIG, useValue: config }]);
}

/** Built-in options per chart type, under every other layer. */
export function starChartLibraryDefaults(type: string): StarChartOptions {
  const round = type === 'doughnut' || type === 'pie';
  return {
    palette: 'categorical',
    maxSlices: 4,
    arc: {
      innerRadius: '64%',
      cornerRadius: round ? 4 : 0,
      padAngle: round ? 1.2 : 0,
      startAngle: 0,
      endAngle: 360,
      hoverOffset: round ? 6 : 0,
    },
    bar: { cornerRadius: 4, maxWidth: 28, widthRatio: 0.7, gap: 2 },
    line: { width: 2, curve: 'linear', dash: null },
    legend: { position: round ? 'end' : 'top', display: round ? 'detail' : 'label' },
    axes: {
      value: { show: true, grid: true, scale: 'linear', reverse: false },
      secondary: { show: true, grid: false, scale: 'linear', reverse: false },
      category: { show: true, grid: false, reverse: false, type: 'category' },
    },
    dataLabels: { show: false, position: 'auto', minAngle: 14, minSize: 16 },
    animation: { enabled: true, duration: 400, easing: 'cubic-bezier(0.2, 0, 0, 1)', stagger: 30 },
    selection: { mode: 'none' },
    decimation: { enabled: true, algorithm: 'lttb' },
  };
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

/**
 * Merges option layers, later over earlier. Plain objects merge key by key; arrays and other
 * values replace; `undefined` keeps the earlier value (`null` is a value).
 */
export function starMergeChartOptions(
  ...layers: readonly (StarChartOptions | null | undefined)[]
): StarChartOptions {
  const merge = (base: Record<string, unknown>, over: Record<string, unknown>) => {
    const out: Record<string, unknown> = { ...base };
    for (const key of Object.keys(over)) {
      const value = over[key];
      if (value === undefined) continue;
      out[key] =
        isPlainObject(value) && isPlainObject(out[key])
          ? merge(out[key] as Record<string, unknown>, value)
          : value;
    }
    return out;
  };
  let result: Record<string, unknown> = {};
  for (const layer of layers) if (layer) result = merge(result, layer as Record<string, unknown>);
  return result as StarChartOptions;
}

/**
 * A color of `colorMap`, of a series or of a point: a status key becomes its token, any other text
 * is a CSS color.
 */
export function starChartColor(value: string): string {
  return (STAR_CHART_STATUS_KEYS as readonly string[]).includes(value)
    ? `var(--star-chart-status-${value})`
    : value;
}

/**
 * The color at `index` of a palette. Categorical: the 8 slots (repeat after 8). Status: the status
 * keys in order. A named palette of the config, or a list: its colors in order, repeated.
 */
export function starPaletteColor(
  palette: StarChartPalette | undefined,
  index: number,
  named: Readonly<Record<string, readonly string[]>> = {},
): string {
  const i = Math.max(0, Math.floor(index));
  const list = Array.isArray(palette)
    ? (palette as readonly string[])
    : typeof palette === 'string' && palette !== 'categorical' && palette !== 'status'
      ? named[palette]
      : undefined;
  if (list?.length) return starChartColor(list[i % list.length]);
  if (palette === 'status')
    return starChartColor(STAR_CHART_STATUS_KEYS[i % STAR_CHART_STATUS_KEYS.length]);
  return `var(--star-chart-${(i % 8) + 1})`;
}
