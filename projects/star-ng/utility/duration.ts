/**
 * Text of a duration for `star-stopwatch` and `star-timer`: `mm:ss`, `h:mm:ss` from one hour (or
 * always with `hours`), with hundredths (`mm:ss.cc`) when asked. Digits follow the locale.
 */
export function formatStarDuration(
  ms: number,
  options: { hundredths?: boolean; hours?: boolean; locale?: string } = {},
): string {
  const total = Math.max(0, Math.floor(ms));
  const hours = Math.floor(total / 3_600_000);
  const minutes = Math.floor(total / 60_000) % 60;
  const seconds = Math.floor(total / 1000) % 60;
  const two = new Intl.NumberFormat(options.locale, {
    minimumIntegerDigits: 2,
    useGrouping: false,
  });
  const one = new Intl.NumberFormat(options.locale, { useGrouping: false });
  let text = `${two.format(minutes)}:${two.format(seconds)}`;
  if (hours > 0 || options.hours) text = `${one.format(hours)}:${text}`;
  if (options.hundredths) text += `.${two.format(Math.floor(total / 10) % 100)}`;
  return text;
}
