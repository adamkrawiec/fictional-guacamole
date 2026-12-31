export function schedulerTimezone(): string {
  return process.env.SCHEDULER_TIMEZONE || "UTC";
}
