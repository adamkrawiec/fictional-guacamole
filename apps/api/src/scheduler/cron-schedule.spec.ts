import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { logger } from "../logger";
import { cronSchedule } from "./cron-schedule";

const everySecond = "* * * * * *";

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2099-06-01T08:00:00.500Z"));
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("cronSchedule", () => {
  it("runs the handler on the schedule once started", async () => {
    const handler = vi.fn(async () => {});
    const schedule = cronSchedule({ name: "tick", pattern: everySecond, handler, logger });

    await vi.advanceTimersByTimeAsync(2000);
    expect(handler).not.toHaveBeenCalled();

    schedule.start();
    await vi.advanceTimersByTimeAsync(2000);
    expect(handler).toHaveBeenCalledTimes(2);

    await schedule.stop();
  });

  it("logs a failing run and keeps running on the next tick", async () => {
    const error = vi.spyOn(logger, "error");
    const handler = vi
      .fn<() => Promise<void>>()
      .mockRejectedValueOnce(new Error("boom"))
      .mockResolvedValue();
    const schedule = cronSchedule({ name: "flaky", pattern: everySecond, handler, logger });

    schedule.start();
    await vi.advanceTimersByTimeAsync(2000);

    expect(handler).toHaveBeenCalledTimes(2);
    expect(error).toHaveBeenCalledWith(
      expect.objectContaining({ schedule: "flaky", err: expect.any(Error) }),
      "schedule failed",
    );
    await schedule.stop();
  });

  it("does not start a run while the previous one is still going", async () => {
    let finish = () => {};
    const handler = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          finish = resolve;
        }),
    );
    const schedule = cronSchedule({ name: "slow", pattern: everySecond, handler, logger });

    schedule.start();
    await vi.advanceTimersByTimeAsync(3000);
    expect(handler).toHaveBeenCalledTimes(1);

    finish();
    await schedule.stop();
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
    const schedule = cronSchedule({ name: "slow", pattern: everySecond, handler, logger });

    schedule.start();
    await vi.advanceTimersByTimeAsync(1000);
    const stopped = schedule.stop();
    finish();
    await stopped;

    expect(finished).toBe(true);
    await vi.advanceTimersByTimeAsync(3000);
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it("runs once right away with runOnStart, then on the schedule", async () => {
    const handler = vi.fn(async () => {});
    const schedule = cronSchedule({
      name: "eager",
      pattern: everySecond,
      handler,
      logger,
      runOnStart: true,
    });

    schedule.start();
    await vi.advanceTimersByTimeAsync(0);
    expect(handler).toHaveBeenCalledOnce();

    await vi.advanceTimersByTimeAsync(1000);
    expect(handler).toHaveBeenCalledTimes(2);
    await schedule.stop();
  });

  it("skips a tick while the start-up run is still going", async () => {
    let finish = () => {};
    const handler = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          finish = resolve;
        }),
    );
    const schedule = cronSchedule({
      name: "eager",
      pattern: everySecond,
      handler,
      logger,
      runOnStart: true,
    });

    schedule.start();
    await vi.advanceTimersByTimeAsync(3000);
    expect(handler).toHaveBeenCalledOnce();

    finish();
    await schedule.stop();
  });

  it("uses the given time zone", async () => {
    const handler = vi.fn(async () => {});
    vi.setSystemTime(new Date("2099-06-01T05:59:59.500Z"));
    const schedule = cronSchedule({
      name: "eight-am-warsaw",
      pattern: "0 0 8 * * *",
      handler,
      logger,
      timezone: "Europe/Warsaw",
    });

    schedule.start();
    await vi.advanceTimersByTimeAsync(1000);

    expect(handler).toHaveBeenCalledOnce();
    await schedule.stop();
  });
});
