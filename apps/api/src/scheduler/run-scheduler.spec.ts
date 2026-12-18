import { describe, expect, it, vi } from "vitest";
import { logger } from "../logger";
import { runScheduler } from "./run-scheduler";
import type { ScheduledJob } from "./scheduled-job";

function fakeJob(name: string) {
  const job = { name, start: vi.fn(), stop: vi.fn(async () => {}) };
  return job satisfies ScheduledJob;
}

describe("runScheduler", () => {
  it("starts every job", async () => {
    const jobs = [fakeJob("a"), fakeJob("b")];

    const stop = runScheduler(jobs, logger);

    expect(jobs[0].start).toHaveBeenCalledOnce();
    expect(jobs[1].start).toHaveBeenCalledOnce();
    await stop();
  });

  it("stops every job and waits for them", async () => {
    let finished = false;
    const slow = fakeJob("slow");
    slow.stop.mockImplementation(async () => {
      await new Promise((resolve) => setTimeout(resolve, 10));
      finished = true;
    });

    const stop = runScheduler([slow, fakeJob("fast")], logger);
    await stop();

    expect(slow.stop).toHaveBeenCalledOnce();
    expect(finished).toBe(true);
  });

  it("keeps the process alive with no jobs until stopped", async () => {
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
