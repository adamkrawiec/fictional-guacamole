import { tz } from "@date-fns/tz";
import { addDays, startOfDay as startOfDayIn } from "date-fns";

export function startOfDay(now: Date, timezone: string): Date {
  return new Date(startOfDayIn(now, { in: tz(timezone) }).getTime());
}

export function startOfNextDay(now: Date, timezone: string): Date {
  const inZone = { in: tz(timezone) };
  return new Date(startOfDayIn(addDays(now, 1, inZone), inZone).getTime());
}
