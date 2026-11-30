import { addDays, startOfDay } from './date-utils';

/** A day that a keyboard shortcut of the date picker sets, relative to today. */
export type StarDateShortcut = 'yesterday' | 'today' | 'tomorrow';

/**
 * Keys of the date shortcuts: each key (one character, any case) names the day it sets. Keys are
 * matched without regard to case, so `p` also matches `P`.
 */
export type StarDateShortcuts = Readonly<Record<string, StarDateShortcut>>;

/**
 * The default keys of the date shortcuts: `P` yesterday, `T` today and `N` tomorrow. Spread it to
 * add a key: `{ ...STAR_DATE_SHORTCUTS, y: 'yesterday' }`.
 */
export const STAR_DATE_SHORTCUTS: StarDateShortcuts = Object.freeze({
  p: 'yesterday',
  t: 'today',
  n: 'tomorrow',
});

/** The shortcuts in the order of the day, with the days from today. */
export const STAR_DATE_SHORTCUT_OFFSETS: Readonly<Record<StarDateShortcut, number>> = {
  yesterday: -1,
  today: 0,
  tomorrow: 1,
};

/**
 * The keys of a `shortcuts` setting as a map from the lower-case key to its day, or `null` when
 * the setting is `false` or has no usable key. A key that is not one character, or that names
 * another day than the three, is ignored.
 */
export function starShortcutKeys(
  setting: StarDateShortcuts | false | null | undefined,
): ReadonlyMap<string, StarDateShortcut> | null {
  if (!setting) return null;
  const keys = new Map<string, StarDateShortcut>();
  for (const [key, day] of Object.entries(setting)) {
    if ([...key].length !== 1 || !Object.hasOwn(STAR_DATE_SHORTCUT_OFFSETS, day)) continue;
    keys.set(key.toLowerCase(), day);
  }
  return keys.size ? keys : null;
}

/** The calendar day of a shortcut, as a local date at midnight. */
export function starShortcutDate(day: StarDateShortcut, now: Date = new Date()): Date {
  return addDays(startOfDay(now), STAR_DATE_SHORTCUT_OFFSETS[day]);
}
