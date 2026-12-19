import { afterEach, describe, expect, it, vi } from "vitest";
import { logger } from "../logger";
import { sweepTodoStarts } from "./scheduled-jobs/todo-starts-sweep";
import { TodoStartingTodayCronJob } from "./todo-starting-today.cron-job";

vi.mock("./scheduled-jobs/todo-starts-sweep", () => ({
  sweepTodoStarts: vi.fn(async () => ({ found: 0, enqueued: 0 })),
}));

const hour = 60 * 60 * 1000;

afterEach(() => {
  vi.useRealTimers();
});

describe("TodoStartingTodayCronJob", () => {
  it("sweeps at start-up and then daily at 06:00 in the given time zone", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2099-06-01T08:00:00Z"));
    const job = TodoStartingTodayCronJob("Europe/Warsaw", logger);

    job.start();
    await vi.advanceTimersByTimeAsync(0);
    expect(sweepTodoStarts).toHaveBeenCalledTimes(1);
    expect(sweepTodoStarts).toHaveBeenLastCalledWith(expect.any(Date), "Europe/Warsaw", logger);

    await vi.advanceTimersByTimeAsync(19 * hour);
    expect(sweepTodoStarts).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(1 * hour);
    expect(sweepTodoStarts).toHaveBeenCalledTimes(2);
    expect(vi.mocked(sweepTodoStarts).mock.lastCall?.[0]).toEqual(new Date("2099-06-02T04:00:00Z"));

    await vi.advanceTimersByTimeAsync(24 * hour);
    expect(sweepTodoStarts).toHaveBeenCalledTimes(3);
    await job.stop();
  });
});
