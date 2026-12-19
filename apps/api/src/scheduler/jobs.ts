import type { Logger } from "pino";
import { TodoStartingTodayCronJob } from "../todos/todo-starting-today.cron-job";
import type { ScheduledJob } from "./scheduled-job";
import { schedulerTimezone } from "./scheduler-timezone";

export function scheduledJobs(logger: Logger): ScheduledJob[] {
  const timezone = schedulerTimezone();

  return [TodoStartingTodayCronJob(timezone, logger)];
}
