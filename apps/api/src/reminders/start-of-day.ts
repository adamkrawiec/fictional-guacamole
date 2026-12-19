import { tz } from "@date-fns/tz";
import { startOfDay as startOfDayIn } from "date-fns";

export function startOfDay(now: Date, timezone: string): Date {
  return new Date(startOfDayIn(now, { in: tz(timezone) }).getTime());
}
