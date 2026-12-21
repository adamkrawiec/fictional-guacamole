import { describe, expect, it } from "vitest";
import { startOfDay, startOfNextDay } from "./start-of-day";

describe("startOfDay", () => {
  it("returns midnight UTC in UTC", () => {
    expect(startOfDay(new Date("2099-06-01T15:30:00Z"), "UTC")).toEqual(
      new Date("2099-06-01T00:00:00Z"),
    );
  });

  it("returns local midnight in another time zone", () => {
    expect(startOfDay(new Date("2099-06-01T15:30:00Z"), "Europe/Warsaw")).toEqual(
      new Date("2099-05-31T22:00:00Z"),
    );
  });

  it("uses the local date when it differs from the UTC date", () => {
    expect(startOfDay(new Date("2099-06-01T22:30:00Z"), "Europe/Warsaw")).toEqual(
      new Date("2099-06-01T22:00:00Z"),
    );
  });

  it("handles a day that starts in winter time and ends in summer time", () => {
    expect(startOfDay(new Date("2099-03-29T12:00:00Z"), "Europe/Warsaw")).toEqual(
      new Date("2099-03-28T23:00:00Z"),
    );
  });

  it("handles a time zone west of UTC", () => {
    expect(startOfDay(new Date("2099-01-15T03:00:00Z"), "America/New_York")).toEqual(
      new Date("2099-01-14T05:00:00Z"),
    );
  });
});

describe("startOfNextDay", () => {
  it("returns the next midnight in the time zone", () => {
    expect(startOfNextDay(new Date("2099-06-01T15:30:00Z"), "Europe/Warsaw")).toEqual(
      new Date("2099-06-01T22:00:00Z"),
    );
  });

  it("is 23 hours after the start of a day that switches to summer time", () => {
    const now = new Date("2099-03-29T12:00:00Z");

    expect(
      startOfNextDay(now, "Europe/Warsaw").getTime() - startOfDay(now, "Europe/Warsaw").getTime(),
    ).toBe(23 * 60 * 60 * 1000);
  });
});
