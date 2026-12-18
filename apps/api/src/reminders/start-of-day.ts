const offsetFormats = new Map<string, Intl.DateTimeFormat>();

const offsetFormat = (timezone: string) => {
  let format = offsetFormats.get(timezone);
  if (!format) {
    format = new Intl.DateTimeFormat("en-US", {
      timeZone: timezone,
      hourCycle: "h23",
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
      second: "numeric",
    });
    offsetFormats.set(timezone, format);
  }
  return format;
};

const wallClock = (time: number, timezone: string) => {
  const parts = Object.fromEntries(
    offsetFormat(timezone)
      .formatToParts(new Date(time))
      .map((part) => [part.type, Number(part.value)]),
  );
  return {
    year: parts.year,
    month: parts.month,
    day: parts.day,
    hour: parts.hour,
    minute: parts.minute,
    second: parts.second,
  };
};

const offsetAt = (time: number, timezone: string) => {
  const { year, month, day, hour, minute, second } = wallClock(time, timezone);
  return Date.UTC(year, month - 1, day, hour, minute, second) - Math.floor(time / 1000) * 1000;
};

export function startOfDay(now: Date, timezone: string): Date {
  const { year, month, day } = wallClock(now.getTime(), timezone);
  const midnight = Date.UTC(year, month - 1, day);
  const guess = midnight - offsetAt(midnight, timezone);
  return new Date(midnight - offsetAt(guess, timezone));
}
