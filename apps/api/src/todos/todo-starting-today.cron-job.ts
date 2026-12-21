import type { Logger } from "pino";
import { cronJob } from "../scheduler/cron-job";
import type { ScheduledJob } from "../scheduler/scheduled-job";
import { sweepTodoStarts } from "./scheduled-jobs/todo-starts-sweep";

export const TODO_STARTING_TODAY_PATTERN = "0 6 * * *";

export function TodoStartingTodayCronJob(timezone: string, logger: Logger): ScheduledJob {
  return cronJob({
    name: "todo-starts",
    pattern: TODO_STARTING_TODAY_PATTERN,
    timezone,
    runOnStart: true,
    logger,
    handler: async () => {
      await sweepTodoStarts(new Date(), timezone, logger);
    },
  });
}
