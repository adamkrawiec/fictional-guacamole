import type { Logger } from "pino";
import { cronSchedule } from "../../scheduler/cron-schedule";
import type { Schedule } from "../../scheduler/schedule";
import { sweepTodoDueTomorrow } from "./todo-due-tomorrow-sweep";

export const TODO_DUE_TOMORROW_PATTERN = "0 6 * * *";

export function TodoDueTomorrowSchedule(timezone: string, logger: Logger): Schedule {
  return cronSchedule({
    name: "todo-due-tomorrow",
    pattern: TODO_DUE_TOMORROW_PATTERN,
    timezone,
    runOnStart: true,
    logger,
    handler: async () => {
      await sweepTodoDueTomorrow(timezone, logger);
    },
  });
}
