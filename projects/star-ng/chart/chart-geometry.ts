/**
 * Pure geometry of the chart types: tick scales, stacking, angles and radii, SVG path strings,
 * marker shapes and label truncation. These functions have no DOM access, so unit tests can check
 * them without layout. Coordinates in SVG are y-down, and angles run clockwise from the top.
 *
 * Rule for bad numbers: `NaN`, `null`, `undefined`, `Infinity` and anything that is not a number
 * count as missing. Missing values are 0 in stacks, radar and polar area charts. A scatter point
 * with a missing `x` or `y` is dropped. Values larger than 1e300 in size are clamped.
 */

const LIMIT = 1e300;
const TWO_PI = Math.PI * 2;

/** `value` when it is a finite number (clamped to +-1e300), else `fallback`. */
export function toFinite(value: unknown, fallback = 0): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.max(-LIMIT, Math.min(LIMIT, value));
}

/** Rounds to a number of decimals that hides binary floating-point noise. */
function clean(value: number, step: number): number {
  const decimals = Math.min(100, Math.max(0, 2 - Math.floor(Math.log10(Math.abs(step) || 1))));
  const rounded = +value.toFixed(decimals);
  return rounded === 0 ? 0 : rounded; // no -0
}

// ---------- Scales and ticks ----------

export interface StarChartScale {
  /** First tick, the lower end of the axis. */
  readonly min: number;
  /** Last tick, the upper end of the axis. */
  readonly max: number;
  /** Distance between two ticks. */
  readonly step: number;
  readonly ticks: readonly number[];
}

export interface StarChartScaleOptions {
  /** Make the axis contain 0 (bars, stacks, radar, polar area). Scatter axes leave it off. */
  readonly includeZero?: boolean;
  /** Wanted number of intervals between ticks. The default of 4 gives 5 ticks. */
  readonly intervals?: number;
}

/**
 * Round axis ends and 3 to 6 "nice" ticks (1, 2, 2.5, 5 times a power of ten) that contain the
 * range `min` to `max`. A range of one value gets padding, and all zeros give 0 to 1.
 */
export function niceScale(
  min: number,
  max: number,
  options: StarChartScaleOptions = {},
): StarChartScale {
  let lo = toFinite(min);
  let hi = toFinite(max);
  if (lo > hi) [lo, hi] = [hi, lo];
  if (options.includeZero) {
    lo = Math.min(lo, 0);
    hi = Math.max(hi, 0);
  }
  if (lo === hi) {
    if (lo === 0) {
      hi = 1;
    } else {
      const pad = Math.abs(lo) * 0.1;
      lo -= pad;
      hi += pad;
    }
  }
  const intervals = Math.max(1, Math.round(options.intervals ?? 4));
  const rough = (hi - lo) / intervals;
  if (!(rough > 0) || !Number.isFinite(rough)) return fallbackScale(lo, hi);
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * power).find((s) => s >= rough * (1 - 1e-12))!;
  const first = Math.floor(lo / step + 1e-9) * step;
  const last = Math.ceil(hi / step - 1e-9) * step;
  const count = Math.round((last - first) / step);
  if (!Number.isFinite(count) || count < 1 || count > 24) return fallbackScale(lo, hi);
  const ticks = Array.from({ length: count + 1 }, (_, i) => clean(first + i * step, step));
  return { min: ticks[0], max: ticks[count], step, ticks };
}

/** Fixed ends and a fixed step for a value axis; `null` or a missing value means "from the data". */
export interface StarChartScaleBounds {
  readonly min?: number | null;
  readonly max?: number | null;
  readonly stepSize?: number | null;
}

/** A finite number, or `null`. */
function finiteOrNull(value: number | null | undefined): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

/**
 * A value axis for `dataMin` to `dataMax` with fixed ends and step where they are given. A
 * given `min` or `max` is an end of the axis as it is; the other end is a round number. With
 * `stepSize` the ticks start at the lower end and go up by that step (at most 50 ticks); the
 * upper end is always a tick. `includeZero` applies only while `min` is not given.
 */
export function boundedScale(
  dataMin: number,
  dataMax: number,
  options: StarChartScaleOptions & StarChartScaleBounds = {},
): StarChartScale {
  const fixedMin = finiteOrNull(options.min);
  const fixedMax = finiteOrNull(options.max);
  const step = finiteOrNull(options.stepSize);
  const wantStep = step !== null && step > 0 ? step : null;
  if (fixedMin === null && fixedMax === null && wantStep === null)
    return niceScale(dataMin, dataMax, options);
  const nice = niceScale(fixedMin ?? dataMin, fixedMax ?? dataMax, {
    ...options,
    includeZero: fixedMin === null && options.includeZero,
  });
  const by = wantStep ?? nice.step;
  let lo = fixedMin ?? (wantStep ? Math.floor(nice.min / by + 1e-9) * by : nice.min);
  let hi = fixedMax ?? (wantStep ? Math.ceil(nice.max / by - 1e-9) * by : nice.max);
  if (!(hi > lo)) hi = lo + (by > 0 ? by : 1);
  lo = clean(lo, by);
  hi = clean(hi, by);
  if (wantStep === null) {
    // Fixed ends: the round ticks between them, and the ends themselves.
    const inner = nice.ticks.filter((t) => t > lo + by * 1e-6 && t < hi - by * 1e-6);
    return { min: lo, max: hi, step: by, ticks: [lo, ...inner, hi] };
  }
  const count = Math.floor((hi - lo) / by + 1e-9);
  if (!(by > 0) || count > 50) return { ...niceScale(lo, hi), min: lo, max: hi };
  const ticks = Array.from({ length: count + 1 }, (_, i) => clean(lo + i * by, by));
  if (hi - ticks[ticks.length - 1] > by * 1e-6) ticks.push(hi);
  return { min: lo, max: hi, step: by, ticks };
}

/**
 * A log axis for the positive values `dataMin` to `dataMax`: its ends are powers of ten around
 * them (or the given `min` and `max`, when they are above 0). A tick at each power of ten, and
 * at 2 and 5 times it when the axis spans at most 2 powers; at most 12 ticks.
 */
export function logScale(
  dataMin: number,
  dataMax: number,
  bounds: StarChartScaleBounds = {},
): StarChartScale {
  const positive = (v: number | null | undefined): v is number =>
    typeof v === 'number' && Number.isFinite(v) && v > 0;
  const precise = (v: number) => Number(v.toPrecision(12));
  const lo = positive(bounds.min)
    ? bounds.min
    : positive(dataMin)
      ? precise(10 ** Math.floor(Math.log10(dataMin)))
      : 1;
  let hi = positive(bounds.max)
    ? bounds.max
    : positive(dataMax)
      ? precise(10 ** Math.ceil(Math.log10(dataMax)))
      : lo * 10;
  if (!(hi > lo)) hi = precise(lo * 10);
  const first = Math.floor(Math.log10(lo) + 1e-9);
  const last = Math.ceil(Math.log10(hi) - 1e-9);
  const decades = last - first;
  const multipliers = decades <= 2 ? [1, 2, 5] : [1];
  const every = Math.max(1, Math.ceil(decades / 11));
  const ticks: number[] = [];
  for (let p = first; p <= last; p += every) {
    for (const m of multipliers) {
      const t = precise(m * 10 ** p);
      if (t >= lo * (1 - 1e-9) && t <= hi * (1 + 1e-9)) ticks.push(t);
    }
  }
  if (!ticks.length || ticks[0] > lo * (1 + 1e-9)) ticks.unshift(lo);
  if (ticks[ticks.length - 1] < hi * (1 - 1e-9)) ticks.push(hi);
  return { min: lo, max: hi, step: ticks.length > 1 ? ticks[1] - ticks[0] : hi - lo, ticks };
}

/**
 * Share of the way from `min` to `max` (0 to 1) of a value, on a linear or a log scale. Values
 * outside the scale stop at its ends; on a log scale, 0 and below stop at the lower end.
 */
export function scaleShare(value: number, scale: StarChartScale, log = false): number {
  const { min, max } = scale;
  const v = toFinite(value);
  if (log) {
    if (!(min > 0) || !(max > min)) return 0;
    if (!(v > min)) return 0;
    if (v >= max) return 1;
    return Math.log(v / min) / Math.log(max / min);
  }
  const span = max - min;
  if (!(span > 0)) return 0;
  return (Math.min(Math.max(v, min), max) - min) / span;
}

/**
 * Times of date labels (milliseconds), or `null` when a label is not a date. Plain dates such as
 * `'2026-03-01'` are UTC midnight, the way `Date.parse` reads them.
 */
export function labelTimes(labels: readonly string[]): number[] | null {
  if (!labels.length) return null;
  const times = labels.map((label) => (typeof label === 'string' ? Date.parse(label) : NaN));
  return times.every(Number.isFinite) ? times : null;
}

function fallbackScale(lo: number, hi: number): StarChartScale {
  return { min: lo, max: hi, step: hi - lo, ticks: lo === hi ? [lo] : [lo, hi] };
}

/** Ticks from 0 to a round maximum, for a chart of non-negative values. */
export function niceTicks(max: number): number[] {
  return [...niceScale(0, Math.max(0, toFinite(max)), { includeZero: true }).ticks];
}

/** Position of `value` on a scale, mapped to `from` (at `min`) and `to` (at `max`). */
export function scalePosition(value: number, scale: StarChartScale, from: number, to: number) {
  const span = scale.max - scale.min;
  if (!(span > 0)) return from;
  return from + ((toFinite(value) - scale.min) / span) * (to - from);
}

/** Smallest number of decimals (0 to 10) that shows every tick exactly. */
export function tickDecimals(ticks: readonly number[]): number {
  for (let digits = 0; digits <= 10; digits++) {
    const factor = 10 ** digits;
    if (ticks.every((t) => Math.abs(t * factor - Math.round(t * factor)) < 1e-6)) return digits;
  }
  return 10;
}

// ---------- Stacking ----------

export interface StarChartStackSegment {
  readonly series: number;
  /** The real value of the cell. */
  readonly value: number;
  /** Where the segment starts and ends on the axis (percent of the column in percent mode). */
  readonly start: number;
  readonly end: number;
}

export interface StarChartStackColumn {
  readonly segments: readonly StarChartStackSegment[];
  /** Sum of the positive values. */
  readonly positive: number;
  /** Sum of the negative values (0 or less). */
  readonly negative: number;
  /** Sum of all values: `positive + negative`. */
  readonly total: number;
}

/**
 * Stacks the series of every category. Positive values grow up from 0 and negative values grow
 * down from 0, each in series order, so a negative value never hides a positive one. In percent
 * mode every column is scaled so that the sum of the absolute values is 100: a column of only
 * positive values spans 0 to 100, and a column of mixed signs spans -100 to 100 in total.
 * A column of all zeros has no height.
 */
export function stackColumns(
  series: readonly ArrayLike<unknown>[],
  categories: number,
  percent = false,
): StarChartStackColumn[] {
  return Array.from({ length: Math.max(0, categories) }, (_, i) => {
    const values = series.map((s) => toFinite(s[i]));
    const absolute = values.reduce((sum, v) => sum + Math.abs(v), 0);
    const factor = percent ? (absolute > 0 ? 100 / absolute : 0) : 1;
    let up = 0;
    let down = 0;
    const segments = values.map((value, s): StarChartStackSegment => {
      const size = value * factor;
      if (value >= 0) {
        const start = up;
        up += size;
        return { series: s, value, start, end: up };
      }
      const start = down;
      down += size;
      return { series: s, value, start, end: down };
    });
    const positive = values.filter((v) => v > 0).reduce((a, b) => a + b, 0);
    const negative = values.filter((v) => v < 0).reduce((a, b) => a + b, 0);
    return { segments, positive, negative, total: positive + negative };
  });
}

/** Lowest and highest axis value of the columns, always including 0. */
export function stackExtent(columns: readonly StarChartStackColumn[]): {
  min: number;
  max: number;
} {
  let min = 0;
  let max = 0;
  for (const column of columns) {
    for (const segment of column.segments) {
      min = Math.min(min, segment.start, segment.end);
      max = Math.max(max, segment.start, segment.end);
    }
  }
  return { min, max };
}

// ---------- Angles, radii and paths ----------

/** Number with at most 2 decimals, for path strings. */
function n(value: number): number {
  return +value.toFixed(2);
}

/** A point at `radius` and `angle` (radians, 0 = right, clockwise) around a center. */
export function polarPoint(
  radius: number,
  angle: number,
  cx = 0,
  cy = 0,
): { x: number; y: number } {
  return { x: cx + radius * Math.cos(angle), y: cy + radius * Math.sin(angle) };
}

/** Angles of `count` evenly spaced axes, clockwise from the top. */
export function axisAngles(count: number, start = -Math.PI / 2): number[] {
  const total = Math.max(0, Math.floor(count));
  return Array.from({ length: total }, (_, i) => start + (i * TWO_PI) / total);
}

/** Closed polygon path through the points. */
export function polygonPath(points: readonly { x: number; y: number }[]): string {
  if (!points.length) return '';
  return points.map((p, i) => `${i ? 'L' : 'M'}${n(p.x)},${n(p.y)}`).join('') + 'Z';
}

/** Circle of `radius` around the origin, as a path (two arcs). */
export function circlePath(radius: number): string {
  const r = n(Math.max(0, radius));
  return r ? `M${-r},0A${r},${r} 0 1 1 ${r},0A${r},${r} 0 1 1 ${-r},0Z` : '';
}

/** Ring of a radar chart: a polygon through all axes, or a circle when there are fewer than 3. */
export function ringPath(angles: readonly number[], radius: number): string {
  if (!(radius > 0)) return '';
  return angles.length >= 3
    ? polygonPath(angles.map((a) => polarPoint(radius, a)))
    : circlePath(radius);
}

/**
 * Sector (a wedge, or a ring segment when `inner` is more than 0) around the origin, from angle
 * `a0` clockwise to `a1`. Returns '' when it has no area. A sweep of a full turn gives a disc or
 * an annulus.
 */
export function sectorPath(inner: number, outer: number, a0: number, a1: number): string {
  const sweep = a1 - a0;
  const ro = Math.max(0, outer);
  const ri = Math.max(0, Math.min(inner, ro));
  if (!(ro > 0) || !(sweep > 0) || ro === ri) return '';
  if (sweep >= TWO_PI - 1e-6) {
    const disc = `M0,${-n(ro)}A${n(ro)},${n(ro)} 0 1 1 -0.01,${-n(ro)}Z`;
    return ri > 0 ? `${disc}M0,${-n(ri)}A${n(ri)},${n(ri)} 0 1 0 0.01,${-n(ri)}Z` : disc;
  }
  const large = sweep > Math.PI ? 1 : 0;
  const p = (r: number, a: number) => {
    const { x, y } = polarPoint(r, a);
    return `${n(x)},${n(y)}`;
  };
  return ri > 0
    ? `M${p(ro, a0)}A${n(ro)},${n(ro)} 0 ${large} 1 ${p(ro, a1)}L${p(ri, a1)}` +
        `A${n(ri)},${n(ri)} 0 ${large} 0 ${p(ri, a0)}Z`
    : `M0,0L${p(ro, a0)}A${n(ro)},${n(ro)} 0 ${large} 1 ${p(ro, a1)}Z`;
}

/**
 * A sector like `sectorPath`, with its corners rounded by `corner` (each corner is an arc that
 * touches the curved edge and the straight edge). The corners shrink to fit a thin or narrow
 * sector, so the shape never folds over. A wedge (inner 0) keeps a sharp tip at the center.
 */
export function roundedSectorPath(
  inner: number,
  outer: number,
  a0: number,
  a1: number,
  corner: number,
  gap = 0,
): string {
  if (gap > 0 && a1 - a0 < TWO_PI - 1e-6)
    return gappedSectorPath(inner, outer, a0, a1, corner, gap);
  const sweep = a1 - a0;
  const ro = Math.max(0, outer);
  const ri = Math.max(0, Math.min(inner, ro));
  const r = Math.max(0, toFinite(corner));
  if (!(r > 0) || sweep >= TWO_PI - 1e-6) return sectorPath(inner, outer, a0, a1);
  if (!(ro > 0) || !(sweep > 0) || ro === ri) return '';
  const half = Math.min(Math.PI / 2, sweep / 2);
  const s = Math.sin(half);
  // Corner radius at the outer edge: fits the ring width and the angle of the sector.
  const rOut = Math.min(r, (ro - ri) / 2, (ro * s) / (1 + s));
  // At the inner edge (doughnut only): the corner sits between the hole and the straight edge.
  const rIn = ri > 0 ? Math.min(r, (ro - ri) / 2, s < 1 ? (ri * s) / (1 - s) : r) : 0;
  const pt = (radius: number, angle: number) => {
    const { x, y } = polarPoint(radius, angle);
    return `${n(x)},${n(y)}`;
  };
  // Outer corners: the circle of radius rOut has its center at ro - rOut from the origin.
  const dOut = rOut > 0 ? Math.asin(rOut / (ro - rOut)) : 0;
  const edgeOut = Math.sqrt(Math.max(0, (ro - rOut) ** 2 - rOut ** 2));
  const outerSweep = sweep - 2 * dOut;
  const largeOut = outerSweep > Math.PI ? 1 : 0;
  let d =
    rOut > 0
      ? `M${pt(edgeOut, a0)}A${n(rOut)},${n(rOut)} 0 0 1 ${pt(ro, a0 + dOut)}`
      : `M${pt(ro, a0)}`;
  d += `A${n(ro)},${n(ro)} 0 ${largeOut} 1 ${pt(ro, a1 - dOut)}`;
  if (rOut > 0) d += `A${n(rOut)},${n(rOut)} 0 0 1 ${pt(edgeOut, a1)}`;
  if (ri > 0) {
    const dIn = rIn > 0 ? Math.asin(rIn / (ri + rIn)) : 0;
    const edgeIn = Math.sqrt(Math.max(0, (ri + rIn) ** 2 - rIn ** 2));
    const innerSweep = sweep - 2 * dIn;
    const largeIn = innerSweep > Math.PI ? 1 : 0;
    d +=
      rIn > 0
        ? `L${pt(edgeIn, a1)}A${n(rIn)},${n(rIn)} 0 0 1 ${pt(ri, a1 - dIn)}`
        : `L${pt(ri, a1)}`;
    d += `A${n(ri)},${n(ri)} 0 ${largeIn} 0 ${pt(ri, a0 + dIn)}`;
    if (rIn > 0) d += `A${n(rIn)},${n(rIn)} 0 0 1 ${pt(edgeIn, a0)}`;
  } else {
    d += 'L0,0';
  }
  return `${d}Z`;
}

/**
 * A sector whose straight edges are each moved `gap / 2` into the sector, parallel to its
 * radius, so the gap between two neighbours has the same width from the center to the rim
 * (a pie keeps a gap at its center, and a doughnut's gaps are as wide inside as outside). The
 * corners are rounded by `corner` as in `roundedSectorPath`. Where the two edges meet before
 * the hole (a pie, or a thin doughnut slice), the sector ends in a sharp tip there. A slice too
 * thin for the gap is drawn as a hairline gap that fits it.
 */
function gappedSectorPath(
  inner: number,
  outer: number,
  a0: number,
  a1: number,
  corner: number,
  gap: number,
): string {
  const sweep = a1 - a0;
  const ro = Math.max(0, outer);
  const ri = Math.max(0, Math.min(inner, ro));
  if (!(ro > 0) || !(sweep > 0) || ro === ri) return '';
  const half = sweep / 2;
  const s = Math.sin(Math.min(Math.PI / 2, half));
  // Half the gap, at most what leaves the tip of the slice halfway to the rim.
  const h = Math.min(gap / 2, ro * 0.5 * Math.sin(Math.min(Math.PI / 2, half)));
  const r = Math.max(0, toFinite(corner));
  const cos0 = Math.cos(a0);
  const sin0 = Math.sin(a0);
  const cos1 = Math.cos(a1);
  const sin1 = Math.sin(a1);
  // A point `t` along an edge, moved `h` into the sector.
  const on0 = (t: number) => `${n(t * cos0 - h * sin0)},${n(t * sin0 + h * cos0)}`;
  const on1 = (t: number) => `${n(t * cos1 + h * sin1)},${n(t * sin1 - h * cos1)}`;
  const pt = (radius: number, angle: number) => {
    const { x, y } = polarPoint(radius, angle);
    return `${n(x)},${n(y)}`;
  };
  // Outer corners: a circle of radius rOut inside the rim and `h + rOut` from the edge's radius.
  const rOut = Math.max(0, Math.min(r, (ro - ri) / 2, (ro * s - h) / (1 + s)));
  const dOut = Math.asin(Math.min(1, (h + rOut) / (ro - rOut)));
  const tOut = Math.sqrt(Math.max(0, (ro - rOut) ** 2 - (h + rOut) ** 2));
  const largeOut = sweep - 2 * dOut > Math.PI ? 1 : 0;
  let d =
    rOut > 0 ? `M${on0(tOut)}A${n(rOut)},${n(rOut)} 0 0 1 ${pt(ro, a0 + dOut)}` : `M${on0(tOut)}`;
  d += `A${n(ro)},${n(ro)} 0 ${largeOut} 1 ${pt(ro, a1 - dOut)}`;
  if (rOut > 0) d += `A${n(rOut)},${n(rOut)} 0 0 1 ${on1(tOut)}`;
  // The two edges meet `h / sin(half)` from the center, on the bisector.
  const tip = h / Math.sin(half);
  if (ri > 0 && ri * s > h && tip < ri) {
    const rIn = Math.max(0, Math.min(r, (ro - ri) / 2, s < 1 ? (ri * s - h) / (1 - s) : r));
    const dIn = Math.asin(Math.min(1, (h + rIn) / (ri + rIn)));
    const tIn = Math.sqrt(Math.max(0, (ri + rIn) ** 2 - (h + rIn) ** 2));
    const largeIn = sweep - 2 * dIn > Math.PI ? 1 : 0;
    d += rIn > 0 ? `L${on1(tIn)}A${n(rIn)},${n(rIn)} 0 0 1 ${pt(ri, a1 - dIn)}` : `L${on1(tIn)}`;
    d += `A${n(ri)},${n(ri)} 0 ${largeIn} 0 ${pt(ri, a0 + dIn)}`;
    if (rIn > 0) d += `A${n(rIn)},${n(rIn)} 0 0 1 ${on0(tIn)}`;
  } else {
    d += `L${pt(tip, a0 + half)}`;
  }
  return `${d}Z`;
}

/**
 * Path through points. `'linear'`: straight segments. `'step'`: each value holds until the next
 * point, with the step halfway between them. `'monotone'`: a smooth cubic curve that keeps the
 * direction of the data between two points (Fritsch–Carlson), so it never shows a peak or a dip
 * that is not in the data. The x values must increase.
 */
export function linePath(
  points: readonly { x: number; y: number }[],
  curve: 'linear' | 'monotone' | 'step' = 'linear',
): string {
  if (!points.length) return '';
  const p = points.map((q) => ({ x: n(q.x), y: n(q.y) }));
  if (curve === 'step') {
    let d = `M${p[0].x},${p[0].y}`;
    for (let i = 1; i < p.length; i++) {
      const mid = n((p[i - 1].x + p[i].x) / 2);
      d += `H${mid}V${p[i].y}H${p[i].x}`;
    }
    return d;
  }
  if (curve !== 'monotone' || p.length < 3) {
    return p.map((q, i) => `${i ? 'L' : 'M'}${q.x},${q.y}`).join('');
  }
  const count = p.length;
  const dx: number[] = [];
  const slope: number[] = [];
  for (let i = 0; i < count - 1; i++) {
    dx.push(p[i + 1].x - p[i].x);
    slope.push(dx[i] ? (p[i + 1].y - p[i].y) / dx[i] : 0);
  }
  // Tangents: 0 at a peak or a dip, else the mean of the two slopes, limited so the curve keeps
  // between the points.
  const t: number[] = [slope[0]];
  for (let i = 1; i < count - 1; i++) {
    t.push(slope[i - 1] * slope[i] <= 0 ? 0 : (slope[i - 1] + slope[i]) / 2);
  }
  t.push(slope[count - 2]);
  for (let i = 0; i < count - 1; i++) {
    if (slope[i] === 0) {
      t[i] = 0;
      t[i + 1] = 0;
      continue;
    }
    const a = t[i] / slope[i];
    const b = t[i + 1] / slope[i];
    const h = a * a + b * b;
    if (h > 9) {
      const k = 3 / Math.sqrt(h);
      t[i] = k * a * slope[i];
      t[i + 1] = k * b * slope[i];
    }
  }
  let d = `M${p[0].x},${p[0].y}`;
  for (let i = 0; i < count - 1; i++) {
    const third = dx[i] / 3;
    d +=
      `C${n(p[i].x + third)},${n(p[i].y + t[i] * third)} ` +
      `${n(p[i + 1].x - third)},${n(p[i + 1].y - t[i + 1] * third)} ${p[i + 1].x},${p[i + 1].y}`;
  }
  return d;
}

/** Radar radius of `value`: 0 at the low end of the scale and `radius` at the high end. */
export function linearRadius(value: number, scale: StarChartScale, radius: number): number {
  const span = scale.max - scale.min;
  if (!(span > 0)) return 0;
  return Math.max(0, Math.min(radius, ((toFinite(value) - scale.min) / span) * radius));
}

/**
 * Polar area radius of `value`. The area of a sector is proportional to the radius squared, so
 * the radius grows with the square root of the value: a value twice as big has twice the area.
 * Negative and missing values give radius 0.
 */
export function areaRadius(value: number, max: number, radius: number): number {
  const v = Math.max(0, toFinite(value));
  if (!(max > 0) || v === 0) return 0;
  return radius * Math.sqrt(Math.min(1, v / max));
}

export interface StarChartPolarSector {
  readonly index: number;
  /** The value of the category, negative and missing values read as 0. */
  readonly value: number;
  readonly radius: number;
  readonly start: number;
  readonly end: number;
  /** Angle of the axis through the middle of the sector. */
  readonly mid: number;
}

/**
 * One sector per category, all with the same angle. Sector `i` is centered on the axis `i`, with
 * the first axis at the top, so a category label can sit on the axis outside the sector.
 */
export function polarSectors(
  values: readonly unknown[],
  max: number,
  radius: number,
): StarChartPolarSector[] {
  const angles = axisAngles(values.length);
  const half = values.length ? Math.PI / values.length : 0;
  return values.map((raw, index) => {
    const value = Math.max(0, toFinite(raw));
    const mid = angles[index];
    return {
      index,
      value,
      radius: areaRadius(value, max, radius),
      start: mid - half,
      end: mid + half,
      mid,
    };
  });
}

// ---------- Labels ----------

/** Cuts a label to `max` characters with an ellipsis. The caller shows the full text as a title. */
export function truncateLabel(label: unknown, max: number): string {
  const chars = Array.from(String(label ?? ''));
  const limit = Math.floor(max);
  if (chars.length <= limit) return chars.join('');
  if (limit < 1) return '';
  return (
    chars
      .slice(0, limit - 1)
      .join('')
      .trimEnd() + '…'
  );
}

/** Text anchor of a label at `angle` around a center: left side ends at the point, right starts. */
export function labelAnchor(angle: number): 'start' | 'middle' | 'end' {
  const cos = Math.cos(angle);
  return cos > 0.3 ? 'start' : cos < -0.3 ? 'end' : 'middle';
}

/** Vertical offset (`dy`) of a label at `angle`: labels above the center rise, below hang. */
export function labelOffset(angle: number): string {
  const sin = Math.sin(angle);
  return sin < -0.3 ? '0' : sin > 0.3 ? '0.9em' : '0.35em';
}

// ---------- Scatter ----------

export interface StarChartCleanPoint {
  readonly x: number;
  readonly y: number;
  /** Position of the point in the series data. */
  readonly index: number;
}

/** Points with a finite `x` and `y`. Others are dropped. The `index` keeps the source position. */
export function cleanPoints(
  points: readonly ({ x: unknown; y: unknown } | null | undefined)[],
): StarChartCleanPoint[] {
  const result: StarChartCleanPoint[] = [];
  points.forEach((point, index) => {
    if (!point) return;
    const { x, y } = point;
    if (
      typeof x === 'number' &&
      Number.isFinite(x) &&
      typeof y === 'number' &&
      Number.isFinite(y)
    ) {
      result.push({ x: toFinite(x), y: toFinite(y), index });
    }
  });
  return result;
}

/** Nice scales for both axes of a scatter chart. Without points both go from 0 to 1. */
export function scatterScales(points: readonly { x: number; y: number }[]): {
  x: StarChartScale;
  y: StarChartScale;
} {
  if (!points.length) return { x: niceScale(0, 1), y: niceScale(0, 1) };
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  return {
    x: niceScale(Math.min(...xs), Math.max(...xs)),
    y: niceScale(Math.min(...ys), Math.max(...ys)),
  };
}

// ---------- Marker shapes ----------

export const STAR_CHART_MARKERS = 8;

/**
 * Outline of the marker shape of series `index` (circle, square, diamond, triangle, inverted
 * triangle, plus, cross, pentagon), about the area of a circle of `radius`, around (cx, cy).
 * The shape repeats the series color, so series stay apart where two colors are close.
 */
export function markerPath(index: number, cx: number, cy: number, radius: number): string {
  const r = Math.max(0, radius);
  const at = (dx: number, dy: number) => ({ x: cx + dx * r, y: cy + dy * r });
  switch (((Math.floor(index) % STAR_CHART_MARKERS) + STAR_CHART_MARKERS) % STAR_CHART_MARKERS) {
    case 0:
      return `M${n(cx - r)},${n(cy)}A${n(r)},${n(r)} 0 1 0 ${n(cx + r)},${n(cy)}A${n(r)},${n(r)} 0 1 0 ${n(cx - r)},${n(cy)}Z`;
    case 1:
      return polygonPath([at(-0.88, -0.88), at(0.88, -0.88), at(0.88, 0.88), at(-0.88, 0.88)]);
    case 2:
      return polygonPath([at(0, -1.25), at(1.25, 0), at(0, 1.25), at(-1.25, 0)]);
    case 3:
      return polygonPath([at(0, -1.2), at(1.1, 0.85), at(-1.1, 0.85)]);
    case 4:
      return polygonPath([at(0, 1.2), at(1.1, -0.85), at(-1.1, -0.85)]);
    case 5:
      return polygonPath(plus(at, 0));
    case 6:
      return polygonPath(plus(at, Math.PI / 4));
    default:
      return polygonPath(axisAngles(5).map((a) => polarPoint(1.15 * r, a, cx, cy)));
  }
}

/** A filled plus sign with arms of half length 1.2 and half width 0.4, turned by `turn`. */
function plus(at: (dx: number, dy: number) => { x: number; y: number }, turn: number) {
  const a = 1.2;
  const b = 0.4;
  const outline: [number, number][] = [
    [-b, -a],
    [b, -a],
    [b, -b],
    [a, -b],
    [a, b],
    [b, b],
    [b, a],
    [-b, a],
    [-b, b],
    [-a, b],
    [-a, -b],
    [-b, -b],
  ];
  const cos = Math.cos(turn);
  const sin = Math.sin(turn);
  return outline.map(([x, y]) => at(x * cos - y * sin, x * sin + y * cos));
}

/**
 * Largest-Triangle-Three-Buckets (Steinarsson 2013): the indices of at most `threshold` points
 * that keep the shape of a line. The first and the last point stay; each bucket between them
 * keeps the point that makes the largest triangle with the point kept before it and the mean of
 * the next bucket. Points whose `y` is not a number are skipped. Fewer points than `threshold`
 * (or a threshold under 3) keep every point.
 */
export function lttbIndices(
  points: readonly { readonly x: number; readonly y: number }[],
  threshold: number,
): number[] {
  const valid = points.flatMap((p, i) => (Number.isFinite(p.y) && Number.isFinite(p.x) ? [i] : []));
  const target = Math.floor(threshold);
  if (target < 3 || valid.length <= target) return valid;
  const out = [valid[0]];
  const size = (valid.length - 2) / (target - 2);
  let a = valid[0];
  for (let b = 0; b < target - 2; b++) {
    const from = Math.floor(b * size) + 1;
    const to = Math.min(Math.floor((b + 1) * size) + 1, valid.length - 1);
    // Mean of the next bucket (the last point for the last bucket).
    const nextFrom = to;
    const nextTo = Math.min(Math.floor((b + 2) * size) + 1, valid.length);
    let mx = 0;
    let my = 0;
    for (let k = nextFrom; k < nextTo; k++) {
      mx += points[valid[k]].x;
      my += points[valid[k]].y;
    }
    const count = Math.max(1, nextTo - nextFrom);
    mx /= count;
    my /= count;
    let best = valid[from];
    let area = -1;
    for (let k = from; k < to; k++) {
      const p = points[valid[k]];
      const q = points[a];
      const t = Math.abs((q.x - mx) * (p.y - q.y) - (q.x - p.x) * (my - q.y));
      if (t > area) [area, best] = [t, valid[k]];
    }
    out.push(best);
    a = best;
  }
  out.push(valid[valid.length - 1]);
  return out;
}

/**
 * Min-max decimation: the points are split into `threshold / 2` buckets in order, and each keeps
 * its lowest and its highest point (in their order), so every peak and every dip stays. The
 * first and the last point stay. Points whose `y` is not a number are skipped.
 */
export function minMaxIndices(values: readonly number[], threshold: number): number[] {
  const valid = values.flatMap((v, i) => (Number.isFinite(v) ? [i] : []));
  const buckets = Math.floor(threshold / 2);
  if (buckets < 2 || valid.length <= threshold) return valid;
  const out = new Set<number>([valid[0]]);
  const size = valid.length / buckets;
  for (let b = 0; b < buckets; b++) {
    const from = Math.floor(b * size);
    const to = Math.min(Math.floor((b + 1) * size), valid.length);
    let lo = valid[from];
    let hi = valid[from];
    for (let k = from; k < to; k++) {
      const i = valid[k];
      if (values[i] < values[lo]) lo = i;
      if (values[i] > values[hi]) hi = i;
    }
    out.add(Math.min(lo, hi));
    out.add(Math.max(lo, hi));
  }
  out.add(valid[valid.length - 1]);
  return [...out].sort((x, y) => x - y);
}
