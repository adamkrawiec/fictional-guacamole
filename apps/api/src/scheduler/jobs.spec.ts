import { afterEach, describe, expect, it, vi } from "vitest";
import { logger } from "../logger";
import { sweepTodoStarts } from "../reminders/todo-starts-sweep";
import { scheduledJobs } from "./jobs";

vi.mock("../reminders/todo-starts-sweep", () => ({
  sweepTodoStarts: vi.fn(async () => ({ found: 0, enqueued: 0 })),
}));

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

describe("scheduledJobs", () => {
  it("schedules the todo starts sweep", () => {
    expect(scheduledJobs(logger).map((job) => job.name)).toEqual(["todo-starts"]);
  });

  it("sweeps at start-up and every 15 minutes in the scheduler time zone", async () => {
    vi.stubEnv("SCHEDULER_TIMEZONE", "Europe/Warsaw");
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2099-06-01T08:01:00Z"));
    const [job] = scheduledJobs(logger);

    job.start();
    await vi.advanceTimersByTimeAsync(0);
    expect(sweepTodoStarts).toHaveBeenCalledTimes(1);
    expect(sweepTodoStarts).toHaveBeenLastCalledWith(expect.any(Date), "Europe/Warsaw", logger);

    await vi.advanceTimersByTimeAsync(14 * 60 * 1000);
    expect(sweepTodoStarts).toHaveBeenCalledTimes(2);

    await vi.advanceTimersByTimeAsync(15 * 60 * 1000);
    expect(sweepTodoStarts).toHaveBeenCalledTimes(3);
    await job.stop();
  });
});
