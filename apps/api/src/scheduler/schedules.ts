import type { Logger } from "pino";
import { TodoDueTomorrowSchedule } from "../todos/schedules/todo-due-tomorrow.schedule";
import { TodoStartsTodaySchedule } from "../todos/schedules/todo-starts-today.schedule";
import type { Schedule } from "./schedule";
import { schedulerTimezone } from "./scheduler-timezone";

export function schedules(logger: Logger): Schedule[] {
  const timezone = schedulerTimezone();

  return [TodoStartsTodaySchedule(timezone, logger), TodoDueTomorrowSchedule(timezone, logger)];
}
