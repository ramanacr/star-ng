import {
  areaRadius,
  axisAngles,
  boundedScale,
  circlePath,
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
  niceTicks,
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
  STAR_CHART_MARKERS,
  tickDecimals,
  toFinite,
  truncateLabel,
} from './chart-geometry';

const close = (value: number, expected: number, digits = 6) =>
  expect(value).toBeCloseTo(expected, digits);

describe('toFinite', () => {
  it('keeps finite numbers and turns everything else into the fallback', () => {
    expect(toFinite(4.5)).toBe(4.5);
    expect(toFinite(-3)).toBe(-3);
    for (const bad of [NaN, null, undefined, Infinity, -Infinity, '7', {}, []]) {
      expect(toFinite(bad)).toBe(0);
    }
    expect(toFinite(NaN, 9)).toBe(9);
  });

  it('clamps very large values so later sums stay finite', () => {
    expect(toFinite(1e308)).toBe(1e300);
    expect(toFinite(-1e308)).toBe(-1e300);
  });
});

describe('niceScale', () => {
  it('gives round ends and 3 to 6 ticks that contain the range', () => {
    expect(niceScale(0, 210, { includeZero: true }).ticks).toEqual([0, 100, 200, 300]);
    expect(niceScale(0, 190, { includeZero: true }).ticks).toEqual([0, 50, 100, 150, 200]);
    expect(niceScale(0, 100).ticks).toEqual([0, 25, 50, 75, 100]);
    expect(niceScale(0, 10).ticks).toEqual([0, 2.5, 5, 7.5, 10]);
    expect(niceScale(0, 7).ticks).toEqual([0, 2, 4, 6, 8]);
  });

  it('handles all zeros and a range of one value', () => {
    expect(niceScale(0, 0).ticks).toEqual([0, 0.25, 0.5, 0.75, 1]);
    const one = niceScale(5, 5);
    expect(one.min).toBeLessThan(5);
    expect(one.max).toBeGreaterThan(5);
    expect(one.ticks.length).toBeGreaterThanOrEqual(3);
    const zeroIncluded = niceScale(5, 5, { includeZero: true });
    expect(zeroIncluded.min).toBe(0);
    expect(zeroIncluded.max).toBeGreaterThanOrEqual(5);
  });

  it('does not force 0 into the range unless asked', () => {
    const scale = niceScale(1000, 1040);
    expect(scale.min).toBeGreaterThan(900);
    expect(scale.ticks[0]).toBeLessThanOrEqual(1000);
    expect(scale.ticks.at(-1)).toBeGreaterThanOrEqual(1040);
    expect(niceScale(1000, 1040, { includeZero: true }).min).toBe(0);
  });

  it('handles negative ranges and ranges that cross 0', () => {
    const negative = niceScale(-90, -10);
    expect(negative.min).toBeLessThanOrEqual(-90);
    expect(negative.max).toBeGreaterThanOrEqual(-10);
    const cross = niceScale(-30, 100, { includeZero: true });
    expect(cross.ticks).toContain(0);
    expect(cross.min).toBeLessThanOrEqual(-30);
    expect(cross.max).toBeGreaterThanOrEqual(100);
    expect(niceScale(-5, -1, { includeZero: true }).max).toBe(0);
  });

  it('swaps a reversed range', () => {
    expect(niceScale(100, 0).ticks).toEqual(niceScale(0, 100).ticks);
  });

  it('treats NaN, null and Infinity as 0', () => {
    expect(niceScale(NaN, NaN).ticks).toEqual(niceScale(0, 0).ticks);
    expect(niceScale(null as unknown as number, 8).ticks).toEqual(niceScale(0, 8).ticks);
    expect(niceScale(0, Infinity).ticks.every(Number.isFinite)).toBe(true);
  });

  it('works with very large and very small values', () => {
    const big = niceScale(0, 4.2e15, { includeZero: true });
    expect(big.ticks.at(-1)).toBeGreaterThanOrEqual(4.2e15);
    expect(big.ticks.length).toBeLessThanOrEqual(7);
    const huge = niceScale(-1e308, 1e308);
    expect(huge.ticks.every(Number.isFinite)).toBe(true);
    const small = niceScale(0, 0.00042, { includeZero: true });
    expect(small.ticks.at(-1)).toBeCloseTo(0.0006, 10);
    expect(small.ticks[1]).toBeCloseTo(0.0002, 10);
  });

  it('always returns ascending ticks that start at min and end at max', () => {
    for (const [lo, hi] of [
      [0, 1],
      [-7, 3],
      [12, 12.5],
      [0, 99999],
      [-0.3, 0.2],
    ]) {
      const scale = niceScale(lo, hi);
      expect(scale.ticks[0]).toBe(scale.min);
      expect(scale.ticks.at(-1)).toBe(scale.max);
      for (let i = 1; i < scale.ticks.length; i++) {
        expect(scale.ticks[i]).toBeGreaterThan(scale.ticks[i - 1]);
      }
      expect(scale.min).toBeLessThanOrEqual(lo);
      expect(scale.max).toBeGreaterThanOrEqual(hi);
    }
  });
});

describe('niceTicks', () => {
  it('keeps the ticks of a chart of non-negative values', () => {
    expect(niceTicks(0)).toEqual([0, 0.25, 0.5, 0.75, 1]);
    expect(niceTicks(-4)).toEqual(niceTicks(0));
    expect(niceTicks(210)).toEqual([0, 100, 200, 300]);
    expect(niceTicks(190)).toEqual([0, 50, 100, 150, 200]);
  });
});

describe('scalePosition and tickDecimals', () => {
  it('maps a value linearly and survives an empty scale', () => {
    const scale = niceScale(0, 100);
    expect(scalePosition(0, scale, 200, 0)).toBe(200);
    expect(scalePosition(100, scale, 200, 0)).toBe(0);
    expect(scalePosition(50, scale, 200, 0)).toBe(100);
    expect(scalePosition(NaN, scale, 200, 0)).toBe(200);
    expect(scalePosition(5, { min: 1, max: 1, step: 0, ticks: [1] }, 3, 9)).toBe(3);
  });

  it('finds the decimals that show every tick exactly', () => {
    expect(tickDecimals([0, 50, 100])).toBe(0);
    expect(tickDecimals([0, 2.5, 5])).toBe(1);
    expect(tickDecimals([0, 0.25, 0.5])).toBe(2);
    expect(tickDecimals([0, 0.000125])).toBe(6);
    expect(tickDecimals([0])).toBe(0);
  });
});

describe('stackColumns', () => {
  it('stacks series in order from the baseline and sums the column', () => {
    const [jan, feb] = stackColumns(
      [
        [10, 20],
        [5, 0],
        [1, 4],
      ],
      2,
    );
    expect(jan.segments.map((s) => [s.start, s.end])).toEqual([
      [0, 10],
      [10, 15],
      [15, 16],
    ]);
    expect(jan.total).toBe(16);
    expect(feb.segments.map((s) => [s.start, s.end])).toEqual([
      [0, 20],
      [20, 20],
      [20, 24],
    ]);
    expect(stackExtent([jan, feb])).toEqual({ min: 0, max: 24 });
  });

  it('stacks negative values below the baseline, away from the positive stack', () => {
    const [column] = stackColumns([[10], [-4], [5], [-2]], 1);
    expect(column.segments.map((s) => [s.start, s.end])).toEqual([
      [0, 10],
      [0, -4],
      [10, 15],
      [-4, -6],
    ]);
    expect(column.positive).toBe(15);
    expect(column.negative).toBe(-6);
    expect(column.total).toBe(9);
    expect(stackExtent([column])).toEqual({ min: -6, max: 15 });
  });

  it('reads NaN, null and missing cells as 0', () => {
    const [column] = stackColumns([[NaN], [null], [undefined], [7], []], 1);
    expect(column.segments.map((s) => s.value)).toEqual([0, 0, 0, 7, 0]);
    expect(column.total).toBe(7);
    expect(column.segments.every((s) => Number.isFinite(s.end))).toBe(true);
  });

  it('scales every column to 100 in percent mode', () => {
    const [a, b] = stackColumns(
      [
        [30, 0],
        [10, 0],
        [60, 0],
      ],
      2,
      true,
    );
    expect(a.segments.map((s) => [s.start, s.end])).toEqual([
      [0, 30],
      [30, 40],
      [40, 100],
    ]);
    // A column of all zeros has no height.
    expect(b.segments.every((s) => s.start === 0 && s.end === 0)).toBe(true);
    // The real value stays in the segment.
    expect(a.segments[0].value).toBe(30);
  });

  it('scales a column with mixed signs by the sum of its absolute values', () => {
    const [column] = stackColumns([[30], [-10]], 1, true);
    close(column.segments[0].end, 75);
    close(column.segments[1].end, -25);
    expect(stackExtent([column])).toEqual({ min: -25, max: 75 });
  });

  it('handles no series, no categories and one category', () => {
    expect(stackColumns([], 3)).toHaveLength(3);
    expect(stackColumns([[1, 2]], 0)).toEqual([]);
    expect(stackColumns([[1, 2]], -1)).toEqual([]);
    expect(stackColumns([[5]], 1)[0].total).toBe(5);
    expect(stackExtent([])).toEqual({ min: 0, max: 0 });
  });

  it('keeps very large values finite', () => {
    const [column] = stackColumns([[1e308], [1e308]], 1);
    expect(Number.isFinite(column.total)).toBe(true);
  });
});

describe('angles and radii', () => {
  it('spaces axes evenly, clockwise from the top', () => {
    const four = axisAngles(4);
    expect(four).toHaveLength(4);
    close(four[0], -Math.PI / 2);
    close(four[1], 0);
    close(four[2], Math.PI / 2);
    close(four[3], Math.PI);
    expect(axisAngles(0)).toEqual([]);
    expect(axisAngles(-2)).toEqual([]);
    expect(axisAngles(1)).toEqual([-Math.PI / 2]);
  });

  it('converts polar coordinates, with y pointing down', () => {
    const top = polarPoint(10, -Math.PI / 2);
    close(top.x, 0);
    close(top.y, -10);
    const right = polarPoint(10, 0, 5, 7);
    close(right.x, 15);
    close(right.y, 7);
  });

  it('gives a radar radius that is linear in the value', () => {
    const scale = niceScale(0, 100, { includeZero: true });
    expect(linearRadius(0, scale, 80)).toBe(0);
    expect(linearRadius(50, scale, 80)).toBe(40);
    expect(linearRadius(100, scale, 80)).toBe(80);
    expect(linearRadius(500, scale, 80)).toBe(80);
    expect(linearRadius(NaN, scale, 80)).toBe(0);
    expect(linearRadius(5, { min: 0, max: 0, step: 0, ticks: [0] }, 80)).toBe(0);
  });

  it('puts 0 at the center of a radar scale that has negative values', () => {
    const scale = niceScale(-50, 50);
    expect(linearRadius(-50, scale, 80)).toBe(0);
    expect(linearRadius(0, scale, 80)).toBe(40);
  });

  it('gives a polar area radius that makes the area proportional to the value', () => {
    const r1 = areaRadius(25, 100, 100);
    const r2 = areaRadius(100, 100, 100);
    expect(r2).toBe(100);
    close(r1, 50);
    // Area is radius squared: 4 times the value is 4 times the area.
    close((r2 * r2) / (r1 * r1), 4);
  });

  it('gives polar area radius 0 for 0, negative, missing and a zero maximum', () => {
    expect(areaRadius(0, 100, 100)).toBe(0);
    expect(areaRadius(-5, 100, 100)).toBe(0);
    expect(areaRadius(NaN, 100, 100)).toBe(0);
    expect(areaRadius(5, 0, 100)).toBe(0);
    expect(areaRadius(500, 100, 100)).toBe(100);
  });
});

describe('polarSectors', () => {
  it('gives every category the same angle, centered on its axis', () => {
    const sectors = polarSectors([10, 20, 30, 40], 40, 100);
    expect(sectors).toHaveLength(4);
    for (const sector of sectors) {
      close(sector.end - sector.start, Math.PI / 2);
      close((sector.start + sector.end) / 2, sector.mid);
    }
    close(sectors[0].mid, -Math.PI / 2);
    close(sectors[3].end - sectors[0].start, Math.PI * 2);
    close(sectors[3].radius, 100);
  });

  it('reads negative and missing values as 0', () => {
    const sectors = polarSectors([-5, NaN, null, 4], 4, 50);
    expect(sectors.map((s) => s.value)).toEqual([0, 0, 0, 4]);
    expect(sectors.map((s) => s.radius)).toEqual([0, 0, 0, 50]);
  });

  it('handles no category and one category', () => {
    expect(polarSectors([], 10, 50)).toEqual([]);
    const [only] = polarSectors([3], 3, 50);
    close(only.end - only.start, Math.PI * 2);
  });
});

describe('paths', () => {
  it('builds a closed polygon', () => {
    expect(
      polygonPath([
        { x: 0, y: -10 },
        { x: 10.123, y: 5 },
        { x: -10, y: 5 },
      ]),
    ).toBe('M0,-10L10.12,5L-10,5Z');
    expect(polygonPath([])).toBe('');
  });

  it('builds radar rings as polygons, or circles with fewer than 3 axes', () => {
    expect(ringPath(axisAngles(4), 10).match(/L/g)).toHaveLength(3);
    expect(ringPath(axisAngles(2), 10)).toBe(circlePath(10));
    expect(ringPath(axisAngles(1), 10)).toBe(circlePath(10));
    expect(ringPath(axisAngles(5), 0)).toBe('');
    expect(circlePath(0)).toBe('');
  });

  it('builds a sector as a wedge or a ring segment', () => {
    const wedge = sectorPath(0, 10, -Math.PI / 2, 0);
    expect(wedge).toBe('M0,0L0,-10A10,10 0 0 1 10,0Z');
    const ring = sectorPath(5, 10, -Math.PI / 2, 0);
    expect(ring).toBe('M0,-10A10,10 0 0 1 10,0L5,0A5,5 0 0 0 0,-5Z');
    expect(sectorPath(0, 10, 0, Math.PI * 1.5)).toContain(' 1 1 ');
  });

  it('builds a full turn as a disc and gives no path without area', () => {
    expect(sectorPath(0, 10, -Math.PI / 2, (3 * Math.PI) / 2)).toMatch(/^M0,-10A10,10 0 1 1/);
    expect(sectorPath(0, 0, 0, 1)).toBe('');
    expect(sectorPath(0, 10, 1, 1)).toBe('');
    expect(sectorPath(0, 10, 2, 1)).toBe('');
    expect(sectorPath(10, 10, 0, 1)).toBe('');
  });
});

describe('truncateLabel', () => {
  it('keeps short labels and cuts long ones with an ellipsis', () => {
    expect(truncateLabel('Mon', 10)).toBe('Mon');
    expect(truncateLabel('Battery life under load', 10)).toBe('Battery l…');
    expect(truncateLabel('Battery life under load', 10)).toHaveLength(10);
    expect(truncateLabel('exactly ten', 11)).toBe('exactly ten');
  });

  it('removes a space before the ellipsis', () => {
    expect(truncateLabel('Long name', 5)).toBe('Long…');
  });

  it('handles tiny limits, missing labels and characters beyond the BMP', () => {
    expect(truncateLabel('abc', 1)).toBe('…');
    expect(truncateLabel('abc', 0)).toBe('');
    expect(truncateLabel(null, 5)).toBe('');
    expect(truncateLabel('\u{1F600}\u{1F600}\u{1F600}', 2)).toBe('\u{1F600}…');
  });
});

describe('label placement', () => {
  it('anchors labels by the side of the center they are on', () => {
    expect(labelAnchor(0)).toBe('start');
    expect(labelAnchor(Math.PI)).toBe('end');
    expect(labelAnchor(-Math.PI / 2)).toBe('middle');
    expect(labelAnchor(Math.PI / 2)).toBe('middle');
  });

  it('moves labels above the center up and labels below it down', () => {
    expect(labelOffset(-Math.PI / 2)).toBe('0');
    expect(labelOffset(Math.PI / 2)).toBe('0.9em');
    expect(labelOffset(0)).toBe('0.35em');
  });
});

describe('scatter helpers', () => {
  it('drops points with a missing or not finite coordinate and keeps the source index', () => {
    expect(
      cleanPoints([
        { x: 1, y: 2 },
        { x: NaN, y: 3 },
        { x: 4, y: null },
        null,
        undefined,
        { x: Infinity, y: 1 },
        { x: '5', y: 5 },
        { x: -3, y: 0 },
      ]),
    ).toEqual([
      { x: 1, y: 2, index: 0 },
      { x: -3, y: 0, index: 7 },
    ]);
    expect(cleanPoints([])).toEqual([]);
  });

  it('gives each axis its own nice scale', () => {
    const { x, y } = scatterScales([
      { x: 0.8, y: 1200 },
      { x: 3.1, y: 4800 },
    ]);
    expect(x.min).toBeLessThanOrEqual(0.8);
    expect(x.max).toBeGreaterThanOrEqual(3.1);
    expect(y.min).toBeLessThanOrEqual(1200);
    expect(y.max).toBeGreaterThanOrEqual(4800);
    expect(x.step).toBeLessThan(y.step);
  });

  it('handles no point and one point', () => {
    const empty = scatterScales([]);
    expect(empty.x.ticks).toEqual([0, 0.25, 0.5, 0.75, 1]);
    const one = scatterScales([{ x: 12, y: -4 }]);
    expect(one.x.min).toBeLessThan(12);
    expect(one.x.max).toBeGreaterThan(12);
    expect(one.y.min).toBeLessThan(-4);
    expect(one.y.max).toBeGreaterThan(-4);
  });

  it('handles negative and very large coordinates', () => {
    const { x, y } = scatterScales([
      { x: -250, y: 1e12 },
      { x: 250, y: 9e12 },
    ]);
    expect(x.ticks).toContain(0);
    expect(y.max).toBeGreaterThanOrEqual(9e12);
    expect(y.ticks.every(Number.isFinite)).toBe(true);
  });
});

describe('markerPath', () => {
  it('gives 8 different shapes and repeats after that', () => {
    const shapes = Array.from({ length: STAR_CHART_MARKERS }, (_, i) => markerPath(i, 0, 0, 5));
    expect(new Set(shapes).size).toBe(STAR_CHART_MARKERS);
    expect(markerPath(8, 0, 0, 5)).toBe(shapes[0]);
    expect(markerPath(-1, 0, 0, 5)).toBe(shapes[7]);
  });

  it('moves with the center and never produces NaN', () => {
    for (let i = 0; i < STAR_CHART_MARKERS; i++) {
      const path = markerPath(i, 120.5, 40, 5);
      expect(path).not.toContain('NaN');
      expect(path).toMatch(/^M/);
      expect(path).toMatch(/Z$/);
    }
    expect(markerPath(1, 10, 10, 10)).toBe('M1.2,1.2L18.8,1.2L18.8,18.8L1.2,18.8Z');
  });

  it('keeps a zero radius from breaking the path', () => {
    expect(markerPath(3, 5, 5, 0)).not.toContain('NaN');
    expect(markerPath(0, 5, 5, -2)).not.toContain('NaN');
  });
});

describe('boundedScale', () => {
  it('is the nice scale without bounds', () => {
    expect(boundedScale(3, 87, { includeZero: true })).toEqual(
      niceScale(3, 87, { includeZero: true }),
    );
  });

  it('keeps fixed ends and puts round ticks between them', () => {
    const scale = boundedScale(3, 87, { min: 5, max: 95 });
    expect(scale.min).toBe(5);
    expect(scale.max).toBe(95);
    expect(scale.ticks[0]).toBe(5);
    expect(scale.ticks.at(-1)).toBe(95);
    expect(scale.ticks.slice(1, -1)).toEqual([25, 50, 75]);
  });

  it('steps from the lower end and ends on the upper end', () => {
    expect(boundedScale(0, 87, { stepSize: 25, includeZero: true }).ticks).toEqual([
      0, 25, 50, 75, 100,
    ]);
    expect(boundedScale(0, 87, { min: 10, max: 60, stepSize: 20 }).ticks).toEqual([10, 30, 50, 60]);
  });

  it('falls back to round ticks for a step that makes too many', () => {
    const scale = boundedScale(0, 1000, { stepSize: 1 });
    expect(scale.ticks.length).toBeLessThan(10);
    expect(scale.max).toBe(1000);
  });
});

describe('roundedSectorPath', () => {
  const nums = (d: string) => (d.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);
  it('is the plain sector without a corner radius or for a full turn', () => {
    expect(roundedSectorPath(70, 110, 0, 1, 0)).toBe(sectorPath(70, 110, 0, 1));
    expect(roundedSectorPath(70, 110, 0, Math.PI * 2, 6)).toBe(sectorPath(70, 110, 0, Math.PI * 2));
    expect(roundedSectorPath(70, 110, 1, 1, 6)).toBe('');
  });

  it('adds four corner arcs to a ring segment and one tip at the center of a wedge', () => {
    const ring = roundedSectorPath(70, 110, 0, 1, 6);
    expect(ring.match(/A/g)!.length).toBe(6);
    expect(ring.endsWith('Z')).toBe(true);
    const wedge = roundedSectorPath(0, 110, 0, 1, 6);
    expect(wedge.match(/A/g)!.length).toBe(3);
    expect(wedge).toContain('L0,0');
  });

  it('keeps every point inside the outer radius and outside the hole', () => {
    const d = roundedSectorPath(70, 110, 0.3, 2.1, 8);
    const values = nums(d);
    // Points follow each command; check the end points of the arcs and lines.
    const points = d
      .split(/[MAL]/)
      .filter(Boolean)
      .map((part) => {
        const n = nums(part);
        return { x: n[n.length - 2], y: n[n.length - 1] };
      });
    for (const p of points) {
      const r = Math.hypot(p.x, p.y);
      expect(r).toBeLessThanOrEqual(110.01);
      expect(r).toBeGreaterThanOrEqual(69.99);
    }
    expect(values.every(Number.isFinite)).toBe(true);
  });

  it('keeps a gap of one width from the rim to the center', () => {
    const points = (d: string) =>
      d
        .split(/[MALZ]/)
        .filter((part) => part.trim())
        .map((part) => {
          const n = nums(part);
          return { x: n[n.length - 2], y: n[n.length - 1] };
        });
    // A pie wedge from 0 to 1 rad with a gap of 4: its tip leaves the center, on the bisector.
    const wedge = roundedSectorPath(0, 110, 0, 1, 0, 4);
    expect(wedge).not.toContain('L0,0');
    const tip = points(wedge).at(-1)!;
    expect(Math.hypot(tip.x, tip.y)).toBeCloseTo(2 / Math.sin(0.5), 1);
    expect(Math.atan2(tip.y, tip.x)).toBeCloseTo(0.5, 2);
    // A doughnut segment: every corner on the first edge is 2 from the radius at angle 0,
    // at the rim and at the hole alike.
    const ring = points(roundedSectorPath(70, 110, 0, 1, 0, 4));
    expect(ring[0].y).toBeCloseTo(2, 1);
    expect(ring.at(-1)!.y).toBeCloseTo(2, 1);
    // The same gap with rounded corners stays finite, and a thin slice still gets a shape.
    expect(nums(roundedSectorPath(70, 110, 0.3, 2.1, 6, 4)).every(Number.isFinite)).toBe(true);
    const thin = roundedSectorPath(70, 110, 0, 0.02, 6, 4);
    expect(thin).not.toBe('');
    expect(nums(thin).every(Number.isFinite)).toBe(true);
  });

  it('shrinks the corners to fit a thin slice, so the path stays finite', () => {
    const d = roundedSectorPath(70, 110, 0, 0.01, 20);
    expect(nums(d).every(Number.isFinite)).toBe(true);
    const radii = (d.match(/A(-?[\d.]+)/g) ?? []).map((a) => Number(a.slice(1)));
    // The corner radii are smaller than the 20 asked for.
    expect(Math.min(...radii)).toBeLessThan(1);
  });
});

describe('linePath', () => {
  const pts = [
    { x: 0, y: 10 },
    { x: 10, y: 0 },
    { x: 20, y: 5 },
    { x: 30, y: 5 },
  ];
  it('joins points with lines by default and holds values with step', () => {
    expect(linePath(pts)).toBe('M0,10L10,0L20,5L30,5');
    expect(linePath(pts, 'step')).toBe('M0,10H5V0H10H15V5H20H25V5H30');
    expect(linePath([])).toBe('');
  });

  it('draws a monotone curve that never leaves the range of its two points', () => {
    const d = linePath(pts, 'monotone');
    const curves = d.match(/C[^C]+/g)!;
    expect(curves.length).toBe(3);
    curves.forEach((c, i) => {
      const n = (c.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);
      const lo = Math.min(pts[i].y, pts[i + 1].y);
      const hi = Math.max(pts[i].y, pts[i + 1].y);
      // Control points stay within the y range of the segment: no overshoot.
      expect(n[1]).toBeGreaterThanOrEqual(lo - 1e-9);
      expect(n[1]).toBeLessThanOrEqual(hi + 1e-9);
      expect(n[3]).toBeGreaterThanOrEqual(lo - 1e-9);
      expect(n[3]).toBeLessThanOrEqual(hi + 1e-9);
    });
    // A flat segment stays flat.
    expect(curves[2]).toContain(',5 ');
  });
});

describe('logScale, scaleShare and labelTimes', () => {
  it('puts the ends at powers of ten and a tick at each one', () => {
    expect(logScale(3, 900).ticks).toEqual([1, 10, 100, 1000]);
    expect(logScale(3, 40).ticks).toEqual([1, 2, 5, 10, 20, 50, 100]);
    expect(logScale(0, 0)).toEqual(expect.objectContaining({ min: 1, max: 10 }));
  });

  it('keeps given ends that are above 0', () => {
    const scale = logScale(3, 900, { min: 2, max: 500 });
    expect(scale.min).toBe(2);
    expect(scale.max).toBe(500);
    expect(scale.ticks[0]).toBe(2);
    expect(scale.ticks.at(-1)).toBe(500);
  });

  it('thins the ticks of a long log axis', () => {
    expect(logScale(1, 1e20).ticks.length).toBeLessThanOrEqual(12);
  });

  it('gives the share of a value on a linear and a log scale', () => {
    const linear = { min: 0, max: 100, step: 25, ticks: [0, 25, 50, 75, 100] };
    expect(scaleShare(25, linear)).toBe(0.25);
    expect(scaleShare(200, linear)).toBe(1);
    const log = logScale(1, 1000);
    expect(scaleShare(10, log, true)).toBeCloseTo(1 / 3, 9);
    expect(scaleShare(0, log, true)).toBe(0);
    expect(scaleShare(-5, log, true)).toBe(0);
  });

  it('reads dates, or null when a label is not one', () => {
    expect(labelTimes(['2026-01-01', '2026-01-02'])).toEqual([
      Date.UTC(2026, 0, 1),
      Date.UTC(2026, 0, 2),
    ]);
    expect(labelTimes(['2026-01-01', 'soon'])).toBeNull();
    expect(labelTimes([])).toBeNull();
  });
});

describe('lttbIndices', () => {
  const wave = Array.from({ length: 1000 }, (_, i) => ({ x: i, y: Math.sin(i / 20) * 100 }));
  it('keeps every point under the threshold and skips points that are not numbers', () => {
    expect(lttbIndices(wave.slice(0, 10), 20)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(
      lttbIndices(
        [
          { x: 0, y: 1 },
          { x: 1, y: NaN },
          { x: 2, y: 3 },
        ],
        10,
      ),
    ).toEqual([0, 2]);
  });

  it('keeps the threshold, the ends and the peaks, in order', () => {
    const kept = lttbIndices(wave, 100);
    expect(kept.length).toBe(100);
    expect(kept[0]).toBe(0);
    expect(kept.at(-1)).toBe(999);
    expect([...kept].sort((a, b) => a - b)).toEqual(kept);
    // A spike in one bucket is kept.
    const spiky = wave.map((p, i) => (i === 503 ? { x: i, y: 5000 } : p));
    expect(lttbIndices(spiky, 100)).toContain(503);
  });
});

describe('minMaxIndices', () => {
  it('keeps the lowest and highest point of each bucket, and the ends', () => {
    const values = Array.from({ length: 100 }, (_, i) => (i === 37 ? -50 : i === 62 ? 90 : i % 7));
    const kept = minMaxIndices(values, 10);
    expect(kept).toContain(0);
    expect(kept).toContain(99);
    expect(kept).toContain(37);
    expect(kept).toContain(62);
    expect(kept.length).toBeLessThanOrEqual(12);
    expect(minMaxIndices([1, 2, 3], 10)).toEqual([0, 1, 2]);
  });
});
