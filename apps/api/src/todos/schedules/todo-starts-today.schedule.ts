import type { Logger } from "pino";
import { cronSchedule } from "../../scheduler/cron-schedule";
import type { Schedule } from "../../scheduler/schedule";
import { sweepTodoStarts } from "./todo-starts-sweep";

export const TODO_STARTS_TODAY_PATTERN = "0 6 * * *";

export function TodoStartsTodaySchedule(timezone: string, logger: Logger): Schedule {
  return cronSchedule({
    name: "todo-starts",
    pattern: TODO_STARTS_TODAY_PATTERN,
    timezone,
    runOnStart: true,
    logger,
    handler: async () => {
      await sweepTodoStarts(new Date(), timezone, logger);
    },
  });
}
