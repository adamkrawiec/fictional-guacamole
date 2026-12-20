import { afterEach, describe, expect, it, vi } from "vitest";
import { logger } from "../logger";
import { TodoStartsTodaySchedule } from "../todos/schedules/todo-starts-today.schedule";
import { schedules } from "./schedules";

vi.mock("../todos/schedules/todo-starts-today.schedule", () => ({
  TodoStartsTodaySchedule: vi.fn((_timezone: string) => ({
    name: "todo-starts",
    start: vi.fn(),
    stop: vi.fn(async () => {}),
  })),
}));

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("schedules", () => {
  it("includes the todo starts today schedule", () => {
    expect(schedules(logger).map((schedule) => schedule.name)).toEqual(["todo-starts"]);
  });

  it("passes the scheduler time zone and logger to the schedule", () => {
    vi.stubEnv("SCHEDULER_TIMEZONE", "Europe/Warsaw");

    schedules(logger);

    expect(TodoStartsTodaySchedule).toHaveBeenLastCalledWith("Europe/Warsaw", logger);
  });
});
