import { _IdGenerator } from '@angular/cdk/a11y';
import { isPlatformBrowser, NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
  afterRenderEffect,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  input,
  isDevMode,
  linkedSignal,
  model,
  output,
  PLATFORM_ID,
  signal,
  untracked,
} from '@angular/core';
import {
  injectStarControlDefaults,
  STAR_UI_TEXT,
  StarDirectionService,
  starIsRtl,
  StarStyled,
  ɵSTAR_PART_HOST,
} from '@star-ng/ui/core';
import {
  STAR_CHART_CONFIG,
  StarChartAnimationOptions,
  StarChartAnnotation,
  StarChartArcOptions,
  StarChartAxesOptions,
  StarChartBarOptions,
  starChartColor,
  StarChartDataLabelOptions,
  StarChartDecimationOptions,
  StarChartFormatContext,
  StarChartFormatOptions,
  StarChartLegendDisplay,
  StarChartLegendOptions,
  starChartLibraryDefaults,
  StarChartLineOptions,
  StarChartOptions,
  StarChartPalette,
  StarChartPointRef,
  StarChartResponsiveRule,
  StarChartValueAxisOptions,
  starMergeChartOptions,
  starPaletteColor,
} from './chart-config';
import {
  starChartCsv,
  StarChartCsvOptions,
  starChartPng,
  starChartSvgDocument,
  starChartViewBox,
} from './chart-export';
import {
  areaRadius,
  axisAngles,
  boundedScale,
  cleanPoints,
  labelAnchor,
  labelOffset,
  labelTimes,
  linearRadius,
  linePath,
  logScale,
  lttbIndices,
  markerPath,
  minMaxIndices,
  niceScale,
  polarPoint,
  polarSectors,
  polygonPath,
  ringPath,
  roundedSectorPath,
  scalePosition,
  scaleShare,
  scatterScales,
  sectorPath,
  stackColumns,
  stackExtent,
  StarChartScale,
  StarChartStackSegment,
  tickDecimals,
  toFinite,
  truncateLabel,
} from './chart-geometry';
import {
  StarChartCenter,
  StarChartCenterContext,
  starChartClampCursor,
  StarChartLegendItem,
  StarChartLegendItemContext,
  StarChartLegendItemInfo,
  starChartMoveCursor,
  StarChartPointCursor,
  StarChartPointInfo,
  StarChartPointRows,
  StarChartPointSelectEvent,
  StarChartPointTarget,
  StarChartTooltip,
  StarChartTooltipContext,
} from './chart-interaction';

export interface StarChartSeries {
  /**
   * Key of the series in `colorMap` (and later of its selection and animation). Default: the
   * label.
   */
  readonly id?: string;
  readonly label: string;
  readonly data: readonly number[];
  /**
   * Color of the series: a CSS color, a status key (`'success'`…), or a function that picks a
   * color per point (for example by value; return nothing to keep the series color). Default: the
   * palette color at the position of the series.
   */
  readonly color?: string | StarChartColorFn;
  /**
   * A color per point, by position in `data` (bars, slices, sectors, segments). An empty entry
   * keeps the series color.
   */
  readonly colors?: readonly (string | null | undefined)[];
  /**
   * Bar, line and area charts: draw this series as bars or as a line, for a combo chart (Chart.js
   * dataset `type`). Default: the chart type.
   */
  readonly type?: 'bar' | 'line';
  /**
   * Bar, line and area charts (not horizontal): `'secondary'` measures this series on a second
   * value axis at the end of the plot (Chart.js `yAxisID`). Default `'primary'`.
   */
  readonly axis?: 'primary' | 'secondary';
}

/** What a color function of a series gets, per point. */
export interface StarChartColorContext {
  /** Position of the point in `data` (the category). */
  readonly index: number;
  /** Category label of the point. */
  readonly label: string;
  readonly value: number;
  /** Position of the series in `series`. */
  readonly seriesIndex: number;
  readonly seriesLabel: string;
}

/** Picks the color of a point; nothing keeps the series color. */
export type StarChartColorFn = (context: StarChartColorContext) => string | null | undefined;

/** One point of a scatter series. */
export interface StarChartPoint {
  readonly x: number;
  readonly y: number;
}

/**
 * A scatter series: points with an x and a y value. Points with a missing or not finite `x` or
 * `y` are left out of the plot and the table.
 */
export interface StarChartPointSeries {
  readonly id?: string;
  readonly label: string;
  readonly color?: string;
  readonly data: readonly StarChartPoint[];
}

export type StarChartType =
  'bar' | 'stacked-bar' | 'line' | 'area' | 'doughnut' | 'pie' | 'radar' | 'polar-area' | 'scatter';

/**
 * Categorical slots, in fixed order (never cycled). Validated with the dataviz palette checks:
 * light on #ffffff and dark on #0f1216 pass lightness, chroma, CVD (adjacent ΔE ≥ 8.4) and
 * normal-vision floors. Slots 3–5 are below 3:1 on white, so every chart ships a table view.
 * Defined as design tokens `--star-chart-1…8` in `styles/_tokens.scss`.
 */
export const STAR_CHART_SLOTS = 8;

const W = 640;
const H = 280;
const PAD = { top: 16, right: 16, bottom: 36, left: 48 };
/** Scatter has axis titles, so it keeps more room at the left, top and bottom. */
const SCATTER_PAD = { top: 24, right: 20, bottom: 44, left: 56 };
/** Radar and polar area use a squarer view box than the axis charts: the plot is a circle. */
const RADIAL_W = 520;
const RADIAL_H = 300;
/** Radius of the radar and polar area plots, and the room for the labels around them. */
const RADIAL = 105;
const RADIAL_LABEL_GAP = 12;
/** Longest category label at a radar or polar axis, in characters, before it is cut. */
const RADIAL_LABEL_CHARS = 18;
const MARKER_RADIUS = 5;

/** The number of an element of a series: a plain value, or the y of a point. */
function valueOf(element: number | StarChartPoint): number {
  return element !== null && typeof element === 'object' ? element.y : element;
}

function extentOf(values: readonly number[]): { min: number; max: number } {
  let min = Infinity;
  let max = -Infinity;
  for (const raw of values) {
    const v = toFinite(raw, NaN);
    if (v < min) min = v;
    if (v > max) max = v;
  }
  return min <= max ? { min, max } : { min: 0, max: 0 };
}

/** What a chart plugin hook gets. */
export interface StarChartPluginContext {
  /** The plot SVG. Its `viewBox` sets the coordinates. */
  readonly svg: SVGSVGElement;
  /**
   * A group for the elements of the plugin: the first child of the SVG in `beforeDraw` (drawn
   * under the chart), the last child in `afterDraw` (drawn over it). It has `aria-hidden`: the
   * data table and the marks carry the data. The chart empties it before each draw.
   */
  readonly layer: SVGGElement;
  readonly type: StarChartType;
  readonly labels: readonly string[];
  readonly series: readonly (StarChartSeries | StarChartPointSeries)[];
  /** The options of every layer, merged (with the `responsive` rules that hold). */
  readonly options: StarChartOptions;
  /** Bars run from left to right; `category` is then a `y` and `value` an `x`. */
  readonly horizontal: boolean;
  /** Width of the plot on the screen, in pixels; 0 before it is measured and on the server. */
  readonly pixelWidth: number;
  /**
   * Bar, stacked bar, line and area charts: the plot area inside the axes, in `viewBox` units.
   * `null` for the other types.
   */
  readonly plot: {
    readonly left: number;
    readonly top: number;
    readonly width: number;
    readonly height: number;
  } | null;
  /** Position of the middle of a category along the category axis (NaN without `plot`). */
  category(index: number): number;
  /** Position of a value along the value axis or the second value axis (NaN without `plot`). */
  value(value: number, axis?: 'value' | 'secondary'): number;
}

/**
 * A plugin of `star-chart` (the `plugins` input), for example a target line or a background band.
 * The hooks run after each render of the chart and after `refresh()`, untracked (a signal that a
 * hook reads does not draw the chart again; call `refresh()`). Draw only into `layer`; an error
 * in a hook is logged and the other plugins still run. PrimeNG `plugins` (Chart.js plugins);
 * this interface is small and works on the SVG.
 */
export interface StarChartPlugin {
  /** Name of the plugin; the layers have `data-star-plugin="<id>:before"` and `"<id>:after"`. */
  readonly id: string;
  /** Draws under the chart. */
  beforeDraw?(context: StarChartPluginContext): void;
  /** Draws over the chart. */
  afterDraw?(context: StarChartPluginContext): void;
}

const SVG_NS = 'http://www.w3.org/2000/svg';

/** An annotation in plot units: a line (`x1`…`y2`), a band (`x`, `y`, `width`, `height`) or a point. */
interface AnnotationMark {
  readonly key: string;
  readonly kind: 'line' | 'band' | 'point';
  readonly color: string | null;
  readonly dash: string | null;
  readonly x1: number;
  readonly x2: number;
  readonly y1: number;
  readonly y2: number;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly label: string;
  readonly lx: number;
  readonly ly: number;
  readonly anchor: 'start' | 'middle' | 'end';
}

/**
 * Chart (PrimeNG `p-chart` without Chart.js): dependency-free SVG bar, stacked bar, line, area,
 * doughnut, pie, radar, polar area and scatter charts.
 * One y-axis, recessive grid, 2px lines, 4px rounded bar ends on the baseline, 2px surface gaps,
 * legend for 2+ series, hover tooltip per mark (crosshair on line), and a data table (visible on
 * demand, always present for screen readers). Colors are fixed series slots in both themes.
 *
 * ```html
 * <star-chart type="bar" title="Orders per month" [labels]="months" [series]="volume" />
 * ```
 */
@Component({
  selector: 'star-chart',
  hostDirectives: [{ directive: StarStyled, inputs: ['pt', 'unstyled'] }],
  viewProviders: [{ provide: ɵSTAR_PART_HOST, useExisting: StarStyled }],
  imports: [NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'star-chart',
    '(click)': 'onPlotClick($event)',
    '[class.star-chart--legend-bottom]': "legendAt() === 'bottom'",
    '[class.star-chart--legend-start]': "legendAt() === 'start'",
    '[class.star-chart--legend-end]': "legendAt() === 'end'",
    '[class]': 'themeClass()',
    '[class.star-chart--animate]': 'animated()',
    '[class.star-chart--horizontal]': 'isHorizontal()',
    '[class.star-chart--reversed]': 'categoryReversed()',
    '[style.--star-chart-duration]': 'motion().duration',
    '[style.--star-chart-easing]': 'motion().easing',
    '[style.--star-chart-stagger]': 'motion().stagger',
  },
  template: `
    <figure
      data-star-part="figurePanel"
      class="star-chart__figure"
      [attr.aria-labelledby]="titleId"
      [attr.aria-describedby]="descriptionId"
    >
      <figcaption data-star-part="head" class="star-chart__head">
        <span data-star-part="titleText" class="star-chart__title" [id]="titleId">{{
          title()
        }}</span>
        <button
          data-star-part="headButton"
          type="button"
          class="star-btn star-btn--ghost star-btn--sm"
          [attr.aria-pressed]="showTable()"
          (click)="showTable.set(!showTable())"
        >
          <i
            data-star-part="headIcon"
            class="ph-bold"
            [class.ph-table]="!showTable()"
            [class.ph-chart-bar]="showTable()"
            aria-hidden="true"
          ></i>
          {{ showTable() ? text.chartView : text.tableView }}
        </button>
      </figcaption>
      <p class="star-sr-only" [id]="descriptionId">{{ description() }}</p>

      <div data-star-part="body" class="star-chart__body">
        @if (legendShown()) {
          @if (round()) {
            <!-- Doughnut and pie: one row per slice. A row highlights its slice on hover and
                 focus (and the slice its row); a click, Enter or Space emits legendSelect and,
                 with legendSelectsPoint, selects the slice. -->
            <ul
              data-star-part="legend"
              class="star-chart__legend star-chart__legend--rows"
              [class.star-chart__legend--detail]="legendDisplay() === 'detail'"
              [attr.aria-label]="text.chartSliceLegend"
            >
              @for (item of legendItems(); track $index; let i = $index) {
                <li data-star-part="legendRow">
                  <button
                    data-star-part="legendItem"
                    type="button"
                    class="star-chart__legend-item star-chart__legend-row"
                    [class.star-chart__legend-row--active]="hover() === i"
                    (mouseenter)="hover.set(i)"
                    (mouseleave)="hover.set(null)"
                    (focus)="hover.set(i)"
                    (blur)="hover.set(null)"
                    (click)="onSliceRow(i)"
                  >
                    @if (legendTemplate(); as custom) {
                      <ng-container
                        *ngTemplateOutlet="custom.template; context: legendContext(item, i)"
                      />
                    } @else {
                      <span
                        data-star-part="swatchText"
                        class="star-chart__swatch"
                        [style.background]="item.color"
                      ></span>
                      <!-- &ngsp; keeps a space between the parts in the name of the button. -->
                      <span data-star-part="legendLabel" class="star-chart__legend-label">{{
                        item.label
                      }}</span>&ngsp;
                      @if (legendDisplay() === 'value' || legendDisplay() === 'detail') {
                        <span data-star-part="legendValueText" class="star-chart__legend-value">{{
                          formatValue(item.value ?? 0)
                        }}</span>&ngsp;
                      }
                      @if (legendDisplay() === 'percent' || legendDisplay() === 'detail') {
                        <span data-star-part="legendShareText" class="star-chart__legend-percent">{{
                          pct(item.percent)
                        }}</span>
                      }
                      @if (legendDisplay() === 'detail') {
                        <span
                          data-star-part="sharePanel"
                          class="star-chart__legend-bar"
                          aria-hidden="true"
                          ><span
                            data-star-part="shareTrack"
                            class="star-chart__legend-fill"
                            [style.width.%]="item.percent"
                            [style.background]="item.color"
                          ></span
                        ></span>
                      }
                    }
                  </button>
                </li>
              }
            </ul>
          } @else {
            <!-- Each series name is a toggle button: pressed while the series is shown. A click,
                 Enter or Space toggles the series and emits legendSelect. -->
            <ul
              data-star-part="legend"
              class="star-chart__legend star-chart__legend--toggle"
              [attr.aria-label]="text.chartLegend"
            >
              @for (item of legendItems(); track item.slot; let i = $index) {
                <li data-star-part="legendRow">
                  <button
                    data-star-part="legendItem"
                    type="button"
                    class="star-chart__legend-item"
                    [attr.aria-pressed]="!item.hidden"
                    (click)="onSeriesItem(item.slot)"
                  >
                    @if (legendTemplate(); as custom) {
                      <ng-container
                        *ngTemplateOutlet="custom.template; context: legendContext(item, i)"
                      />
                    } @else {
                      @if (item.shape) {
                        <svg
                          data-star-part="swatchIcon"
                          class="star-chart__swatch-shape"
                          viewBox="-6 -6 12 12"
                        >
                          <path
                            data-star-part="markerItem"
                            class="star-chart__mark star-chart__marker"
                            [attr.d]="item.shape"
                            [style.--mark]="item.color"
                          />
                        </svg>
                      } @else {
                        <span
                          data-star-part="swatchText"
                          class="star-chart__swatch"
                          [style.background]="item.color"
                        ></span>
                      }
                      {{ item.label }}
                    }
                  </button>
                </li>
              }
            </ul>
          }
        }

        <div
          data-star-part="frame"
          class="star-chart__frame"
          [class.star-chart__frame--round]="kind() === 'round'"
          [hidden]="showTable()"
        >
          <div
            data-star-part="plot"
            class="star-chart__plot"
            aria-hidden="true"
            (mouseleave)="hover.set(null)"
          >
            @switch (kind()) {
              @case ('round') {
                <svg
                  data-star-part="graphic"
                  [attr.viewBox]="
                    roundBox().x + ' ' + roundBox().y + ' ' + roundBox().w + ' ' + roundBox().h
                  "
                  class="star-chart__svg star-chart__svg--round"
                >
                  <g>
                    @for (slice of slices(); track $index; let i = $index) {
                      @if (slice.path) {
                        <path
                          data-star-part="sliceItem"
                          class="star-chart__slice"
                          [attr.d]="slice.path"
                          [style.fill]="slice.color"
                          [style.--star-chart-i]="i"
                          [class.star-chart__mark--selected]="isSelected(0, i)"
                          [style.transform]="
                            hover() === i && (slice.dx || slice.dy)
                              ? 'translate(' + slice.dx + 'px, ' + slice.dy + 'px)'
                              : null
                          "
                          [class.star-chart__mark--dim]="hover() !== null && hover() !== i"
                          [class.star-chart__slice--active]="hover() === i"
                          (mouseenter)="hover.set(i)"
                        />
                      }
                    }
                    @for (label of sliceLabels(); track label.key) {
                      <text
                        data-star-part="dataLabel"
                        class="star-chart__data-label"
                        [attr.x]="label.x"
                        [attr.y]="label.y"
                        [attr.text-anchor]="label.anchor"
                        [class.star-chart__mark--dim]="hover() !== null && hover() !== label.index"
                      >
                        {{ label.text }}
                      </text>
                    }
                    @if (type() === 'doughnut' && !centerTemplate()) {
                      <text
                        data-star-part="totalText"
                        class="star-chart__total"
                        y="-2"
                        text-anchor="middle"
                      >
                        {{ formatValue(total(), TOTAL) }}
                      </text>
                      <text
                        data-star-part="totalLabel"
                        class="star-chart__total-label"
                        y="18"
                        text-anchor="middle"
                      >
                        {{ text.chartTotal }}
                      </text>
                    }
                  </g>
                </svg>
                @if (type() === 'doughnut' && centerTemplate(); as custom) {
                  <div data-star-part="centerPanel" class="star-chart__center">
                    <ng-container *ngTemplateOutlet="custom.template; context: centerContext()" />
                  </div>
                }
                @if (hover() !== null) {
                  @let slice = slices()[hover()!];
                  @if (slice) {
                    <div
                      data-star-part="tipPanel"
                      class="star-chart__tip"
                      [style.left.%]="50"
                      [style.top.%]="8"
                    >
                      @if (tooltipTemplate(); as custom) {
                        <ng-container
                          *ngTemplateOutlet="custom.template; context: tooltipContext()"
                        />
                      } @else {
                        <span
                          data-star-part="swatchText"
                          class="star-chart__swatch"
                          [style.background]="slice.color"
                        ></span>
                        {{ slice.label }}:
                        <strong data-star-part="tipText">{{ formatValue(slice.value) }}</strong> ({{
                          pct(slice.percent)
                        }})
                      }
                    </div>
                  }
                }
              }
              @case ('radar') {
                @let plot = radar();
                <svg
                  data-star-part="graphic"
                  [attr.viewBox]="'0 0 ' + RW + ' ' + RH"
                  class="star-chart__svg"
                >
                  <g [attr.transform]="'translate(' + RW / 2 + ',' + RH / 2 + ')'">
                    @for (ring of plot.rings; track ring.value) {
                      <path
                        data-star-part="ringItem"
                        class="star-chart__ring"
                        [attr.d]="ring.path"
                      />
                    }
                    @for (spoke of plot.spokes; track $index) {
                      <line
                        data-star-part="grid"
                        class="star-chart__grid"
                        x1="0"
                        y1="0"
                        [attr.x2]="spoke.x"
                        [attr.y2]="spoke.y"
                      />
                    }
                    @if (hover() !== null && plot.spokes[hover()!]) {
                      <line
                        data-star-part="crosshairItem"
                        class="star-chart__crosshair"
                        x1="0"
                        y1="0"
                        [attr.x2]="plot.spokes[hover()!].x"
                        [attr.y2]="plot.spokes[hover()!].y"
                      />
                    }
                    @for (polygon of plot.polygons; track polygon.label) {
                      <path
                        data-star-part="polygonItem"
                        class="star-chart__mark star-chart__polygon"
                        [attr.d]="polygon.path"
                        [style.--mark]="polygon.color"
                      />
                    }
                    @for (polygon of plot.polygons; track polygon.label) {
                      @for (vertex of polygon.vertices; track vertex.index) {
                        <path
                          data-star-part="vertexItem"
                          class="star-chart__mark star-chart__vertex"
                          [attr.d]="vertex.shape"
                          [style.--mark]="polygon.color"
                          [style.--star-chart-i]="vertex.index"
                          [class.star-chart__mark--selected]="
                            isSelected(polygon.slot, vertex.index)
                          "
                        />
                      }
                    }
                    @for (ring of plot.rings; track ring.value) {
                      <text
                        data-star-part="ringLabel"
                        class="star-chart__ring-label"
                        [attr.x]="4"
                        [attr.y]="-ring.radius + 11"
                        text-anchor="start"
                      >
                        {{ ring.text }}
                      </text>
                    }
                    @for (label of plot.labels; track $index) {
                      <text
                        data-star-part="axis"
                        class="star-chart__axis"
                        [attr.x]="label.x"
                        [attr.y]="label.y"
                        [attr.dy]="label.dy"
                        [attr.text-anchor]="label.anchor"
                      >
                        {{ label.text }}
                        @if (label.text !== label.full) {
                          <title>{{ label.full }}</title>
                        }
                      </text>
                    }
                    @for (hit of plot.hits; track $index; let i = $index) {
                      <path class="star-chart__hit" [attr.d]="hit" (mouseenter)="hover.set(i)" />
                    }
                  </g>
                </svg>
                @if (hover() !== null && labels()[hover()!] !== undefined) {
                  <div data-star-part="tipPanel" class="star-chart__tip star-chart__tip--corner">
                    @if (tooltipTemplate(); as custom) {
                      <ng-container
                        *ngTemplateOutlet="custom.template; context: tooltipContext()"
                      />
                    } @else {
                      <span data-star-part="tipHeader" class="star-chart__tip-title">{{
                        categoryNames()[hover()!]
                      }}</span>
                      @for (s of drawn(); track s.slot) {
                        <span data-star-part="tipRow" class="star-chart__tip-row">
                          <span
                            data-star-part="swatchText"
                            class="star-chart__swatch"
                            [style.background]="color(s.slot)"
                          ></span>
                          {{ s.label }}:
                          <strong data-star-part="valueText">{{ cell(s, hover()!) }}</strong>
                        </span>
                      }
                    }
                  </div>
                }
              }
              @case ('polar') {
                @let plot = polar();
                <svg
                  data-star-part="graphic"
                  [attr.viewBox]="'0 0 ' + RW + ' ' + RH"
                  class="star-chart__svg"
                >
                  <g [attr.transform]="'translate(' + RW / 2 + ',' + RH / 2 + ')'">
                    @for (ring of plot.rings; track ring.value) {
                      <circle
                        data-star-part="ringItem"
                        class="star-chart__ring"
                        [attr.r]="ring.radius"
                      />
                    }
                    @for (sector of plot.sectors; track sector.index) {
                      @if (sector.path) {
                        <path
                          data-star-part="sectorItem"
                          class="star-chart__mark star-chart__sector"
                          [attr.d]="sector.path"
                          [style.--mark]="sector.color"
                          [style.--star-chart-i]="sector.index"
                          [class.star-chart__mark--selected]="isSelected(0, sector.index)"
                          [class.star-chart__mark--dim]="
                            hover() !== null && hover() !== sector.index
                          "
                        />
                      }
                    }
                    @for (ring of plot.rings; track ring.value) {
                      <text
                        data-star-part="ringLabel"
                        class="star-chart__ring-label"
                        [attr.x]="ring.x"
                        [attr.y]="ring.y"
                        text-anchor="start"
                      >
                        {{ ring.text }}
                      </text>
                    }
                    @for (sector of plot.sectors; track sector.index) {
                      <text
                        data-star-part="axis"
                        class="star-chart__axis"
                        [attr.x]="sector.label.x"
                        [attr.y]="sector.label.y"
                        [attr.dy]="sector.label.dy"
                        [attr.text-anchor]="sector.label.anchor"
                      >
                        {{ sector.label.text }}
                        @if (sector.label.text !== sector.label.full) {
                          <title>{{ sector.label.full }}</title>
                        }
                      </text>
                    }
                    @for (sector of plot.sectors; track sector.index) {
                      <path
                        class="star-chart__hit"
                        [attr.d]="sector.hit"
                        (mouseenter)="hover.set(sector.index)"
                      />
                    }
                  </g>
                </svg>
                @if (hover() !== null) {
                  @let sector = plot.sectors[hover()!];
                  @if (sector) {
                    <div data-star-part="tipPanel" class="star-chart__tip star-chart__tip--corner">
                      @if (tooltipTemplate(); as custom) {
                        <ng-container
                          *ngTemplateOutlet="custom.template; context: tooltipContext()"
                        />
                      } @else {
                        <span data-star-part="tipHeader" class="star-chart__tip-title">{{
                          sector.label.full
                        }}</span>
                        <span data-star-part="tipRow" class="star-chart__tip-row">
                          <span
                            data-star-part="swatchText"
                            class="star-chart__swatch"
                            [style.background]="color(0)"
                          ></span>
                          {{ valueName() }}:
                          <strong data-star-part="valueText">{{
                            formatValue(sector.value)
                          }}</strong>
                        </span>
                      }
                    </div>
                  }
                }
              }
              @case ('scatter') {
                @let plot = scatter();
                <svg
                  data-star-part="graphic"
                  [attr.viewBox]="'0 0 ' + W + ' ' + H"
                  class="star-chart__svg"
                >
                  @for (tick of plot.yTicks; track tick.value) {
                    <line
                      data-star-part="grid"
                      class="star-chart__grid"
                      [attr.x1]="SP.left"
                      [attr.x2]="W - SP.right"
                      [attr.y1]="tick.position"
                      [attr.y2]="tick.position"
                    />
                    <text
                      data-star-part="axis"
                      class="star-chart__axis"
                      [attr.x]="SP.left - 8"
                      [attr.y]="tick.position + 4"
                      text-anchor="end"
                    >
                      {{ tick.text }}
                    </text>
                  }
                  @for (tick of plot.xTicks; track tick.value) {
                    <line
                      data-star-part="grid"
                      class="star-chart__grid"
                      [attr.x1]="tick.position"
                      [attr.x2]="tick.position"
                      [attr.y1]="SP.top"
                      [attr.y2]="H - SP.bottom"
                    />
                    <text
                      data-star-part="axis"
                      class="star-chart__axis"
                      [attr.x]="tick.position"
                      [attr.y]="H - SP.bottom + 16"
                      text-anchor="middle"
                    >
                      {{ tick.text }}
                    </text>
                  }
                  @if (categoryLabel()) {
                    <text
                      data-star-part="axisLabel"
                      class="star-chart__axis-title"
                      [attr.x]="W - SP.right"
                      [attr.y]="H - 4"
                      text-anchor="end"
                    >
                      {{ categoryLabel() }}
                    </text>
                  }
                  @if (valueLabel()) {
                    <text
                      data-star-part="axisLabel"
                      class="star-chart__axis-title"
                      x="4"
                      y="12"
                      text-anchor="start"
                    >
                      {{ valueLabel() }}
                    </text>
                  }
                  @for (point of plot.points; track point.index) {
                    <path
                      data-star-part="pointItem"
                      class="star-chart__mark star-chart__point"
                      [attr.d]="point.shape"
                      [style.--mark]="point.color"
                      [style.--star-chart-i]="point.local"
                      [class.star-chart__mark--selected]="isSelected(point.series, point.local)"
                      [class.star-chart__mark--dim]="hover() !== null && hover() !== point.index"
                    />
                  }
                  @for (point of plot.points; track point.index) {
                    <circle
                      class="star-chart__hit"
                      r="10"
                      [attr.cx]="point.px"
                      [attr.cy]="point.py"
                      (mouseenter)="hover.set(point.index)"
                    />
                  }
                </svg>
                @if (hover() !== null) {
                  @let point = plot.points[hover()!];
                  @if (point) {
                    <div
                      data-star-part="tipPanel"
                      class="star-chart__tip star-chart__tip--point"
                      [style.left.%]="(point.px / W) * 100"
                      [style.top.%]="(point.py / H) * 100"
                      [style.translate]="
                        point.px / W > 0.7 ? '-100% 0' : point.px / W < 0.3 ? '0 0' : null
                      "
                    >
                      @if (tooltipTemplate(); as custom) {
                        <ng-container
                          *ngTemplateOutlet="custom.template; context: tooltipContext()"
                        />
                      } @else {
                        <span data-star-part="tipHeader" class="star-chart__tip-title">{{
                          point.seriesLabel
                        }}</span>
                        <span data-star-part="tipRow" class="star-chart__tip-row">
                          <svg
                            data-star-part="swatchIcon"
                            class="star-chart__swatch-shape"
                            viewBox="-6 -6 12 12"
                          >
                            <path
                              data-star-part="markerItem"
                              class="star-chart__mark star-chart__marker"
                              [attr.d]="point.legendShape"
                              [style.--mark]="point.color"
                            />
                          </svg>
                          {{ xName() }}:
                          <strong data-star-part="valueText">{{ precise(point.x) }}</strong>
                        </span>
                        <span
                          data-star-part="tipRow"
                          class="star-chart__tip-row star-chart__tip-indent"
                        >
                          {{ yName() }}:
                          <strong data-star-part="valueText">{{ precise(point.y) }}</strong>
                        </span>
                      }
                    </div>
                  }
                }
              }
              @default {
                <svg
                  data-star-part="graphic"
                  [attr.viewBox]="'0 0 ' + W + ' ' + H"
                  class="star-chart__svg"
                  [class.star-chart__svg--zoom]="textZoom() > 1"
                  [style.--star-chart-zoom]="textZoom()"
                >
                  @for (tick of valueTicks(); track tick.value) {
                    @if (tick.grid) {
                      <line
                        data-star-part="grid"
                        class="star-chart__grid"
                        [attr.x1]="tick.x1"
                        [attr.x2]="tick.x2"
                        [attr.y1]="tick.y1"
                        [attr.y2]="tick.y2"
                      />
                    }
                    @if (tick.show) {
                      <text
                        data-star-part="axis"
                        class="star-chart__axis"
                        [attr.x]="tick.tx"
                        [attr.y]="tick.ty"
                        [attr.text-anchor]="tick.anchor"
                      >
                        {{ tick.text }}
                      </text>
                    }
                  }
                  @for (line of categoryGrid(); track $index) {
                    <line
                      data-star-part="grid"
                      class="star-chart__grid"
                      [attr.x1]="line.x1"
                      [attr.x2]="line.x2"
                      [attr.y1]="line.y1"
                      [attr.y2]="line.y2"
                    />
                  }
                  @for (title of axisTitles(); track title.key) {
                    <text
                      data-star-part="axisLabel"
                      class="star-chart__axis-title"
                      [attr.x]="title.x"
                      [attr.y]="title.y"
                      text-anchor="middle"
                      [attr.transform]="
                        title.rotate ? 'rotate(-90 ' + title.x + ' ' + title.y + ')' : null
                      "
                    >
                      {{ title.text }}
                    </text>
                  }
                  @for (mark of annotationMarks(); track mark.key) {
                    @if (mark.kind === 'band') {
                      <rect
                        data-star-part="annotationBandItem"
                        class="star-chart__annotation-band"
                        [attr.x]="mark.x"
                        [attr.y]="mark.y"
                        [attr.width]="mark.width"
                        [attr.height]="mark.height"
                        [style.fill]="mark.color"
                      />
                    }
                  }
                  @if (secondaryTitle()) {
                    <text
                      data-star-part="axisLabel"
                      class="star-chart__axis-title"
                      [attr.x]="W - 4"
                      y="10"
                      text-anchor="end"
                    >
                      {{ secondaryTitle() }}
                    </text>
                  }
                  @for (tick of secondaryTicks(); track tick.value) {
                    @if (tick.grid) {
                      <line
                        data-star-part="grid"
                        class="star-chart__grid star-chart__grid--secondary"
                        [attr.x1]="tick.x1"
                        [attr.x2]="tick.x2"
                        [attr.y1]="tick.y"
                        [attr.y2]="tick.y"
                      />
                    }
                    @if (tick.show) {
                      <text
                        data-star-part="axis"
                        class="star-chart__axis"
                        [attr.x]="tick.tx"
                        [attr.y]="tick.ty"
                        text-anchor="start"
                      >
                        {{ tick.text }}
                      </text>
                    }
                  }
                  @if (baseline(); as base) {
                    <line
                      data-star-part="baselineItem"
                      class="star-chart__baseline"
                      [attr.x1]="base.x1"
                      [attr.x2]="base.x2"
                      [attr.y1]="base.y1"
                      [attr.y2]="base.y2"
                    />
                  }
                  @for (label of axisLabels(); track $index) {
                    @if (label.show) {
                      <text
                        data-star-part="axis"
                        class="star-chart__axis star-chart__axis--category"
                        [attr.x]="label.x"
                        [attr.y]="label.y"
                        [attr.text-anchor]="label.anchor"
                      >
                        {{ label.text }}
                        @if (label.text !== label.full) {
                          <title>{{ label.full }}</title>
                        }
                      </text>
                    }
                  }
                  @if (type() === 'stacked-bar') {
                    @for (segment of segments(); track segment.key) {
                      <rect
                        data-star-part="segmentItem"
                        class="star-chart__mark star-chart__segment"
                        [attr.x]="segment.x"
                        [attr.y]="segment.y"
                        [attr.width]="segment.width"
                        [attr.height]="segment.height"
                        [style.--mark]="segment.color"
                        [style.--star-chart-i]="segment.index"
                        [class.star-chart__mark--selected]="isSelected(segment.slot, segment.index)"
                        [class.star-chart__mark--dim]="
                          hover() !== null && hover() !== segment.index
                        "
                      />
                    }
                  } @else {
                    @for (bar of bars(); track bar.key) {
                      <path
                        data-star-part="barItem"
                        class="star-chart__bar"
                        [attr.d]="bar.path"
                        [style.fill]="bar.color"
                        [style.--star-chart-i]="bar.index"
                        [class.star-chart__bar--back]="
                          isHorizontal() ? bar.end < bar.base : bar.end > bar.base
                        "
                        [class.star-chart__mark--selected]="isSelected(bar.slot, bar.index)"
                        [class.star-chart__mark--dim]="hover() !== null && hover() !== bar.index"
                      />
                    }
                    @if (hover() !== null && lines().length) {
                      <line
                        data-star-part="crosshairItem"
                        class="star-chart__crosshair"
                        [attr.x1]="x(hover()!)"
                        [attr.x2]="x(hover()!)"
                        [attr.y1]="pad().top"
                        [attr.y2]="H - pad().bottom"
                      />
                    }
                    @for (line of lines(); track line.slot) {
                      @if (type() === 'area') {
                        <path
                          data-star-part="areaItem"
                          class="star-chart__area"
                          [attr.d]="line.area"
                          [style.fill]="line.color"
                        />
                      }
                      <path
                        data-star-part="lineItem"
                        class="star-chart__line"
                        [attr.d]="line.path"
                        [style.stroke]="line.color"
                        [style.stroke-width]="lineWidth()"
                        [style.stroke-dasharray]="lineDash()"
                      />
                      @if (hover() !== null) {
                        <circle
                          data-star-part="indicatorButton"
                          class="star-chart__dot"
                          r="4.5"
                          [attr.cx]="x(hover()!)"
                          [attr.cy]="y(line.data[hover()!] ?? 0, line.secondary)"
                          [style.fill]="line.color"
                        />
                      }
                    }
                  }
                  @for (mark of annotationMarks(); track mark.key) {
                    @if (mark.kind === 'line') {
                      <line
                        data-star-part="annotationLineItem"
                        class="star-chart__annotation-line"
                        [attr.x1]="mark.x1"
                        [attr.x2]="mark.x2"
                        [attr.y1]="mark.y1"
                        [attr.y2]="mark.y2"
                        [style.stroke]="mark.color"
                        [style.stroke-dasharray]="mark.dash"
                      />
                    } @else if (mark.kind === 'point') {
                      <circle
                        data-star-part="annotationPointItem"
                        class="star-chart__annotation-point"
                        r="5"
                        [attr.cx]="mark.x1"
                        [attr.cy]="mark.y1"
                        [style.stroke]="mark.color"
                      />
                    }
                    @if (mark.label) {
                      <text
                        data-star-part="annotationLabel"
                        class="star-chart__annotation-label"
                        [attr.x]="mark.lx"
                        [attr.y]="mark.ly"
                        [attr.text-anchor]="mark.anchor"
                        [style.fill]="mark.color"
                      >
                        {{ mark.label }}
                      </text>
                    }
                  }
                  @for (label of dataLabelItems(); track label.key) {
                    <text
                      data-star-part="dataLabel"
                      class="star-chart__data-label"
                      [attr.x]="label.x"
                      [attr.y]="label.y"
                      [attr.text-anchor]="label.anchor"
                      [class.star-chart__mark--dim]="hover() !== null && hover() !== label.index"
                    >
                      {{ label.text }}
                    </text>
                  }
                  <!-- Hit targets: one full band per category, wider than the marks. -->
                  @for (hit of hits(); track hit.index) {
                    <rect
                      class="star-chart__hit"
                      [attr.x]="hit.x"
                      [attr.y]="hit.y"
                      [attr.width]="hit.width"
                      [attr.height]="hit.height"
                      (mouseenter)="hover.set(hit.index)"
                    />
                  }
                </svg>
                @if (hover() !== null) {
                  <div
                    data-star-part="tipPanel"
                    class="star-chart__tip"
                    [style.left.%]="tipAt().left"
                    [style.top.%]="tipAt().top"
                  >
                    @if (tooltipTemplate(); as custom) {
                      <ng-container
                        *ngTemplateOutlet="custom.template; context: tooltipContext()"
                      />
                    } @else {
                      <span data-star-part="tipHeader" class="star-chart__tip-title">{{
                        categoryNames()[hover()!]
                      }}</span>
                      @for (s of drawn(); track s.slot; let si = $index) {
                        <span data-star-part="tipRow" class="star-chart__tip-row">
                          <span
                            data-star-part="swatchText"
                            class="star-chart__swatch"
                            [style.background]="color(s.slot)"
                          ></span>
                          {{ s.label }}:
                          <strong data-star-part="valueText">{{ cell(s, hover()!) }}</strong>
                          @if (type() === 'stacked-bar' && percent()) {
                            ({{ pct(share(stack()[hover()!]?.segments?.[si])) }})
                          }
                        </span>
                      }
                      @if (type() === 'stacked-bar') {
                        <span
                          data-star-part="tipRow"
                          class="star-chart__tip-row star-chart__tip-total"
                        >
                          {{ text.chartTotal }}:
                          <strong data-star-part="valueText">{{
                            formatValue(stack()[hover()!]?.total ?? 0, TOTAL)
                          }}</strong>
                        </span>
                      }
                    }
                  </div>
                }
              }
            }
          </div>
          <!--
            Keyboard and screen reader access to the data points: one focus target per point.
            The pointer goes through to the marks; (click) serves assistive technology that
            activates a target.
          -->
          <div
            data-star-part="pointsPanel"
            class="star-chart__points"
            role="group"
            [attr.aria-label]="text.chartPoints(title())"
            [attr.aria-describedby]="pointsHintId"
          >
            @for (row of pointRows(); track $index; let r = $index) {
              @for (point of row; track point.index; let c = $index) {
                <span
                  data-star-part="targetText"
                  class="star-chart__target"
                  role="img"
                  [attr.data-point]="r + '-' + c"
                  [attr.tabindex]="r === cursor().row && c === cursor().col ? 0 : -1"
                  [attr.aria-label]="
                    isSelected(point.seriesIndex, point.index)
                      ? text.chartPointSelected(point.name)
                      : point.name
                  "
                  [class.star-chart__target--selected]="isSelected(point.seriesIndex, point.index)"
                  [style.left.%]="point.left"
                  [style.top.%]="point.top"
                  (focus)="onPointFocus(r, c, point)"
                  (blur)="hover.set(null)"
                  (click)="selectPoint(point)"
                  (keydown)="onPointKeydown($event)"
                ></span>
              }
            }
            <span class="star-sr-only" [id]="pointsHintId">{{ text.chartPointsHint }}</span>
          </div>
        </div>
      </div>

      <table
        data-star-part="tablePanel"
        class="star-chart__table"
        [class.star-sr-only]="!showTable()"
      >
        <caption class="star-sr-only">
          {{
            title()
          }}
        </caption>
        <thead>
          <tr>
            <th scope="col">
              {{ firstHeader() }}
            </th>
            @if (round()) {
              <th scope="col">
                {{ series()[0]?.label ?? text.chartValue }}
              </th>
              <th scope="col">{{ text.chartShare }}</th>
            } @else if (kind() === 'polar') {
              <th scope="col">
                {{ valueName() }}
              </th>
            } @else if (kind() === 'scatter') {
              <th scope="col">
                {{ xName() }}
              </th>
              <th scope="col">
                {{ yName() }}
              </th>
            } @else {
              @for (s of series(); track s.label) {
                <th scope="col">
                  {{ s.label }}
                </th>
              }
              @if (type() === 'stacked-bar') {
                <th scope="col">{{ text.chartTotal }}</th>
              }
            }
          </tr>
        </thead>
        <tbody>
          @if (round()) {
            @for (slice of slices(); track slice.label) {
              <tr>
                <th scope="row">{{ slice.label }}</th>
                <td>
                  {{ formatValue(slice.value) }}
                </td>
                <td>{{ pct(slice.percent) }}</td>
              </tr>
            }
          } @else if (kind() === 'polar') {
            @for (label of categoryNames(); track $index; let i = $index) {
              <tr>
                <th scope="row">{{ label }}</th>
                <td>{{ cell(numeric()[0], i) }}</td>
              </tr>
            }
          } @else if (kind() === 'scatter') {
            @for (row of scatterRows(); track $index) {
              <tr>
                <th scope="row">{{ row.series }}</th>
                <td>
                  {{ precise(row.x) }}
                </td>
                <td>
                  {{ precise(row.y) }}
                </td>
              </tr>
            }
          } @else {
            @for (label of categoryNames(); track $index; let i = $index) {
              <tr>
                <th scope="row">{{ label }}</th>
                @for (s of numeric(); track s.label) {
                  <td>
                    {{ cell(s, i) }}
                  </td>
                }
                @if (type() === 'stacked-bar') {
                  <td>
                    {{ formatValue(tableStack()[i]?.total ?? 0, TOTAL) }}
                  </td>
                }
              </tr>
            }
          }
        </tbody>
      </table>
    </figure>
  `,
})
export class StarChart {
  protected readonly text = inject(STAR_UI_TEXT);
  private readonly defaults = injectStarControlDefaults([]);
  protected readonly W = W;
  protected readonly H = H;
  protected readonly RW = RADIAL_W;
  protected readonly RH = RADIAL_H;
  protected readonly PAD = PAD;
  protected readonly SP = SCATTER_PAD;
  private readonly ids = inject(_IdGenerator);
  protected readonly titleId = this.ids.getId('star-chart-');
  protected readonly descriptionId = this.ids.getId('star-chart-description-');

  /**
   * `'area'` is a line chart with a soft fill under each line. `'pie'` is a doughnut without
   * the hole and the total; like the doughnut it shows the top 3 categories and "Other".
   * `'stacked-bar'` stacks the series of a category in one column. `'radar'` draws one polygon per
   * series over one axis per category. `'polar-area'` draws one sector per category of the first
   * series, with the area of the sector in proportion to the value. `'scatter'` plots points from
   * `{ x, y }` data on two numeric axes.
   */
  readonly type = input<StarChartType>('bar');
  /**
   * Stacked bar only: scale every column to 100 percent, to compare the shares of the series
   * instead of the totals. The tooltip still shows the real values.
   */
  readonly percent = input(false, { transform: booleanAttribute });
  /** Doughnut or pie: one series as parts of a whole. */
  protected readonly round = computed(() => this.type() === 'doughnut' || this.type() === 'pie');
  protected readonly kind = computed<'round' | 'radar' | 'polar' | 'scatter' | 'axis'>(() => {
    switch (this.type()) {
      case 'doughnut':
      case 'pie':
        return 'round';
      case 'radar':
        return 'radar';
      case 'polar-area':
        return 'polar';
      case 'scatter':
        return 'scatter';
      default:
        return 'axis';
    }
  });
  readonly title = input.required<string>();
  /** Category labels (x axis, or doughnut slices). */
  readonly labels = input<readonly string[]>([]);
  /**
   * One or more series. Doughnut, pie and polar area use the first series only. More than 8
   * series are cut. Scatter takes `{ x, y }` points in `data`: plain numbers there are y values
   * with the position in the series as x.
   */
  readonly series = input<readonly (StarChartSeries | StarChartPointSeries)[]>([]);
  /** Name of the category column of the table. Scatter: name of the x axis and column. */
  readonly categoryLabel = input<string | null>(null);
  /** Scatter and polar area: name of the y axis and column, or of the value column. */
  readonly valueLabel = input<string | null>(null);
  /** BCP 47 locale of the number format. Default: `locale` of `provideStarNg`, else the browser locale. */
  readonly locale = input<string | undefined>(this.defaults.locale ?? undefined);
  /**
   * How values show in the tooltip, the table and the value axis: `Intl.NumberFormat` options,
   * for example `{ style: 'currency', currency: 'EUR' }` (Chart.js tick `callback`).
   */
  readonly valueFormat = input<Intl.NumberFormatOptions | null>(null);
  /** Lowest value of the value axis (bar, stacked bar, line, area). Default: from the data. */
  readonly min = input<number | null>(null);
  /** Highest value of the value axis. Values beyond the ends stop at the end. */
  readonly max = input<number | null>(null);
  /** Distance between the ticks of the value axis. Default: a round step. */
  readonly stepSize = input<number | null>(null);
  /**
   * Bar and stacked bar: the bars run along the line and the categories go down the side
   * (Chart.js `indexAxis: 'y'`). Series `type` and `axis` do not apply.
   */
  readonly horizontal = input(false, { transform: booleanAttribute });
  /** Start the table view open. */
  readonly table = input(false, { transform: booleanAttribute });
  /**
   * Positions in `series` of the series that are hidden. A click on a legend item adds or
   * removes its series (Chart.js legend `onClick`, PrimeNG through the Chart.js options). The
   * table keeps every series.
   */
  readonly hiddenSeries = model<readonly number[]>([]);
  /**
   * Where the legend is: above, below, or at the start or the end of the plot. Short for
   * `[legend]="{ position }"`. Default `'top'` (doughnut and pie: `'end'`).
   */
  readonly legendPosition = input<'top' | 'bottom' | 'start' | 'end' | undefined>(undefined);

  /**
   * All the options in one object (`StarChartOptions`). It merges over `provideStarCharts` and the
   * `theme`; the single inputs below (`arc`, `bar`, `line`, `legend`, `palette`, `colorMap`,
   * `maxSlices`) merge over it.
   */
  readonly options = input<StarChartOptions | null>(null);
  /**
   * Name of a theme of `provideStarCharts({ themes })`: a set of options. The host also gets the
   * class `star-chart-theme-<name>`, for CSS tokens.
   */
  readonly theme = input<string | null>(null);
  /** Colors: `'categorical'`, `'status'`, a palette name of `provideStarCharts`, or CSS colors. */
  readonly palette = input<StarChartPalette | undefined>(undefined);
  /** A color per category label (doughnut, pie, polar area) or per series id or label. */
  readonly colorMap = input<Readonly<Record<string, string>> | undefined>(undefined);
  /** Doughnut and pie slices: hole, rounded corners, gaps, angles, hover offset. */
  readonly arc = input<StarChartArcOptions | undefined>(undefined);
  /** Bars: rounded end, widest bar, share of the band, gap. */
  readonly bar = input<StarChartBarOptions | undefined>(undefined);
  /** Lines: width, curve, dash. */
  readonly line = input<StarChartLineOptions | undefined>(undefined);
  /**
   * The legend: `false` hides it, `true` shows it, a display mode (`'label'`, `'value'`,
   * `'percent'`, `'detail'`) or `StarChartLegendOptions`.
   */
  readonly legend = input<boolean | StarChartLegendDisplay | StarChartLegendOptions | undefined>(
    undefined,
  );
  /**
   * Doughnut and pie: the most slices drawn; the smallest categories join into "Other". `null`
   * draws every category. Default 4.
   */
  readonly maxSlices = input<number | null | undefined>(undefined);
  /**
   * Formatter functions of values, ticks, category names and shares (`StarChartFormatOptions`):
   * `{ value: (v) => …, tick: (v) => …, category: (label) => …, percent: (p) => … }`.
   */
  readonly format = input<StarChartFormatOptions | undefined>(undefined);
  /**
   * Bar, stacked bar, line and area: the value axes and the category axis
   * (`StarChartAxesOptions`): scale (`'log'`), ends, step, reverse, grid, title, time labels.
   */
  readonly axes = input<StarChartAxesOptions | undefined>(undefined);
  /** Values written on the marks: `true`, or `StarChartDataLabelOptions`. Default off. */
  readonly dataLabels = input<boolean | StarChartDataLabelOptions | undefined>(undefined);
  /** Bar, stacked bar, line and area: reference lines, bands and marked points. */
  readonly annotations = input<readonly StarChartAnnotation[] | undefined>(undefined);
  /**
   * Index of the highlighted category, slice or point: the one under the pointer or the focus.
   * The marks, the legend and the tooltip follow it; set it to highlight one from outside, `null`
   * clears it.
   */
  readonly highlighted = model<number | null>(null);
  /**
   * The entry animation of the marks: `false` turns it off, an object sets its `duration`,
   * `easing` and `stagger`. Reduced motion turns it off. Chart.js `animation`.
   */
  readonly animation = input<boolean | StarChartAnimationOptions | undefined>(undefined);
  /** Which data points a click, Enter or Space selects (`selection.mode`). Default `'none'`. */
  readonly selectionMode = input<'none' | 'single' | 'multiple' | undefined>(undefined);
  /**
   * The selected data points, with `selectionMode` `'single'` or `'multiple'`. Their marks are
   * outlined and their names say "selected". Set it to select points from outside.
   */
  readonly selected = model<readonly StarChartPointRef[]>([]);
  /**
   * Fewer points for long line and area charts (`decimation`): `false` turns it off, an object
   * sets the `algorithm` and the `threshold`. Chart.js `decimation`.
   */
  readonly decimation = input<boolean | StarChartDecimationOptions | undefined>(undefined);
  /** Options by chart width (`responsive`), over all the other options. */
  readonly responsive = input<readonly StarChartResponsiveRule[] | undefined>(undefined);
  /**
   * Width of the chart element, in pixels (browser only, from a ResizeObserver); the
   * `responsive` rules hold for it. 0 until it is measured: then no rule holds.
   */
  protected readonly hostWidth = signal(0);

  private readonly config = inject(STAR_CHART_CONFIG);
  /** The options of every layer, merged, then the `responsive` rules that hold for the width. */
  protected readonly resolved = computed(() => {
    const base = this.layered();
    const width = this.hostWidth();
    const rules = base.responsive ?? [];
    if (!width || !rules.length) return base;
    const holds = (rule: StarChartResponsiveRule) =>
      (rule.maxWidth === undefined || width <= rule.maxWidth) &&
      (rule.minWidth === undefined || width >= rule.minWidth);
    return starMergeChartOptions(base, ...rules.filter(holds).map((rule) => rule.options));
  });
  /** The options of every layer, merged. */
  private readonly layered = computed(() => {
    const type = this.type();
    const legend = this.legend();
    const legendLayer: StarChartLegendOptions = {
      ...(typeof legend === 'boolean'
        ? { show: legend }
        : typeof legend === 'string'
          ? { display: legend }
          : legend),
      ...(this.legendPosition() ? { position: this.legendPosition() } : {}),
    };
    const theme = this.theme();
    const dataLabels = this.dataLabels();
    const animation = this.animation();
    const decimation = this.decimation();
    return starMergeChartOptions(
      starChartLibraryDefaults(type),
      this.config.defaults,
      this.config.types?.[type],
      theme ? this.config.themes?.[theme] : undefined,
      this.options(),
      {
        palette: this.palette(),
        colorMap: this.colorMap(),
        arc: this.arc(),
        bar: this.bar(),
        line: this.line(),
        legend: legendLayer,
        maxSlices: this.maxSlices(),
        format: this.format(),
        axes: starMergeChartOptions(
          {
            axes: {
              value: {
                min: this.min() ?? undefined,
                max: this.max() ?? undefined,
                stepSize: this.stepSize() ?? undefined,
              },
            },
          },
          { axes: this.axes() },
        ).axes,
        dataLabels: typeof dataLabels === 'boolean' ? { show: dataLabels } : dataLabels,
        annotations: this.annotations(),
        animation: typeof animation === 'boolean' ? { enabled: animation } : animation,
        selection: this.selectionMode() ? { mode: this.selectionMode() } : undefined,
        responsive: this.responsive(),
        decimation: typeof decimation === 'boolean' ? { enabled: decimation } : decimation,
      },
    );
  });
  /** The value axis, the second value axis and the category axis, merged. */
  protected readonly axisOptions = computed(() => this.resolved().axes ?? {});
  /** The value axis is a log axis (not stacked bars: a stack starts at 0). */
  protected readonly logAxis = computed(
    () => this.axisOptions().value?.scale === 'log' && this.type() !== 'stacked-bar',
  );
  protected readonly secondaryLog = computed(() => this.axisOptions().secondary?.scale === 'log');
  /** Context of the totals, for the formatter. */
  protected readonly TOTAL: StarChartFormatContext = { target: 'total' };
  protected readonly legendAt = computed(() => this.resolved().legend?.position ?? 'top');
  /** The entry animation is on. */
  protected readonly animated = computed(() => this.resolved().animation?.enabled !== false);
  /** The animation settings as CSS values. */
  protected readonly motion = computed(() => {
    const a = this.resolved().animation ?? {};
    const ms = (value: number | undefined, fallback: number) =>
      `${Math.max(0, toFinite(value, fallback))}ms`;
    return {
      duration: ms(a.duration, 400),
      easing: a.easing || 'cubic-bezier(0.2, 0, 0, 1)',
      stagger: ms(a.stagger, 30),
    };
  });
  protected readonly selectionKind = computed(() => this.resolved().selection?.mode ?? 'none');
  private readonly selectedKeys = computed(
    () => new Set(this.selected().map((ref) => `${ref.seriesIndex}:${ref.index}`)),
  );
  protected isSelected(seriesIndex: number, index: number): boolean {
    return this.selectedKeys().has(`${seriesIndex}:${index}`);
  }
  protected readonly themeClass = computed(() => {
    const theme = this.theme();
    return theme ? `star-chart-theme-${theme.replace(/[^\w-]/g, '-')}` : '';
  });

  /**
   * A data point was clicked, or Enter or Space was pressed on a focused one. PrimeNG
   * `onDataSelect`.
   */
  readonly pointSelect = output<StarChartPointSelectEvent>();
  /**
   * A legend item was clicked, or Enter or Space was pressed on it. Doughnut and pie: the slice
   * (`seriesIndex` 0, `index` the slice, `value` its value), as `pointSelect` gives it. A chart
   * with series: `seriesIndex` is the series, `index` is -1 and `value` is 0 (the item stands
   * for the whole series); the item still hides or shows its series first.
   */
  readonly legendSelect = output<StarChartPointSelectEvent>();
  /**
   * Doughnut and pie: a legend row also selects its slice, as a click on the slice does (it
   * emits `pointSelect` and updates `selected`). `false`: the row emits only `legendSelect`.
   * Default `true`. A series legend item is not a point, so it never emits `pointSelect`.
   */
  readonly legendSelectsPoint = input(true, { transform: booleanAttribute });
  /** Plugins that draw under or over the plot (`StarChartPlugin`). PrimeNG `plugins`. */
  readonly plugins = input<readonly StarChartPlugin[]>([]);
  /** Bumped by `refresh()`: the plugins draw again. */
  private readonly revision = signal(0);
  /** Ids of the plugins whose error was logged. */
  private readonly failedPlugins = new Set<string>();

  /**
   * Draws the chart again: measures the plot width and runs the plugins. The chart follows its
   * inputs by itself; call it after a change that the chart cannot see (for example a plugin
   * setting). PrimeNG `refresh()`.
   */
  refresh(): void {
    const width = this.host.nativeElement.querySelector('.star-chart__plot')?.clientWidth ?? 0;
    if (width && width !== this.plotWidth()) this.plotWidth.set(width);
    this.revision.update((value) => value + 1);
  }

  protected readonly showTable = linkedSignal(() => this.table());
  /** The highlighted index (`highlighted`): set by hover and focus, read by marks and legend. */
  protected readonly hover = this.highlighted;
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly direction = inject(StarDirectionService);
  /** Direction measured at the host after a render; `null` before the first render. */
  private readonly hostRtl = signal<boolean | null>(null);
  /** The chart is in a right-to-left context (for `axes.category.reverse: 'rtl'`). */
  protected readonly rtl = computed(() => this.hostRtl() ?? this.direction.value() === 'rtl');
  protected readonly pointsHintId = this.ids.getId('star-chart-points-hint-');
  /** Custom tooltip content (`ng-template starChartTooltip`). */
  protected readonly tooltipTemplate = contentChild(StarChartTooltip);
  /** The focus target in the tab order (roving tabindex). */
  private readonly cursorState = signal<StarChartPointCursor>({ row: 0, col: 0 });
  protected readonly cursor = computed(() =>
    starChartClampCursor(this.pointRows(), this.cursorState()),
  );

  private readonly numberFormat = computed(
    () => new Intl.NumberFormat(this.locale(), this.valueFormat() ?? { maximumFractionDigits: 1 }),
  );
  private readonly preciseFormat = computed(
    () => new Intl.NumberFormat(this.locale(), { maximumFractionDigits: 3 }),
  );
  /** A value as text: the `format.value` function, else `valueFormat` and `locale`. */
  protected formatValue(
    value: number,
    context: StarChartFormatContext = { target: 'value' },
  ): string {
    const own = this.resolved().format?.value;
    return own ? String(own(value, context)) : this.numberFormat().format(value);
  }
  /** Up to 3 decimals: scatter values are measurements, not counts. */
  protected precise(value: number): string {
    const own = this.resolved().format?.value;
    return own ? String(own(value, { target: 'value' })) : this.preciseFormat().format(value);
  }
  /** A share in percent (0 to 100) as text: the `format.percent` function, else `12.5%`. */
  protected pct(value: number | null): string {
    const v = value ?? 0;
    const own = this.resolved().format?.percent;
    return own ? String(own(v)) : `${v}%`;
  }

  /** Date format of a time axis. */
  private readonly dateFormat = computed(() => {
    const own = this.axisOptions().category?.dateFormat;
    // Plain dates are UTC midnight: show them in UTC, so no time zone moves them a day.
    const plain = this.labels().every((label) => /^\d{4}-\d{2}(-\d{2})?$/.test(label));
    return new Intl.DateTimeFormat(
      this.locale(),
      own ?? { day: 'numeric', month: 'short', ...(plain ? { timeZone: 'UTC' } : {}) },
    );
  });
  /** Times of the labels on a time axis; `null` on a category axis or when a label is not a date. */
  protected readonly times = computed(() =>
    this.axisOptions().category?.type === 'time' ? labelTimes(this.labels()) : null,
  );
  /**
   * Category names as shown: the category axis `format`, else `format.category`, else the date
   * of a time axis, else the label.
   */
  protected readonly categoryNames = computed(() => {
    const own = this.axisOptions().category?.format ?? this.resolved().format?.category;
    const times = this.times();
    const dates = times ? this.dateFormat() : null;
    return this.labels().map((label, i) =>
      own ? String(own(label, i)) : dates && times ? dates.format(times[i]) : label,
    );
  });

  /** Axis tick text: just enough decimals to show every tick exactly. */
  private tickFormatter(ticks: readonly number[], suffix = ''): (value: number) => string {
    const digits = tickDecimals(ticks);
    const options: Intl.NumberFormatOptions = { ...this.valueFormat() };
    // Ticks show just enough decimals, unless `valueFormat` fixes them.
    if (options.maximumFractionDigits === undefined) {
      options.maximumFractionDigits = Math.max(digits, options.minimumFractionDigits ?? 0);
      options.minimumFractionDigits = Math.min(
        options.minimumFractionDigits ?? 0,
        options.maximumFractionDigits,
      );
    }
    const formatter = new Intl.NumberFormat(this.locale(), options);
    return (value) => formatter.format(value) + suffix;
  }

  /** Palette color at a position (series slot, or slice). */
  protected color(index: number): string {
    return starPaletteColor(this.resolved().palette, index, this.config.palettes);
  }

  /** Color from `colorMap` for a key (category label, series id or label), if any. */
  private mapped(...keys: readonly (string | undefined)[]): string | null {
    const map = this.resolved().colorMap;
    if (!map) return null;
    for (const key of keys) {
      if (key !== undefined && Object.prototype.hasOwnProperty.call(map, key)) {
        const value = map[key];
        if (typeof value === 'string' && value) return starChartColor(value);
      }
    }
    return null;
  }

  /** Color of a series (legend swatch, line, area, radar polygon, scatter points). */
  protected seriesColor(slot: number): string {
    const s = this.series()[slot] as (StarChartSeries | StarChartPointSeries) | undefined;
    if (s && typeof s.color === 'string' && s.color) return starChartColor(s.color);
    return this.mapped(s?.id, s?.label) ?? this.color(slot);
  }

  /**
   * Color of one point of a series (bar, stacked segment): `colors[index]`, then the color
   * function of the series, then the series color.
   */
  protected pointColor(slot: number, index: number, value: number): string {
    const s = this.series()[slot] as StarChartSeries | undefined;
    const own = s?.colors?.[index];
    if (typeof own === 'string' && own) return starChartColor(own);
    if (s && typeof s.color === 'function') {
      const picked = s.color({
        index,
        label: this.labels()[index] ?? '',
        value,
        seriesIndex: slot,
        seriesLabel: s.label,
      });
      if (typeof picked === 'string' && picked) return starChartColor(picked);
      return this.mapped(s.id, s.label) ?? this.color(slot);
    }
    return this.seriesColor(slot);
  }

  /**
   * Color of a category of the first series (slice, polar sector): `colorMap[label]`, then the
   * point color of the first series, then the palette at `fallback`.
   */
  protected categoryColor(index: number, label: string, value: number, fallback: number): string {
    const fromMap = this.mapped(label);
    if (fromMap) return fromMap;
    const s = this.series()[0] as StarChartSeries | undefined;
    const own = s?.colors?.[index];
    if (typeof own === 'string' && own) return starChartColor(own);
    if (s && typeof s.color === 'function') {
      const picked = s.color({ index, label, value, seriesIndex: 0, seriesLabel: s.label });
      if (typeof picked === 'string' && picked) return starChartColor(picked);
    }
    return this.color(fallback);
  }

  /** The series as numbers: a point of a scatter series counts as its y value. */
  protected readonly numeric = computed<readonly StarChartSeries[]>(() =>
    this.series().map((s) => ({
      label: s.label,
      data: (s.data as readonly (number | StarChartPoint)[]).map(valueOf),
      type: (s as StarChartSeries).type,
      axis: (s as StarChartSeries).axis,
    })),
  );
  /**
   * The series that are drawn: the first 8 that are not hidden. `slot` is the position in
   * `series`, which keeps the color, the marker and the legend place of a series.
   */
  protected readonly drawn = computed(() => {
    const hidden = new Set(this.hiddenSeries());
    return this.numeric()
      .slice(0, STAR_CHART_SLOTS)
      .map((s, slot) => ({ ...s, slot }))
      .filter((s) => !hidden.has(s.slot));
  });
  /** The legend toggles series: charts with series (not doughnut, pie or polar area). */
  protected readonly toggleLegend = computed(() => !this.round() && this.kind() !== 'polar');

  protected toggleSeries(slot: number): void {
    const hidden = this.hiddenSeries();
    this.hiddenSeries.set(
      hidden.includes(slot)
        ? hidden.filter((s) => s !== slot)
        : [...hidden, slot].sort((a, b) => a - b),
    );
  }

  /** Table cell of a series at a category: a missing value reads as 0. */
  protected cell(series: StarChartSeries | undefined, index: number): string {
    return this.formatValue(toFinite(series?.data[index]));
  }

  protected readonly firstHeader = computed(() =>
    this.round()
      ? this.text.chartCategory
      : this.kind() === 'scatter'
        ? this.text.chartSeries
        : (this.categoryLabel() ?? this.text.chartCategory),
  );
  protected readonly xName = computed(() => this.categoryLabel() ?? this.text.chartX);
  protected readonly yName = computed(() => this.valueLabel() ?? this.text.chartY);
  protected readonly valueName = computed(
    () => this.valueLabel() ?? this.series()[0]?.label ?? this.text.chartValue,
  );

  protected readonly legendItems = computed(() => {
    if (this.round())
      return this.slices().map((s, i) => ({
        label: s.label,
        slot: i,
        hidden: false,
        color: s.color,
        shape: '',
        value: s.value as number | null,
        percent: s.percent as number | null,
      }));
    // Polar area has one color: the categories are named at the axis, not in a legend.
    if (this.kind() === 'polar') return [];
    const marked = this.kind() === 'radar' || this.kind() === 'scatter';
    const hidden = new Set(this.hiddenSeries());
    const series = this.kind() === 'scatter' ? this.series() : this.numeric();
    return series.slice(0, STAR_CHART_SLOTS).map((s, i) => ({
      label: this.onSecondary(s as StarChartSeries)
        ? this.text.chartSecondaryAxis(s.label)
        : s.label,
      slot: i,
      hidden: hidden.has(i),
      color: this.seriesColor(i),
      shape: marked ? markerPath(i, 0, 0, MARKER_RADIUS) : '',
      value: null as number | null,
      percent: null as number | null,
    }));
  });

  /** What a doughnut or pie legend row shows. */
  protected readonly legendDisplay = computed(() => this.resolved().legend?.display ?? 'label');
  /**
   * The legend shows with 2 items or more, unless `show` is `false`; `show: true` also shows a
   * single item. Never in the table view.
   */
  protected readonly legendShown = computed(() => {
    const show = this.resolved().legend?.show;
    const count = this.legendItems().length;
    return !this.showTable() && show !== false && (count > 1 || (show === true && count > 0));
  });
  /** Custom legend item content (`ng-template starChartLegendItem`). */
  protected readonly legendTemplate = contentChild(StarChartLegendItem);
  /** Custom doughnut center (`ng-template starChartCenter`). */
  protected readonly centerTemplate = contentChild(StarChartCenter);

  protected legendContext(
    item: {
      label: string;
      slot: number;
      hidden: boolean;
      color: string;
      value: number | null;
      percent: number | null;
    },
    index: number,
  ): StarChartLegendItemContext {
    const info: StarChartLegendItemInfo = {
      index: item.slot,
      label: item.label,
      color: item.color,
      value: item.value,
      percent: item.percent,
      hidden: item.hidden,
      active: this.round() ? this.hover() === index : false,
    };
    return { $implicit: info, item: info };
  }

  protected readonly centerContext = computed<StarChartCenterContext>(() => {
    const total = this.slices().reduce((sum, slice) => sum + slice.value, 0);
    const at = this.hover();
    const slice = at === null ? undefined : this.slices()[at];
    return {
      $implicit: total,
      total,
      highlighted: slice
        ? {
            index: at!,
            label: slice.label,
            value: slice.value,
            percent: slice.percent,
            color: slice.color,
          }
        : null,
    };
  });

  /**
   * A doughnut or pie legend row was pressed: emit `legendSelect` and, with
   * `legendSelectsPoint`, select its slice.
   */
  protected onSliceRow(index: number): void {
    const point = this.pointRows()[0]?.[index];
    if (!point) return;
    this.legendSelect.emit({ seriesIndex: point.seriesIndex, index, value: point.value });
    if (this.legendSelectsPoint()) this.selectPoint(point);
  }

  /** A series legend item was pressed: hide or show the series, then emit `legendSelect`. */
  protected onSeriesItem(slot: number): void {
    this.toggleSeries(slot);
    this.legendSelect.emit({ seriesIndex: slot, index: -1, value: 0 });
  }

  protected readonly lineWidth = computed(() => {
    const width = this.resolved().line?.width;
    return width === undefined || width === 2 ? null : Math.max(0, toFinite(width, 2));
  });
  protected readonly lineDash = computed(() => this.resolved().line?.dash || null);

  /** Text of the accessible description: the kind of chart, its size and the range of values. */
  protected readonly description = computed(() => {
    const kind = this.kind();
    const kinds: Record<StarChartType, string> = {
      bar: this.text.chartTypeBar,
      'stacked-bar': this.text.chartTypeStackedBar,
      line: this.text.chartTypeLine,
      area: this.text.chartTypeArea,
      doughnut: this.text.chartTypeDoughnut,
      pie: this.text.chartTypePie,
      radar: this.text.chartTypeRadar,
      'polar-area': this.text.chartTypePolarArea,
      scatter: this.text.chartTypeScatter,
    };
    let seriesCount = this.drawn().length;
    let items = this.labels().length;
    let values: readonly number[];
    if (kind === 'scatter') {
      const points = this.scatterRows();
      items = points.length;
      values = points.map((p) => p.y);
    } else if (kind === 'round' || kind === 'polar') {
      seriesCount = Math.min(1, seriesCount);
      values = this.numeric()[0]?.data ?? [];
    } else {
      values = this.drawn().flatMap((s) => s.data);
    }
    const { min, max } = extentOf(values);
    const text = this.text.chartDescription(
      kinds[this.type()],
      seriesCount,
      items,
      this.formatValue(min),
      this.formatValue(max),
    );
    const annotations = this.annotationSummary();
    return annotations ? `${text} ${annotations}` : text;
  });

  // ---------- Axis charts: bar, stacked bar, line, area ----------

  /** Bars along the line, categories down the side: bar and stacked bar with `horizontal`. */
  protected readonly isHorizontal = computed(
    () => this.horizontal() && (this.type() === 'bar' || this.type() === 'stacked-bar'),
  );
  /** How a drawn series looks: its own `type`, else the chart type. Stacked bars ignore it. */
  private seriesKind(series: StarChartSeries): 'bar' | 'line' {
    if (this.type() === 'stacked-bar' || this.isHorizontal()) return 'bar';
    return series.type ?? (this.type() === 'bar' ? 'bar' : 'line');
  }
  /** The series uses the second value axis (vertical bar, line and area charts only). */
  private onSecondary(series: StarChartSeries): boolean {
    return !this.isHorizontal() && this.type() !== 'stacked-bar' && series.axis === 'secondary';
  }
  protected readonly hasSecondary = computed(() => this.drawn().some((s) => this.onSecondary(s)));
  /** Room around the plot: category names, tick text and axis titles, a 2nd axis at the end. */
  protected readonly pad = computed(() => {
    const axes = this.axisOptions();
    const valueShown = axes.value?.show !== false;
    const categoryShown = axes.category?.show !== false;
    const valueTitle = axes.value?.title ? 18 : 0;
    const categoryTitle = axes.category?.title ? 18 : 0;
    if (this.isHorizontal()) {
      return {
        top: PAD.top,
        right: PAD.right,
        bottom: (valueShown ? 28 : 12) + valueTitle,
        left: (categoryShown ? 104 : 16) + categoryTitle,
      };
    }
    return {
      top: PAD.top,
      right: this.hasSecondary() && axes.secondary?.show !== false ? 56 : PAD.right,
      bottom: (categoryShown ? PAD.bottom : 16) + categoryTitle,
      left: (valueShown ? PAD.left : 16) + valueTitle,
    };
  });

  protected readonly stack = computed(() =>
    stackColumns(
      this.drawn().map((s) => s.data),
      this.labels().length,
      this.percent(),
    ),
  );
  /** Values of the annotations on a value axis: the axis reaches them. */
  private annotationValues(axis: 'value' | 'secondary'): number[] {
    return (this.resolved().annotations ?? []).flatMap((a) => {
      if (!a || (a.axis ?? 'value') !== axis) return [];
      const values = a.type === 'band' ? [a.from, a.to] : [a.value];
      return values.filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
    });
  }
  /** A value axis for values (log: the positive ones), with the ends and step of its options. */
  private valueScale(
    values: readonly number[],
    axis: StarChartValueAxisOptions | undefined,
    log: boolean,
  ): StarChartScale {
    const bounds = { min: axis?.min, max: axis?.max, stepSize: axis?.stepSize };
    if (log) {
      const { min, max } = extentOf(values.filter((v) => v > 0));
      return logScale(min, max, bounds);
    }
    const { min, max } = extentOf(values);
    return boundedScale(min, max, { includeZero: true, ...bounds });
  }
  /** The value axis: from the data and the annotations, or from the `axes.value` options. */
  protected readonly yScale = computed<StarChartScale>(() => {
    const extra = this.annotationValues('value');
    if (this.type() === 'stacked-bar') {
      const { min, max } = stackExtent(this.stack());
      return this.valueScale([min, max, ...extra], this.axisOptions().value, false);
    }
    return this.valueScale(
      [
        ...this.drawn()
          .filter((s) => !this.onSecondary(s))
          .flatMap((s) => s.data),
        ...extra,
      ],
      this.axisOptions().value,
      this.logAxis(),
    );
  });
  /** The second value axis, at the end of the plot. */
  protected readonly secondaryScale = computed<StarChartScale>(() =>
    this.valueScale(
      [
        ...this.drawn()
          .filter((s) => this.onSecondary(s))
          .flatMap((s) => s.data),
        ...this.annotationValues('secondary'),
      ],
      this.axisOptions().secondary,
      this.secondaryLog(),
    ),
  );
  protected readonly band = computed(() => {
    const pad = this.pad();
    const length = this.isHorizontal() ? H - pad.top - pad.bottom : W - pad.left - pad.right;
    return length / Math.max(1, this.labels().length);
  });
  /** The chart has bars: categories keep equal room, even on a time axis. */
  private readonly hasBars = computed(
    () => this.type() === 'stacked-bar' || this.drawn().some((s) => this.seriesKind(s) === 'bar'),
  );
  /** Line and area charts on a time axis place the categories by date. */
  protected readonly byDate = computed(
    () => this.labels().length > 1 && !this.hasBars() && this.times() !== null,
  );
  /** The category axis runs from the last category to the first. */
  protected readonly categoryReversed = computed(() => {
    const reverse = this.axisOptions().category?.reverse;
    return reverse === true || (reverse === 'rtl' && this.rtl());
  });
  /**
   * Position of each category along the category axis. A time axis of a chart without bars
   * places them by date; else they are the same distance apart.
   */
  protected readonly positions = computed(() => {
    const pad = this.pad();
    const horizontal = this.isHorizontal();
    const start = horizontal ? pad.top : pad.left;
    const length = horizontal ? H - pad.top - pad.bottom : W - pad.left - pad.right;
    const count = this.labels().length;
    const band = this.band();
    const times = this.byDate() ? this.times() : null;
    const first = times ? Math.min(...times) : 0;
    const span = times ? Math.max(...times) - first : 0;
    const reverse = this.categoryReversed();
    return Array.from({ length: count }, (_, i) => {
      let share = count > 1 ? i / (count - 1) : 0.5;
      if (times && span > 0) share = (times[i] - first) / span;
      if (reverse) share = 1 - share;
      return start + band / 2 + share * (length - band);
    });
  });

  /** Position of a category along the category axis. */
  protected x(index: number): number {
    const at = this.positions()[index];
    if (at !== undefined) return at;
    const pad = this.pad();
    return (this.isHorizontal() ? pad.top : pad.left) + this.band() * (index + 0.5);
  }
  /** Position of a value along a value axis. Values outside the axis stop at its ends. */
  protected y(value: number, secondary = false): number {
    const scale = secondary ? this.secondaryScale() : this.yScale();
    const axis = secondary ? this.axisOptions().secondary : this.axisOptions().value;
    let share = scaleShare(value, scale, secondary ? this.secondaryLog() : this.logAxis());
    if (axis?.reverse) share = 1 - share;
    const pad = this.pad();
    return this.isHorizontal()
      ? pad.left + share * (W - pad.left - pad.right)
      : pad.top + (1 - share) * (H - pad.top - pad.bottom);
  }

  /** Tick text of a value axis: its `format`, `format.tick`, `format.value`, else round decimals. */
  private axisTickText(
    scale: StarChartScale,
    axis: 'value' | 'secondary',
    suffix = '',
  ): (value: number) => string {
    const options = this.resolved().format;
    const own = this.axisOptions()[axis]?.format ?? options?.tick ?? options?.value;
    if (own) return (value) => String(own(value, { target: 'tick', axis }));
    return this.tickFormatter(scale.ticks, suffix);
  }

  /** Grid lines and tick labels of the value axis. */
  protected readonly valueTicks = computed(() => {
    const scale = this.yScale();
    const pad = this.pad();
    const axis = this.axisOptions().value;
    const grid = axis?.grid !== false;
    const show = axis?.show !== false;
    const text = this.axisTickText(
      scale,
      'value',
      this.type() === 'stacked-bar' && this.percent() ? '%' : '',
    );
    return this.inRange(scale).map((value) => {
      const at = this.y(value);
      return this.isHorizontal()
        ? {
            value,
            grid,
            show,
            text: text(value),
            x1: at,
            x2: at,
            y1: pad.top,
            y2: H - pad.bottom,
            tx: at,
            ty: H - pad.bottom + 18,
            anchor: 'middle',
          }
        : {
            value,
            grid,
            show,
            text: text(value),
            x1: pad.left,
            x2: W - pad.right,
            y1: at,
            y2: at,
            tx: pad.left - 8,
            ty: at + 4,
            anchor: 'end',
          };
    });
  });
  /** Tick labels (and grid lines, when asked) of the second value axis, at the end of the plot. */
  protected readonly secondaryTicks = computed(() => {
    if (!this.hasSecondary()) return [];
    const axis = this.axisOptions().secondary;
    const scale = this.secondaryScale();
    const text = this.axisTickText(scale, 'secondary');
    const pad = this.pad();
    const x = W - pad.right + 8;
    return this.inRange(scale).map((value) => {
      const at = this.y(value, true);
      return {
        value,
        grid: axis?.grid === true,
        show: axis?.show !== false,
        text: text(value),
        x1: pad.left,
        x2: W - pad.right,
        y: at,
        tx: x,
        ty: at + 4,
      };
    });
  });
  /** Ticks inside the ends of the scale: a tick outside would draw beyond the plot. */
  private inRange(scale: StarChartScale): number[] {
    const slack = Math.abs(scale.max - scale.min) * 1e-9;
    return scale.ticks.filter((t) => t >= scale.min - slack && t <= scale.max + slack);
  }

  /** Title of the second value axis: its `title`, else the names of its series. */
  protected readonly secondaryTitle = computed(() =>
    this.hasSecondary() && this.axisOptions().secondary?.show !== false
      ? (this.axisOptions().secondary?.title ??
        this.drawn()
          .filter((s) => this.onSecondary(s))
          .map((s) => s.label)
          .join(', '))
      : '',
  );
  /** Titles of the value axis and the category axis (`axes.*.title`), placed along them. */
  protected readonly axisTitles = computed(() => {
    const axes = this.axisOptions();
    const pad = this.pad();
    const horizontal = this.isHorizontal();
    const midX = (pad.left + W - pad.right) / 2;
    const midY = (pad.top + H - pad.bottom) / 2;
    const titles: { key: string; text: string; x: number; y: number; rotate: boolean }[] = [];
    const along = (key: string, text: string | null | undefined, side: 'start' | 'bottom') => {
      if (!text) return;
      titles.push(
        side === 'start'
          ? { key, text, x: 12, y: midY, rotate: true }
          : { key, text, x: midX, y: H - 4, rotate: false },
      );
    };
    along('value', axes.value?.title, horizontal ? 'bottom' : 'start');
    along('category', axes.category?.title, horizontal ? 'start' : 'bottom');
    return titles;
  });

  /** The zero line, when a linear value axis has negative values. */
  protected readonly baseline = computed(() => {
    if (this.logAxis() || !(this.yScale().min < 0)) return null;
    const pad = this.pad();
    const at = this.y(0);
    return this.isHorizontal()
      ? { x1: at, x2: at, y1: pad.top, y2: H - pad.bottom }
      : { x1: pad.left, x2: W - pad.right, y1: at, y2: at };
  });
  /** A grid line at each category (`axes.category.grid`). */
  protected readonly categoryGrid = computed(() => {
    if (this.axisOptions().category?.grid !== true) return [];
    const pad = this.pad();
    return this.labels().map((_, i) => {
      const at = this.x(i);
      return this.isHorizontal()
        ? { x1: pad.left, x2: W - pad.right, y1: at, y2: at }
        : { x1: at, x2: at, y1: pad.top, y2: H - pad.bottom };
    });
  });
  /**
   * Width of the plot on the screen, in pixels (browser only, from a ResizeObserver). 0 until it
   * is measured.
   */
  protected readonly plotWidth = signal(0);
  /**
   * The view box shrinks with a narrow container, and its text with it. Axis text grows back by
   * this factor (at most 2) so it stays readable, and the category labels thin out to make room.
   */
  protected readonly textZoom = computed(() => {
    const width = this.plotWidth();
    return width > 0 ? Math.min(2, Math.max(1, W / width)) : 1;
  });
  /** Show every `step`-th category label: 1, unless the labels need more room than a band. */
  protected readonly labelStep = computed(() => {
    const zoom = this.textZoom();
    const band = this.band();
    if (!(band > 0)) return 1;
    if (this.isHorizontal()) return Math.max(1, Math.ceil((16 * zoom) / band));
    const longest = Math.max(0, ...this.categoryNames().map((label) => label.length));
    const wanted = (Math.min(longest, 6) * 6.5 + 6) * zoom;
    return Math.max(1, Math.ceil(wanted / band));
  });
  /** Category labels cut to their room, with the full text as a title. */
  protected readonly axisLabels = computed(() => {
    if (this.axisOptions().category?.show === false) return [];
    const pad = this.pad();
    const horizontal = this.isHorizontal();
    const step = this.labelStep();
    const zoom = this.textZoom();
    const room = horizontal ? pad.left - 12 : this.band() * step;
    const max = Math.max(3, Math.floor(room / (6.5 * zoom)));
    const names = this.categoryNames();
    // Placed by date, the categories are not evenly apart: a label is shown when it clears the
    // last one shown.
    const shown = new Set<number>();
    if (this.byDate() && !horizontal) {
      const order = names.map((_, i) => i).sort((a, b) => this.x(a) - this.x(b));
      let edge = -Infinity;
      for (const i of order) {
        const half = (names[i].length * 6.5 * zoom) / 2;
        if (this.x(i) - half >= edge + 6) {
          shown.add(i);
          edge = this.x(i) + half;
        }
      }
    }
    return names.map((label, i) => ({
      text: this.byDate() && !horizontal ? label : truncateLabel(label, max),
      full: label,
      show: this.byDate() && !horizontal ? shown.has(i) : i % step === 0,
      x: horizontal ? pad.left - 8 : this.x(i),
      y: horizontal ? this.x(i) + 4 : H - pad.bottom + 24,
      anchor: horizontal ? 'end' : 'middle',
    }));
  });
  /**
   * Hover targets: one per category, from the middle to its neighbours (the plot ends at the
   * first and the last), so they meet with no gap on any axis.
   */
  protected readonly hits = computed(() => {
    const pad = this.pad();
    const horizontal = this.isHorizontal();
    const start = horizontal ? pad.top : pad.left;
    const end = horizontal ? H - pad.bottom : W - pad.right;
    const positions = this.positions();
    // A thinned line: one band per point that is drawn.
    const indices = this.thinnedIndices() ?? positions.map((_, i) => i);
    const order = [...indices].sort((a, b) => positions[a] - positions[b]);
    return order.map((index, k) => {
      const from = k > 0 ? (positions[order[k - 1]] + positions[index]) / 2 : start;
      const to = k < order.length - 1 ? (positions[index] + positions[order[k + 1]]) / 2 : end;
      return horizontal
        ? { index, x: pad.left, y: from, width: W - pad.left - pad.right, height: to - from }
        : { index, x: from, y: pad.top, width: to - from, height: H - pad.top - pad.bottom };
    });
  });
  /** Where the tooltip of the hovered category goes, in percent of the plot. */
  protected readonly tipAt = computed(() => {
    const hover = this.hover() ?? 0;
    return this.isHorizontal()
      ? { left: 50, top: ((this.x(hover) + this.band() / 2) / H) * 100 }
      : { left: (this.x(hover) / W) * 100, top: 6 };
  });

  /** Grouped bars: a gap between neighbours, a rounded end and a square base (`bar` options). */
  protected readonly bars = computed(() => {
    const series = this.drawn().filter((s) => this.seriesKind(s) === 'bar');
    const horizontal = this.isHorizontal();
    const options = this.resolved().bar ?? {};
    const gap = Math.max(0, toFinite(options.gap, 2));
    const widest = Math.max(1, toFinite(options.maxWidth, 28));
    const ratio = Math.min(1, Math.max(0.05, toFinite(options.widthRatio, 0.7)));
    const radius = Math.max(0, toFinite(options.cornerRadius, 4));
    const count = Math.max(1, series.length);
    const group = Math.min(this.band() * ratio, widest * count + gap * (count - 1));
    const thickness = Math.max(0.5, (group - gap * (count - 1)) / count);
    return this.labels().flatMap((_, i) =>
      series.map((s, si) => {
        const secondary = this.onSecondary(s);
        const base = this.y(0, secondary);
        const end = this.y(toFinite(s.data[i]), secondary);
        const value = toFinite(s.data[i]);
        const start = this.x(i) - group / 2 + si * (thickness + gap);
        let path: string;
        if (horizontal) {
          const r = Math.min(radius, thickness / 2, Math.max(0, end - base));
          path =
            r > 0
              ? `M${base},${start}H${end - r}Q${end},${start} ${end},${start + r}` +
                `V${start + thickness - r}Q${end},${start + thickness} ${end - r},${start + thickness}` +
                `H${base}Z`
              : `M${base},${start}H${end}V${start + thickness}H${base}Z`;
        } else {
          const r = Math.min(radius, thickness / 2, Math.max(0, base - end));
          path =
            r > 0
              ? `M${start},${base}V${end + r}Q${start},${end} ${start + r},${end}` +
                `H${start + thickness - r}Q${start + thickness},${end} ${start + thickness},${end + r}V${base}Z`
              : `M${start},${base}V${end}H${start + thickness}V${base}Z`;
        }
        return {
          key: `${i}-${s.slot}`,
          index: i,
          slot: s.slot,
          center: start + thickness / 2,
          base,
          end,
          value,
          path,
          color: this.pointColor(s.slot, i, value),
        };
      }),
    );
  });

  /** Stacked bars: one rectangle per value that is not 0, outlined in a darker tone. */
  protected readonly segments = computed(() => {
    const thickness = Math.min(this.band() * 0.6, 64);
    const horizontal = this.isHorizontal();
    return this.stack().flatMap((column, i) =>
      column.segments
        .filter((segment) => segment.start !== segment.end)
        .map((segment) => {
          const a = this.y(segment.start);
          const b = this.y(segment.end);
          const across = this.x(i) - thickness / 2;
          return {
            key: `${i}-${segment.series}`,
            index: i,
            slot: this.drawn()[segment.series]?.slot ?? segment.series,
            value: toFinite(this.drawn()[segment.series]?.data[i]),
            x: horizontal ? Math.min(a, b) : across,
            y: horizontal ? across : Math.min(a, b),
            width: horizontal ? Math.abs(a - b) : thickness,
            height: horizontal ? thickness : Math.abs(a - b),
            color: this.pointColor(
              this.drawn()[segment.series]?.slot ?? segment.series,
              i,
              toFinite(this.drawn()[segment.series]?.data[i]),
            ),
          };
        }),
    );
  });

  /**
   * The stack of every series (not only the shown ones), for the Total column of the table:
   * the table keeps hidden series, so its total does too.
   */
  protected readonly tableStack = computed(() =>
    stackColumns(
      this.numeric()
        .slice(0, STAR_CHART_SLOTS)
        .map((s) => s.data),
      this.labels().length,
    ),
  );

  /** Share of a stack segment in its column, in percent (percent mode). */
  protected share(segment: StarChartStackSegment | undefined): number {
    return segment ? Math.round(Math.abs(segment.end - segment.start) * 10) / 10 : 0;
  }

  /** Lines (line and area charts, and series with `type: 'line'` in a bar chart). */
  /**
   * Line and area charts with more categories than the threshold (`decimation`): the indices
   * that each line keeps, by series slot. `null` when every point is drawn.
   */
  protected readonly thinned = computed<ReadonlyMap<number, readonly number[]> | null>(() => {
    const options = this.resolved().decimation;
    if (options?.enabled === false || this.kind() !== 'axis' || this.hasBars()) return null;
    const count = this.labels().length;
    const width = this.plotWidth();
    const threshold = Math.max(
      3,
      Math.floor(toFinite(options?.threshold, width ? Math.max(200, width * 2) : 1000)),
    );
    if (count <= threshold) return null;
    const kept = new Map<number, readonly number[]>();
    for (const s of this.drawn()) {
      if (this.seriesKind(s) !== 'line') continue;
      const values = Array.from({ length: count }, (_, i) => {
        const v = s.data[i];
        return typeof v === 'number' && Number.isFinite(v) ? v : NaN;
      });
      if (options?.algorithm === 'min-max') {
        kept.set(s.slot, minMaxIndices(values, threshold));
      } else {
        const secondary = this.onSecondary(s);
        const points = values.map((v, i) => ({
          x: this.x(i),
          y: Number.isNaN(v) ? NaN : this.y(v, secondary),
        }));
        kept.set(s.slot, lttbIndices(points, threshold));
      }
    }
    return kept;
  });
  /** Every index that a thinned line keeps, in order; `null` when every point is drawn. */
  protected readonly thinnedIndices = computed<readonly number[] | null>(() => {
    const kept = this.thinned();
    if (!kept) return null;
    const all = new Set<number>();
    for (const indices of kept.values()) for (const i of indices) all.add(i);
    return [...all].sort((a, b) => a - b);
  });

  protected readonly lines = computed(() =>
    this.drawn()
      .filter((s) => this.seriesKind(s) === 'line')
      .map((s) => {
        const secondary = this.onSecondary(s);
        const kept = this.thinned()?.get(s.slot);
        const path = linePath(
          kept
            ? kept.map((i) => ({ x: this.x(i), y: this.y(s.data[i], secondary) }))
            : s.data.map((v, i) => ({ x: this.x(i), y: this.y(v, secondary) })),
          this.resolved().line?.curve ?? 'linear',
        );
        const first = kept ? (kept[0] ?? 0) : 0;
        const last = kept ? (kept[kept.length - 1] ?? 0) : s.data.length - 1;
        const base = this.y(0, secondary);
        return {
          label: s.label,
          slot: s.slot,
          secondary,
          data: s.data,
          color: this.seriesColor(s.slot),
          path,
          // Area: the line, then down to the baseline and back to the first point.
          area: s.data.length ? `${path}L${this.x(last)},${base}L${this.x(first)},${base}Z` : '',
          kept: kept ?? null,
        };
      }),
  );

  // ---------- Data labels and annotations ----------

  /** Text of a data label: `dataLabels.format`, else the value format. */
  private labelText(value: number, context: StarChartFormatContext): string {
    const own = this.resolved().dataLabels?.format;
    return own ? String(own(value, context)) : this.formatValue(value, context);
  }

  /** Data labels of bars, stacked segments and line points (`dataLabels`). */
  protected readonly dataLabelItems = computed(() => {
    const options = this.resolved().dataLabels;
    if (!options?.show || this.kind() !== 'axis') return [];
    const position = options.position ?? 'auto';
    const minSize = Math.max(0, toFinite(options.minSize, 16));
    const horizontal = this.isHorizontal();
    const pad = this.pad();
    const items: {
      key: string;
      index: number;
      x: number;
      y: number;
      anchor: 'start' | 'middle' | 'end';
      text: string;
    }[] = [];
    const context = (index: number, seriesIndex: number): StarChartFormatContext => ({
      target: 'label',
      index,
      seriesIndex,
    });
    if (this.type() === 'stacked-bar') {
      for (const segment of this.segments()) {
        if ((horizontal ? segment.width : segment.height) < minSize) continue;
        items.push({
          key: segment.key,
          index: segment.index,
          x: segment.x + segment.width / 2,
          y: segment.y + segment.height / 2 + 4,
          anchor: 'middle',
          text: this.labelText(segment.value, context(segment.index, segment.slot)),
        });
      }
      return items;
    }
    for (const bar of this.bars()) {
      const length = Math.abs(bar.end - bar.base);
      // +1: the bar grows toward larger coordinates (right, or down for a vertical bar).
      const grows = bar.end >= bar.base ? 1 : -1;
      let place = position;
      if (place === 'auto' || place === 'outside') {
        const room = horizontal
          ? grows > 0
            ? W - pad.right - bar.end
            : bar.end - pad.left
          : grows < 0
            ? bar.end - pad.top
            : H - pad.bottom - bar.end;
        place = room >= (horizontal ? 28 : 14) || position === 'outside' ? 'outside' : 'inside';
      }
      if (place !== 'outside' && length < minSize) continue;
      const text = this.labelText(bar.value, context(bar.index, bar.slot));
      const middle = (bar.base + bar.end) / 2;
      // Outside: past the end of the bar. Inside: just before it, on the bar.
      const after = place === 'outside' ? 1 : -1;
      if (horizontal) {
        items.push({
          key: bar.key,
          index: bar.index,
          x: place === 'center' ? middle : bar.end + grows * after * 6,
          y: bar.center + 4,
          anchor: place === 'center' ? 'middle' : grows * after > 0 ? 'start' : 'end',
          text,
        });
      } else {
        // Text sits on its baseline: under the end when the label goes down, over it when up.
        items.push({
          key: bar.key,
          index: bar.index,
          x: bar.center,
          y: place === 'center' ? middle + 4 : grows * after > 0 ? bar.end + 14 : bar.end - 6,
          anchor: 'middle',
          text,
        });
      }
    }
    for (const line of this.lines()) {
      const kept = line.kept ? new Set(line.kept) : null;
      line.data.forEach((value, i) => {
        if (!Number.isFinite(value) || (kept && !kept.has(i))) return;
        items.push({
          key: `${i}-${line.slot}`,
          index: i,
          x: this.x(i),
          y: this.y(value, line.secondary) - 9,
          anchor: 'middle',
          text: this.labelText(value, context(i, line.slot)),
        });
      });
    }
    return items;
  });

  /**
   * View box of a doughnut or pie, centered on 0,0: the circle and the room a highlighted slice
   * moves out, and on the sides the room of outside data labels. Square, so the chart fills a
   * narrow container instead of keeping the wide box of the axis charts.
   */
  protected readonly roundBox = computed(() => {
    const options = this.resolved();
    const offset = Math.max(0, Math.min(20, toFinite(options.arc?.hoverOffset, 0)));
    const outside = !!options.dataLabels?.show && options.dataLabels.position === 'outside';
    const r = 110 + Math.max(4, offset + 2) + (outside ? 16 : 0);
    const side = outside ? 56 : 0;
    return { x: -r - side, y: -r, w: 2 * (r + side), h: 2 * r };
  });

  /** Data labels of doughnut and pie slices: in the slice, or outside with `'outside'`. */
  protected readonly sliceLabels = computed(() => {
    const options = this.resolved().dataLabels;
    if (!options?.show || !this.round()) return [];
    const minAngle = (Math.max(0, toFinite(options.minAngle, 14)) * Math.PI) / 180;
    const outside = options.position === 'outside';
    return this.slices().flatMap((slice, i) => {
      if (!slice.path || slice.sweep < minAngle) return [];
      const radius = outside
        ? slice.outer + 14
        : slice.inner > 0
          ? (slice.inner + slice.outer) / 2
          : slice.outer * 0.62;
      return [
        {
          key: `${i}`,
          index: i,
          x: radius * Math.cos(slice.mid),
          y: radius * Math.sin(slice.mid) + 4,
          anchor: outside ? labelAnchor(slice.mid) : ('middle' as const),
          text: this.labelText(slice.value, {
            target: 'label',
            index: slice.index,
            seriesIndex: 0,
            percent: slice.percent,
          }),
        },
      ];
    });
  });

  /** Position along the category axis of a category index; fractions fall between two. */
  private categoryAt(value: number): number {
    const positions = this.positions();
    if (!positions.length) return this.x(0);
    const v = Math.min(Math.max(toFinite(value), 0), positions.length - 1);
    const i = Math.floor(v);
    const next = positions[Math.min(i + 1, positions.length - 1)];
    return positions[i] + (next - positions[i]) * (v - i);
  }

  /** Reference lines, bands and points (`annotations`), in plot units. */
  protected readonly annotationMarks = computed(() => {
    if (this.kind() !== 'axis') return [];
    const pad = this.pad();
    const horizontal = this.isHorizontal();
    const left = pad.left;
    const right = W - pad.right;
    const top = pad.top;
    const bottom = H - pad.bottom;
    const labels = this.labels();
    const along = (value: number, axis: 'value' | 'secondary' | 'category' | undefined) =>
      axis === 'category' ? this.categoryAt(value) : this.y(value, axis === 'secondary');
    // A position on the category axis runs across a horizontal chart, else along it.
    const vertical = (axis: string | undefined) => (axis === 'category') !== horizontal;
    return (this.resolved().annotations ?? []).flatMap((a, i): AnnotationMark[] => {
      if (!a || typeof a !== 'object') return [];
      const color = typeof a.color === 'string' && a.color ? starChartColor(a.color) : null;
      const label = typeof a.label === 'string' ? a.label : '';
      const key = `${i}-${a.type}`;
      if (a.type === 'line') {
        if (!Number.isFinite(a.value)) return [];
        const at = along(a.value, a.axis);
        const upright = vertical(a.axis);
        return [
          {
            key,
            kind: 'line' as const,
            color,
            dash: a.dash === undefined ? '4 4' : a.dash,
            x1: upright ? at : left,
            x2: upright ? at : right,
            y1: upright ? top : at,
            y2: upright ? bottom : at,
            x: 0,
            y: 0,
            width: 0,
            height: 0,
            label,
            lx: upright ? at + 4 : right - 4,
            ly: upright ? top + 10 : at - 5,
            anchor: upright ? ('start' as const) : ('end' as const),
          },
        ];
      }
      if (a.type === 'band') {
        if (!Number.isFinite(a.from) || !Number.isFinite(a.to)) return [];
        const p = along(a.from, a.axis);
        const q = along(a.to, a.axis);
        const upright = vertical(a.axis);
        const lo = Math.min(p, q);
        const size = Math.abs(p - q);
        return [
          {
            key,
            kind: 'band' as const,
            color,
            dash: null,
            x1: 0,
            x2: 0,
            y1: 0,
            y2: 0,
            x: upright ? lo : left,
            y: upright ? top : lo,
            width: upright ? size : right - left,
            height: upright ? bottom - top : size,
            label,
            lx: upright ? lo + 4 : left + 6,
            ly: upright ? top + 10 : lo + 12,
            anchor: 'start' as const,
          },
        ];
      }
      if (a.type === 'point') {
        const index = typeof a.index === 'string' ? labels.indexOf(a.index) : a.index;
        if (!Number.isInteger(index) || index < 0 || index >= labels.length) return [];
        if (!Number.isFinite(a.value)) return [];
        const across = this.x(index);
        const value = this.y(a.value, a.axis === 'secondary');
        const cx = horizontal ? value : across;
        const cy = horizontal ? across : value;
        return [
          {
            key,
            kind: 'point' as const,
            color,
            dash: null,
            x1: cx,
            x2: cx,
            y1: cy,
            y2: cy,
            x: 0,
            y: 0,
            width: 0,
            height: 0,
            label,
            lx: cx,
            ly: cy - 10,
            anchor: 'middle' as const,
          },
        ];
      }
      return [];
    });
  });

  /** The labelled annotations, as text for the accessible description. */
  private readonly annotationSummary = computed(() => {
    if (this.kind() !== 'axis') return '';
    const labels = this.categoryNames();
    const value = (v: number) => this.formatValue(v);
    const where = (v: number, axis: string | undefined) =>
      axis === 'category' ? (labels[Math.round(v)] ?? value(v)) : value(v);
    const parts = (this.resolved().annotations ?? []).flatMap((a) => {
      if (!a || typeof a.label !== 'string' || !a.label) return [];
      if (a.type === 'line') return [`${a.label}: ${where(a.value, a.axis)}`];
      if (a.type === 'band')
        return [`${a.label}: ${where(a.from, a.axis)} – ${where(a.to, a.axis)}`];
      if (a.type === 'point') {
        const index = typeof a.index === 'string' ? this.labels().indexOf(a.index) : a.index;
        const category = labels[index];
        return [`${a.label}: ${category ? `${category}, ` : ''}${value(a.value)}`];
      }
      return [];
    });
    return parts.length ? this.text.chartAnnotations(parts.join('; ')) : '';
  });

  // ---------- Doughnut and pie ----------

  protected readonly total = computed(() =>
    (this.numeric()[0]?.data ?? []).reduce((a, b) => a + b, 0),
  );

  /**
   * Doughnut and pie slices. With more than `maxSlices` categories, the largest `maxSlices - 1`
   * and an "Other" slice. The `arc` options shape them: hole, rounded corners, gaps, angles.
   */
  protected readonly slices = computed(() => {
    const data = this.numeric()[0]?.data ?? [];
    const options = this.resolved();
    const arc = options.arc ?? {};
    const limit = options.maxSlices;
    let items = this.labels().map((label, index) => ({
      label,
      index,
      value: Math.max(0, toFinite(data[index])),
    }));
    if (limit !== null && limit !== undefined && items.length > Math.max(1, Math.floor(limit))) {
      const keep = Math.max(1, Math.floor(limit)) - 1;
      const sorted = [...items].sort((a, b) => b.value - a.value);
      const rest = sorted.slice(keep).reduce((sum, item) => sum + item.value, 0);
      items = [...sorted.slice(0, keep), { label: this.text.chartOther, index: -1, value: rest }];
    }
    const sum = items.reduce((total, item) => total + item.value, 0);
    const total = sum || 1;
    const outer = 110;
    const holeOption = arc.innerRadius ?? '64%';
    const hole =
      typeof holeOption === 'string'
        ? (outer * toFinite(parseFloat(holeOption), 64)) / 100
        : toFinite(holeOption, 70);
    const inner = this.type() === 'pie' ? 0 : Math.max(0, Math.min(outer - 4, hole));
    const rad = (deg: number | undefined, fallback: number) =>
      (toFinite(deg, fallback) * Math.PI) / 180 - Math.PI / 2;
    const from = rad(arc.startAngle, 0);
    const to = rad(arc.endAngle, 360);
    const span = Math.max(0, Math.min(Math.PI * 2, to - from));
    const pad = items.length > 1 ? Math.max(0, (toFinite(arc.padAngle, 1.2) * Math.PI) / 180) : 0;
    const corner = Math.max(0, toFinite(arc.cornerRadius, 0));
    const offset = Math.max(0, Math.min(20, toFinite(arc.hoverOffset, 0)));
    let angle = from;
    return items.map((item, i) => {
      const sweep = (item.value / total) * span;
      // The gap has one width from the center to the rim: `padAngle` measured at the rim.
      const gap = Math.min(pad, sweep * 0.5);
      const a0 = angle;
      const a1 = angle + sweep;
      angle += sweep;
      const mid = a0 + (a1 - a0) / 2;
      const at = (outer + inner) / 2;
      return {
        label: item.label,
        index: item.index,
        value: item.value,
        percent: sum ? Math.round((item.value / sum) * 1000) / 10 : 0,
        color:
          item.index < 0
            ? (this.mapped(item.label) ?? this.color(i))
            : this.categoryColor(item.index, item.label, item.value, i),
        path: sweep > 0 ? roundedSectorPath(inner, outer, a0, a1, corner, gap * outer) : '',
        x: at * Math.cos(mid),
        y: at * Math.sin(mid),
        mid,
        sweep: Math.max(0, a1 - a0 - gap),
        inner,
        outer,
        dx: +(offset * Math.cos(mid)).toFixed(2),
        dy: +(offset * Math.sin(mid)).toFixed(2),
      };
    });
  });

  // ---------- Radar and polar area ----------

  /** Label at the end of an axis, cut to a fixed length with the full text as a title. */
  private axisLabel(label: string, angle: number) {
    const point = polarPoint(RADIAL + RADIAL_LABEL_GAP, angle);
    return {
      x: point.x,
      y: point.y,
      anchor: labelAnchor(angle),
      dy: labelOffset(angle),
      text: truncateLabel(label, RADIAL_LABEL_CHARS),
      full: label,
    };
  }

  /** Radar: one scale for all series, rings and spokes, one polygon and its markers per series. */
  protected readonly radar = computed(() => {
    const count = this.labels().length;
    const angles = axisAngles(count);
    const half = count ? Math.PI / count : 0;
    const values = this.drawn().flatMap((s) => s.data.slice(0, count));
    const { min, max } = extentOf(values);
    const scale = niceScale(min, max, { includeZero: true });
    const tick = this.tickFormatter(scale.ticks);
    return {
      scale,
      rings: scale.ticks
        .filter((t) => t > scale.min)
        .map((t) => {
          const radius = linearRadius(t, scale, RADIAL);
          return { value: t, radius, path: ringPath(angles, radius), text: tick(t) };
        }),
      spokes: angles.map((a) => polarPoint(RADIAL, a)),
      labels: this.labels().map((label, i) => this.axisLabel(label, angles[i])),
      hits: angles.map((a) => sectorPath(0, RADIAL + RADIAL_LABEL_GAP, a - half, a + half)),
      polygons: this.drawn().map((s) => {
        const points = angles.map((a, i) =>
          polarPoint(linearRadius(toFinite(s.data[i]), scale, RADIAL), a),
        );
        return {
          label: s.label,
          slot: s.slot,
          color: this.seriesColor(s.slot),
          path: polygonPath(points),
          vertices: points.map((p, index) => ({
            index,
            x: p.x,
            y: p.y,
            shape: markerPath(s.slot, p.x, p.y, MARKER_RADIUS - 1),
          })),
        };
      }),
    };
  });

  /** Polar area: gap between the sectors (`arc.padAngle`, default 0), in radians at the rim. */
  private readonly polarPad = computed(() =>
    this.labels().length > 1
      ? (Math.max(0, toFinite(this.resolved().arc?.padAngle, 0)) * Math.PI) / 180
      : 0,
  );

  /**
   * Polar area: equal angles, and the area of a sector in proportion to its value, so the radius
   * grows with the square root of the value. The rings are at round values on that scale.
   */
  protected readonly polar = computed(() => {
    const count = this.labels().length;
    const data = this.labels().map((_, i) => Math.max(0, toFinite(this.numeric()[0]?.data[i])));
    const scale = niceScale(0, extentOf(data).max, { includeZero: true });
    const tick = this.tickFormatter(scale.ticks);
    const ringAngle = -Math.PI / 2 + (count ? Math.PI / count : 0);
    return {
      scale,
      rings: scale.ticks
        .filter((t) => t > 0)
        .map((t) => {
          const radius = areaRadius(t, scale.max, RADIAL);
          const at = polarPoint(radius, ringAngle);
          return { value: t, radius, text: tick(t), x: at.x + 3, y: at.y - 2 };
        }),
      sectors: polarSectors(data, scale.max, RADIAL).map((s) => ({
        ...s,
        path: roundedSectorPath(
          0,
          s.radius,
          s.start,
          s.end,
          Math.max(0, toFinite(this.resolved().arc?.cornerRadius, 0)),
          this.polarPad() * RADIAL,
        ),
        color: this.categoryColor(s.index, this.labels()[s.index] ?? '', s.value, 0),
        hit: sectorPath(0, RADIAL, s.start, s.end),
        label: this.axisLabel(this.labels()[s.index], s.mid),
      })),
    };
  });

  // ---------- Scatter ----------

  /** Points with a finite x and y, per series (all series, for the table). */
  private readonly scatterData = computed(() =>
    this.series().map((s) => {
      const data = s.data as readonly (number | StarChartPoint | null | undefined)[];
      const points = data.map((element, i) =>
        typeof element === 'number' ? { x: i, y: element } : element,
      );
      return { label: s.label, points: cleanPoints(points) };
    }),
  );
  protected readonly scatterRows = computed(() =>
    this.scatterData().flatMap((s) => s.points.map((p) => ({ series: s.label, x: p.x, y: p.y }))),
  );

  protected readonly scatter = computed(() => {
    const hidden = new Set(this.hiddenSeries());
    const drawn = this.scatterData()
      .slice(0, STAR_CHART_SLOTS)
      .map((s, slot) => ({ ...s, slot }))
      .filter((s) => !hidden.has(s.slot));
    const scales = scatterScales(drawn.flatMap((s) => s.points));
    const left = SCATTER_PAD.left;
    const right = W - SCATTER_PAD.right;
    const top = SCATTER_PAD.top;
    const bottom = H - SCATTER_PAD.bottom;
    const xText = this.tickFormatter(scales.x.ticks);
    const yText = this.tickFormatter(scales.y.ticks);
    let index = 0;
    return {
      xTicks: scales.x.ticks.map((value) => ({
        value,
        position: scalePosition(value, scales.x, left, right),
        text: xText(value),
      })),
      yTicks: scales.y.ticks.map((value) => ({
        value,
        position: scalePosition(value, scales.y, bottom, top),
        text: yText(value),
      })),
      points: drawn.flatMap((s) =>
        s.points.map((p, local) => {
          const px = scalePosition(p.x, scales.x, left, right);
          const py = scalePosition(p.y, scales.y, bottom, top);
          return {
            index: index++,
            local,
            series: s.slot,
            seriesLabel: s.label,
            color: this.seriesColor(s.slot),
            x: p.x,
            y: p.y,
            px,
            py,
            // The shape repeats the series color: series stay apart where two colors are close.
            shape: markerPath(s.slot, px, py, MARKER_RADIUS),
            legendShape: markerPath(s.slot, 0, 0, MARKER_RADIUS),
          };
        }),
      ),
    };
  });

  // ---------- Responsive labels ----------

  constructor() {
    // The direction of the host: measured again when the page direction changes or on `refresh()`.
    afterRenderEffect(() => {
      this.direction.value();
      this.revision();
      this.hostRtl.set(starIsRtl(this.host.nativeElement));
    });
    // Plugins draw into their own layers after each render that can change the plot.
    afterRenderEffect({
      write: () => {
        const plugins = this.plugins();
        this.revision();
        // A new size or a new layout renders a new plot: draw again.
        this.plotWidth();
        this.horizontal();
        this.percent();
        this.resolved();
        const axis = this.kind() === 'axis';
        const pad = this.pad();
        const context = {
          type: this.type(),
          labels: this.labels(),
          series: this.series(),
          options: this.resolved(),
          horizontal: this.isHorizontal(),
          pixelWidth: this.plotWidth(),
          plot: axis
            ? {
                left: pad.left,
                top: pad.top,
                width: W - pad.left - pad.right,
                height: H - pad.top - pad.bottom,
              }
            : null,
          category: (index: number) => (axis ? this.x(index) : NaN),
          value: (value: number, which: 'value' | 'secondary' = 'value') =>
            axis ? this.y(value, which === 'secondary') : NaN,
        };
        const svg = this.plotSvg();
        if (!svg) return;
        for (const old of svg.querySelectorAll(':scope > [data-star-plugin]')) old.remove();
        const layer = (name: string, first: boolean): SVGGElement => {
          const group = svg.ownerDocument.createElementNS(SVG_NS, 'g') as SVGGElement;
          group.setAttribute('data-star-plugin', name);
          group.setAttribute('aria-hidden', 'true');
          if (first) svg.insertBefore(group, svg.firstChild);
          else svg.appendChild(group);
          return group;
        };
        // A plugin runs untracked (its signal reads do not draw again) and alone: an error is
        // logged and the next plugin still runs.
        const run = (plugin: StarChartPlugin, hook: () => void) => {
          try {
            untracked(hook);
          } catch (error) {
            // Development mode only, once per plugin id.
            if (isDevMode() && !this.failedPlugins.has(plugin.id)) {
              this.failedPlugins.add(plugin.id);
              console.error(`StarNG chart: plugin "${plugin.id}" failed.`, error);
            }
          }
        };
        // `beforeDraw` layers go first in reverse order, so the first plugin is the lowest.
        for (const plugin of [...plugins].reverse()) {
          if (!plugin.beforeDraw) continue;
          const group = layer(`${plugin.id}:before`, true);
          run(plugin, () => plugin.beforeDraw!({ svg, layer: group, ...context }));
        }
        for (const plugin of plugins) {
          if (!plugin.afterDraw) continue;
          const group = layer(`${plugin.id}:after`, false);
          run(plugin, () => plugin.afterDraw!({ svg, layer: group, ...context }));
        }
      },
    });
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      // Browser only: afterNextRender does not run on the server.
      if (typeof ResizeObserver === 'undefined') return;
      const host = this.host.nativeElement;
      const observer = new ResizeObserver((entries) => {
        for (const entry of entries) {
          const width = entry.contentRect.width ?? 0;
          const size = entry.target === host ? this.hostWidth : this.plotWidth;
          if (width !== size()) size.set(width);
        }
      });
      observer.observe(host);
      const plot = host.querySelector('.star-chart__plot');
      if (plot) observer.observe(plot);
      destroyRef.onDestroy(() => observer.disconnect());
    });
    // Development mode: say what the chart cannot show as asked, instead of failing silently.
    if (isDevMode()) {
      const warned = new Set<string>();
      const warn = (key: string, message: string) => {
        if (warned.has(key)) return;
        warned.add(key);
        console.warn(`StarNG chart "${untracked(this.title)}": ${message}`);
      };
      effect(() => {
        const count = this.series().length;
        if (count > STAR_CHART_SLOTS)
          warn(
            'series',
            `${count} series, but only the first ${STAR_CHART_SLOTS} are drawn. Group the rest into ` +
              'fewer series, or use several charts.',
          );
        const palette = this.resolved().palette;
        if (
          typeof palette === 'string' &&
          palette !== 'categorical' &&
          palette !== 'status' &&
          !this.config.palettes?.[palette]
        )
          warn(
            `palette:${palette}`,
            `palette "${palette}" is not in provideStarCharts({ palettes }); the categorical ` +
              'colors are used.',
          );
        if (this.axisOptions().value?.scale === 'log') {
          if (this.type() === 'stacked-bar')
            warn('log-stack', 'a stacked bar chart cannot have a log axis; the axis is linear.');
          else if (this.drawn().some((d) => !this.onSecondary(d) && d.data.some((v) => !(v > 0))))
            warn(
              'log-values',
              'a log axis cannot show 0 or negative values; they are drawn at the lower end.',
            );
        }
      });
    }
  }

  // ---------- Export ----------

  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));

  /** The background behind the chart: the first fill that is not transparent. */
  private surface(): string {
    const view = this.host.nativeElement.ownerDocument.defaultView;
    for (let node: Element | null = this.host.nativeElement; node; node = node.parentElement) {
      const color = view?.getComputedStyle(node).backgroundColor;
      if (color && color !== 'transparent' && color !== 'rgba(0, 0, 0, 0)') return color;
    }
    return '#ffffff';
  }

  private plotSvg(): SVGSVGElement | null {
    return this.host.nativeElement.querySelector<SVGSVGElement>('.star-chart__plot svg');
  }

  /**
   * The plot as a stand-alone SVG document (colors resolved, with the title), for a download or
   * a report. An empty string on the server. PrimeNG / Chart.js `toBase64Image` gives a PNG only.
   */
  exportSvg(): string {
    const svg = this.browser ? this.plotSvg() : null;
    if (!svg) return '';
    return starChartSvgDocument(svg, { title: this.title(), background: this.surface() });
  }

  /**
   * The plot as a PNG image, `scale` times the size of the view box (default 2 for sharp
   * output). `null` on the server or without a canvas. Chart.js `toBase64Image`.
   */
  async exportPng(scale = 2): Promise<Blob | null> {
    const svgDocument = this.exportSvg();
    const svg = this.plotSvg();
    const box = svg ? starChartViewBox(svg) : null;
    if (!svgDocument || !box) return null;
    const doc = this.host.nativeElement.ownerDocument;
    return starChartPng(doc, svgDocument, box.width, box.height, scale);
  }
  /**
   * The data of the chart as CSV text, with the same rows and columns as the data table: the
   * values as numbers (or as the chart shows them with `formatted: true`), every series and every
   * point, also those that are hidden or thinned out. `exportCsv()` of Highcharts `exporting`.
   */
  exportCsv(options: StarChartCsvOptions = {}): string {
    const formatted = !!options.formatted;
    const value = (v: number, context?: StarChartFormatContext) =>
      formatted ? this.formatValue(v, context) : v;
    const rows: (string | number)[][] = [];
    const header: string[] = [this.firstHeader()];
    if (this.round()) {
      header.push(this.series()[0]?.label ?? this.text.chartValue, this.text.chartShare);
      rows.push(header);
      for (const slice of this.slices()) {
        rows.push([
          slice.label,
          value(slice.value),
          formatted ? this.pct(slice.percent) : slice.percent,
        ]);
      }
    } else if (this.kind() === 'scatter') {
      header.push(this.xName(), this.yName());
      rows.push(header);
      for (const row of this.scatterRows()) {
        rows.push([
          row.series,
          formatted ? this.precise(row.x) : row.x,
          formatted ? this.precise(row.y) : row.y,
        ]);
      }
    } else {
      const names = formatted ? this.categoryNames() : this.labels();
      const polar = this.kind() === 'polar';
      const series = polar ? this.numeric().slice(0, 1) : this.numeric();
      header.push(...(polar ? [this.valueName()] : series.map((s) => s.label)));
      const stacked = this.type() === 'stacked-bar';
      if (stacked) header.push(this.text.chartTotal);
      rows.push(header);
      names.forEach((name, i) => {
        const row: (string | number)[] = [name];
        for (const s of series) row.push(value(toFinite(s.data[i])));
        if (stacked) row.push(value(this.tableStack()[i]?.total ?? 0, this.TOTAL));
        rows.push(row);
      });
    }
    return starChartCsv(rows, options.separator ?? ',');
  }

  // ---------- Data point focus, tooltip and selection ----------

  /** One focus target per data point, in percent of the plot, one row per drawn series. */
  protected readonly pointRows = computed<StarChartPointRows>(() => {
    const labels = this.categoryNames();
    const target = (
      seriesIndex: number,
      series: string,
      index: number,
      label: string,
      value: number,
      left: number,
      top: number,
      hover: number,
      shown = this.formatValue(value),
    ): StarChartPointTarget => ({
      seriesIndex,
      series,
      index,
      label,
      value,
      left,
      top,
      hover,
      name: this.text.chartPointLabel(series, label, shown),
    });
    switch (this.kind()) {
      case 'round': {
        const name = this.series()[0]?.label ?? this.text.chartValue;
        return [
          this.slices().map((s, i) =>
            target(
              0,
              name,
              i,
              s.label,
              s.value,
              ((s.x - this.roundBox().x) / this.roundBox().w) * 100,
              ((s.y - this.roundBox().y) / this.roundBox().h) * 100,
              i,
            ),
          ),
        ];
      }
      case 'radar':
        return this.radar().polygons.map((polygon, si) =>
          polygon.vertices.map((v) =>
            target(
              polygon.slot,
              polygon.label,
              v.index,
              labels[v.index] ?? '',
              toFinite(this.drawn()[si]?.data[v.index]),
              ((RADIAL_W / 2 + v.x) / RADIAL_W) * 100,
              ((RADIAL_H / 2 + v.y) / RADIAL_H) * 100,
              v.index,
            ),
          ),
        );
      case 'polar': {
        const name = this.valueName();
        return [
          this.polar().sectors.map((s) => {
            const at = polarPoint(Math.max(s.radius * 0.6, 8), s.mid);
            return target(
              0,
              name,
              s.index,
              s.label.full,
              s.value,
              ((RADIAL_W / 2 + at.x) / RADIAL_W) * 100,
              ((RADIAL_H / 2 + at.y) / RADIAL_H) * 100,
              s.index,
            );
          }),
        ];
      }
      case 'scatter': {
        const rows: StarChartPointTarget[][] = [];
        for (const p of this.scatter().points) {
          (rows[p.series] ??= []).push(
            target(
              p.series,
              p.seriesLabel,
              p.local,
              this.precise(p.x),
              p.y,
              (p.px / W) * 100,
              (p.py / H) * 100,
              p.index,
              this.precise(p.y),
            ),
          );
        }
        return rows.filter(Boolean);
      }
      default: {
        const horizontal = this.isHorizontal();
        // A thinned line: one target per point that is drawn.
        const thin = this.thinnedIndices();
        return this.drawn().map((s, si) =>
          (thin ?? labels.map((_, i) => i)).map((i) => {
            const label = labels[i] ?? '';
            const value = toFinite(s.data[i]);
            let along = this.y(value, this.onSecondary(s));
            let across = this.x(i);
            if (this.type() === 'stacked-bar') {
              const segment = this.stack()[i]?.segments[si];
              along = this.y(segment ? segment.end : 0);
            } else if (this.seriesKind(s) === 'bar') {
              const bar = this.bars().find((b) => b.index === i && b.slot === s.slot);
              across = bar?.center ?? across;
            }
            const left = horizontal ? along : across;
            const top = horizontal ? across : along;
            return target(s.slot, s.label, i, label, value, (left / W) * 100, (top / H) * 100, i);
          }),
        );
      }
    }
  });

  /** Points that the tooltip shows: every point at the hover index. */
  protected readonly tooltipContext = computed<StarChartTooltipContext>(() => {
    const hover = this.hover();
    const points: StarChartPointInfo[] = this.pointRows()
      .flat()
      .filter((point) => point.hover === hover)
      .map(({ seriesIndex, index, value, series, label }) => ({
        seriesIndex,
        index,
        value,
        series,
        label,
      }));
    const label = this.kind() === 'scatter' ? (points[0]?.series ?? '') : (points[0]?.label ?? '');
    return { $implicit: points, points, label };
  });

  protected onPointFocus(row: number, col: number, point: StarChartPointTarget): void {
    this.cursorState.set({ row, col });
    this.hover.set(point.hover);
  }

  /**
   * A click on the plot selects the data point nearest to the pointer (the focus targets let the
   * pointer through to the marks).
   */
  protected onPlotClick(event: MouseEvent): void {
    const target = event.target as Element | null;
    const frame = target?.closest('.star-chart__plot')?.parentElement;
    if (!frame) return;
    const box = frame.getBoundingClientRect();
    const left = box.width ? ((event.clientX - box.left) / box.width) * 100 : 0;
    const top = box.height ? ((event.clientY - box.top) / box.height) * 100 : 0;
    let best: StarChartPointTarget | null = null;
    let distance = Infinity;
    for (const point of this.pointRows().flat()) {
      const d = (point.left - left) ** 2 + (point.top - top) ** 2;
      if (d < distance) [best, distance] = [point, d];
    }
    if (best) this.selectPoint(best);
  }

  protected selectPoint(point: StarChartPointTarget): void {
    const mode = this.selectionKind();
    if (mode !== 'none') {
      const ref: StarChartPointRef = { seriesIndex: point.seriesIndex, index: point.index };
      const on = this.isSelected(ref.seriesIndex, ref.index);
      const same = (r: StarChartPointRef) =>
        r.seriesIndex === ref.seriesIndex && r.index === ref.index;
      this.selected.set(
        mode === 'single'
          ? on
            ? []
            : [ref]
          : on
            ? this.selected().filter((r) => !same(r))
            : [...this.selected(), ref],
      );
    }
    this.pointSelect.emit({
      seriesIndex: point.seriesIndex,
      index: point.index,
      value: point.value,
    });
  }

  /** Arrow keys, Home and End move between the points; Enter and Space select one. */
  protected onPointKeydown(event: KeyboardEvent): void {
    const rows = this.pointRows();
    const cursor = this.cursor();
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      const point = rows[cursor.row]?.[cursor.col];
      if (point) this.selectPoint(point);
      return;
    }
    if (event.key === 'Escape') {
      this.hover.set(null);
      return;
    }
    // Horizontal bars: the categories run down, so Arrow Down and Up move along a series and
    // Arrow Right and Left move between the series.
    const swap: Readonly<Record<string, string>> = {
      ArrowDown: 'ArrowRight',
      ArrowUp: 'ArrowLeft',
      ArrowRight: 'ArrowDown',
      ArrowLeft: 'ArrowUp',
    };
    let key = this.isHorizontal() ? (swap[event.key] ?? event.key) : event.key;
    // A reversed category axis: the arrow toward the end of the axis goes to the previous category.
    if (this.kind() === 'axis' && this.categoryReversed()) {
      key = key === 'ArrowRight' ? 'ArrowLeft' : key === 'ArrowLeft' ? 'ArrowRight' : key;
    }
    const next = starChartMoveCursor(rows, cursor, key);
    if (!next) return;
    event.preventDefault();
    this.cursorState.set(next);
    this.host.nativeElement
      .querySelector<HTMLElement>(`[data-point="${next.row}-${next.col}"]`)
      ?.focus();
  }
}
