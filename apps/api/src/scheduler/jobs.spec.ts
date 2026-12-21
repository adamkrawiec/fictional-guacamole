import { afterEach, describe, expect, it, vi } from "vitest";
import { logger } from "../logger";
import { TodoStartingTodayCronJob } from "../todos/todo-starting-today.cron-job";
import { scheduledJobs } from "./jobs";

vi.mock("../todos/todo-starting-today.cron-job", () => ({
  TodoStartingTodayCronJob: vi.fn((_timezone: string) => ({
    name: "todo-starts",
    start: vi.fn(),
    stop: vi.fn(async () => {}),
  })),
}));

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("scheduledJobs", () => {
  it("schedules the todo starting today job", () => {
    expect(scheduledJobs(logger).map((job) => job.name)).toEqual(["todo-starts"]);
  });

  it("passes the scheduler time zone and logger to the job", () => {
    vi.stubEnv("SCHEDULER_TIMEZONE", "Europe/Warsaw");

    scheduledJobs(logger);

    expect(TodoStartingTodayCronJob).toHaveBeenLastCalledWith("Europe/Warsaw", logger);
  });
});
