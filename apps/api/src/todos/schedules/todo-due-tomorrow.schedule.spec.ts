import { afterEach, describe, expect, it, vi } from "vitest";
import { logger } from "../../logger";
import { TodoDueTomorrowSchedule } from "./todo-due-tomorrow.schedule";
import { sweepTodoDueTomorrow } from "./todo-due-tomorrow-sweep";

const sweptAt: Date[] = [];

vi.mock("./todo-due-tomorrow-sweep", () => ({
  sweepTodoDueTomorrow: vi.fn(async () => {
    sweptAt.push(new Date());
    return { found: 0, enqueued: 0 };
  }),
}));

const hour = 60 * 60 * 1000;

afterEach(() => {
  vi.useRealTimers();
});

describe("TodoDueTomorrowSchedule", () => {
  it("sweeps at start-up and then daily at 06:00 in the given time zone", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2099-06-01T08:00:00Z"));
    const schedule = TodoDueTomorrowSchedule("Europe/Warsaw", logger);

    schedule.start();
    await vi.advanceTimersByTimeAsync(0);
    expect(sweepTodoDueTomorrow).toHaveBeenCalledTimes(1);
    expect(sweepTodoDueTomorrow).toHaveBeenLastCalledWith("Europe/Warsaw", logger);

    await vi.advanceTimersByTimeAsync(19 * hour);
    expect(sweepTodoDueTomorrow).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(1 * hour);
    expect(sweepTodoDueTomorrow).toHaveBeenCalledTimes(2);
    expect(sweptAt.at(-1)).toEqual(new Date("2099-06-02T04:00:00Z"));

    await vi.advanceTimersByTimeAsync(24 * hour);
    expect(sweepTodoDueTomorrow).toHaveBeenCalledTimes(3);
    await schedule.stop();
  });
});
