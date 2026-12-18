import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { logger } from "../logger";
import { cronJob } from "./cron-job";

const everySecond = "* * * * * *";

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2099-06-01T08:00:00.500Z"));
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("cronJob", () => {
  it("runs the handler on the schedule once started", async () => {
    const handler = vi.fn(async () => {});
    const job = cronJob({ name: "tick", pattern: everySecond, handler, logger });

    await vi.advanceTimersByTimeAsync(2000);
    expect(handler).not.toHaveBeenCalled();

    job.start();
    await vi.advanceTimersByTimeAsync(2000);
    expect(handler).toHaveBeenCalledTimes(2);

    await job.stop();
  });

  it("logs a failing run and keeps running on the next tick", async () => {
    const error = vi.spyOn(logger, "error");
    const handler = vi
      .fn<() => Promise<void>>()
      .mockRejectedValueOnce(new Error("boom"))
      .mockResolvedValue();
    const job = cronJob({ name: "flaky", pattern: everySecond, handler, logger });

    job.start();
    await vi.advanceTimersByTimeAsync(2000);

    expect(handler).toHaveBeenCalledTimes(2);
    expect(error).toHaveBeenCalledWith(
      expect.objectContaining({ job: "flaky", err: expect.any(Error) }),
      "job failed",
    );
    await job.stop();
  });

  it("does not start a run while the previous one is still going", async () => {
    let finish = () => {};
    const handler = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          finish = resolve;
        }),
    );
    const job = cronJob({ name: "slow", pattern: everySecond, handler, logger });

    job.start();
    await vi.advanceTimersByTimeAsync(3000);
    expect(handler).toHaveBeenCalledTimes(1);

    finish();
    await job.stop();
  });

  it("waits for a running handler when stopped, then stops scheduling", async () => {
    let finished = false;
    let finish = () => {};
    const handler = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          finish = () => {
            finished = true;
            resolve();
          };
        }),
    );
    const job = cronJob({ name: "slow", pattern: everySecond, handler, logger });

    job.start();
    await vi.advanceTimersByTimeAsync(1000);
    const stopped = job.stop();
    finish();
    await stopped;

    expect(finished).toBe(true);
    await vi.advanceTimersByTimeAsync(3000);
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it("runs once right away with runOnStart, then on the schedule", async () => {
    const handler = vi.fn(async () => {});
    const job = cronJob({ name: "eager", pattern: everySecond, handler, logger, runOnStart: true });

    job.start();
    await vi.advanceTimersByTimeAsync(0);
    expect(handler).toHaveBeenCalledOnce();

    await vi.advanceTimersByTimeAsync(1000);
    expect(handler).toHaveBeenCalledTimes(2);
    await job.stop();
  });

  it("skips a tick while the start-up run is still going", async () => {
    let finish = () => {};
    const handler = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          finish = resolve;
        }),
    );
    const job = cronJob({ name: "eager", pattern: everySecond, handler, logger, runOnStart: true });

    job.start();
    await vi.advanceTimersByTimeAsync(3000);
    expect(handler).toHaveBeenCalledOnce();

    finish();
    await job.stop();
  });

  it("uses the given time zone", async () => {
    const handler = vi.fn(async () => {});
    vi.setSystemTime(new Date("2099-06-01T05:59:59.500Z"));
    const job = cronJob({
      name: "eight-am-warsaw",
      pattern: "0 0 8 * * *",
      handler,
      logger,
      timezone: "Europe/Warsaw",
    });

    job.start();
    await vi.advanceTimersByTimeAsync(1000);

    expect(handler).toHaveBeenCalledOnce();
    await job.stop();
  });
});
