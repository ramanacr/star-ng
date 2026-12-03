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
}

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
  /** Gap between the slices, in degrees. Default 1.2 (polar area: 0). */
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
