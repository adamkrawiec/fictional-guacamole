import type { Logger } from "pino";
import { TodoStartsTodaySchedule } from "../todos/schedules/todo-starts-today.schedule";
import type { Schedule } from "./schedule";
import { schedulerTimezone } from "./scheduler-timezone";

export function schedules(logger: Logger): Schedule[] {
  const timezone = schedulerTimezone();

  return [TodoStartsTodaySchedule(timezone, logger)];
}
