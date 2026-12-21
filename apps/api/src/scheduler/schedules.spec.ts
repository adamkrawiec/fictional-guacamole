import { afterEach, describe, expect, it, vi } from "vitest";
import { logger } from "../logger";
import { TodoDueTomorrowSchedule } from "../todos/schedules/todo-due-tomorrow.schedule";
import { TodoStartsTodaySchedule } from "../todos/schedules/todo-starts-today.schedule";
import { schedules } from "./schedules";

const fakeSchedule = (name: string) => ({ name, start: vi.fn(), stop: vi.fn(async () => {}) });

vi.mock("../todos/schedules/todo-starts-today.schedule", () => ({
  TodoStartsTodaySchedule: vi.fn((_timezone: string) => fakeSchedule("todo-starts")),
}));

vi.mock("../todos/schedules/todo-due-tomorrow.schedule", () => ({
  TodoDueTomorrowSchedule: vi.fn((_timezone: string) => fakeSchedule("todo-due-tomorrow")),
}));

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("schedules", () => {
  it("includes the todo starts today and due tomorrow schedules", () => {
    expect(schedules(logger).map((schedule) => schedule.name)).toEqual([
      "todo-starts",
      "todo-due-tomorrow",
    ]);
  });

  it("passes the scheduler time zone and logger to each schedule", () => {
    vi.stubEnv("SCHEDULER_TIMEZONE", "Europe/Warsaw");

    schedules(logger);

    expect(TodoStartsTodaySchedule).toHaveBeenLastCalledWith("Europe/Warsaw", logger);
    expect(TodoDueTomorrowSchedule).toHaveBeenLastCalledWith("Europe/Warsaw", logger);
  });
});
