import { describe, expect, it, vi } from "vitest";
import { logger } from "../logger";
import { runScheduler } from "./run-scheduler";
import type { Schedule } from "./schedule";

function fakeSchedule(name: string) {
  const schedule = { name, start: vi.fn(), stop: vi.fn(async () => {}) };
  return schedule satisfies Schedule;
}

describe("runScheduler", () => {
  it("starts every schedule", async () => {
    const schedules = [fakeSchedule("a"), fakeSchedule("b")];

    const stop = runScheduler(schedules, logger);

    expect(schedules[0].start).toHaveBeenCalledOnce();
    expect(schedules[1].start).toHaveBeenCalledOnce();
    await stop();
  });

  it("stops every schedule and waits for them", async () => {
    let finished = false;
    const slow = fakeSchedule("slow");
    slow.stop.mockImplementation(async () => {
      await new Promise((resolve) => setTimeout(resolve, 10));
      finished = true;
    });

    const stop = runScheduler([slow, fakeSchedule("fast")], logger);
    await stop();

    expect(slow.stop).toHaveBeenCalledOnce();
    expect(finished).toBe(true);
  });

  it("keeps the process alive with no schedules until stopped", async () => {
    const setIntervalSpy = vi.spyOn(globalThis, "setInterval");
    const clearIntervalSpy = vi.spyOn(globalThis, "clearInterval");

    const stop = runScheduler([], logger);
    const keepAlive = setIntervalSpy.mock.results[0].value;
    await stop();

    expect(clearIntervalSpy).toHaveBeenCalledWith(keepAlive);
    setIntervalSpy.mockRestore();
    clearIntervalSpy.mockRestore();
  });
});
