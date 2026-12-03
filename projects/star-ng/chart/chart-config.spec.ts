import {
  starChartColor,
  starChartLibraryDefaults,
  starMergeChartOptions,
  starPaletteColor,
} from './chart-config';

describe('starMergeChartOptions', () => {
  it('merges objects key by key, later layers win, undefined keeps and null replaces', () => {
    const merged = starMergeChartOptions(
      { arc: { cornerRadius: 4, padAngle: 1 }, maxSlices: 4, palette: ['#111'] },
      undefined,
      { arc: { cornerRadius: 8 }, maxSlices: null, palette: ['#222', '#333'] },
      { arc: { padAngle: undefined }, legend: { show: false } },
    );
    expect(merged).toEqual({
      arc: { cornerRadius: 8, padAngle: 1 },
      maxSlices: null,
      palette: ['#222', '#333'],
      legend: { show: false },
    });
  });

  it('does not change its inputs', () => {
    const base = { arc: { cornerRadius: 4 } };
    starMergeChartOptions(base, { arc: { cornerRadius: 9 } });
    expect(base.arc.cornerRadius).toBe(4);
  });
});

describe('chart colors', () => {
  it('maps status keys to tokens and keeps other colors', () => {
    expect(starChartColor('success')).toBe('var(--star-chart-status-success)');
    expect(starChartColor('#abc')).toBe('#abc');
    expect(starChartColor('var(--brand)')).toBe('var(--brand)');
  });

  it('picks palette colors by position', () => {
    expect(starPaletteColor(undefined, 0)).toBe('var(--star-chart-1)');
    expect(starPaletteColor('categorical', 9)).toBe('var(--star-chart-2)');
    expect(starPaletteColor('status', 1)).toBe('var(--star-chart-status-success)');
    expect(starPaletteColor(['#a', 'info'], 3)).toBe('var(--star-chart-status-info)');
    expect(starPaletteColor('brand', 1, { brand: ['#1', '#2'] })).toBe('#2');
    // An unknown name falls back to the categorical slots.
    expect(starPaletteColor('nope', 2)).toBe('var(--star-chart-3)');
  });

  it('defaults round charts to rounded, separated slices with a detail legend at the end', () => {
    expect(starChartLibraryDefaults('doughnut').arc).toMatchObject({
      cornerRadius: 4,
      padAngle: 1.2,
    });
    expect(starChartLibraryDefaults('pie').legend).toEqual({ position: 'end', display: 'detail' });
    expect(starChartLibraryDefaults('polar-area').arc).toMatchObject({
      cornerRadius: 0,
      padAngle: 0,
    });
    expect(starChartLibraryDefaults('bar').legend).toEqual({ position: 'top', display: 'label' });
  });
});
