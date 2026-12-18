import type { Logger } from "pino";
import { sweepTodoStarts } from "../reminders/todo-starts-sweep";
import { cronJob } from "./cron-job";
import type { ScheduledJob } from "./scheduled-job";
import { schedulerTimezone } from "./scheduler-timezone";

export const TODO_STARTS_PATTERN = "*/15 * * * *";

export function scheduledJobs(logger: Logger): ScheduledJob[] {
  const timezone = schedulerTimezone();

  return [
    cronJob({
      name: "todo-starts",
      pattern: TODO_STARTS_PATTERN,
      timezone,
      runOnStart: true,
      logger,
      handler: async () => {
        await sweepTodoStarts(new Date(), timezone, logger);
      },
    }),
  ];
}
