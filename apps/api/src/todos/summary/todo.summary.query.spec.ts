import "../../env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { prisma } from "../../db/prisma";
import type { User } from "../../generated/prisma/client";
import { completionPercentage, todoSummaryQuery } from "./todo.summary.query";

const run = Date.now();

describe("completionPercentage", () => {
  it("rounds down to a whole percent, and is 0 without todos", () => {
    expect(completionPercentage(2, 5)).toBe(40);
    expect(completionPercentage(1, 3)).toBe(33);
    expect(completionPercentage(2, 3)).toBe(66);
    expect(completionPercentage(0, 0)).toBe(0);
  });

  it("only shows 100% when every todo is completed", () => {
    expect(completionPercentage(199, 200)).toBe(99);
    expect(completionPercentage(200, 200)).toBe(100);
    expect(completionPercentage(1, 201)).toBe(0);
  });
});

describe("todoQuery summary", () => {
  const summaryMarker = `summary${run}`;
  const now = new Date("2026-12-07T12:00:00.000Z");
  const past = new Date("2026-12-01T00:00:00.000Z");
  const future = new Date("2099-12-24T00:00:00.000Z");
  let owner: User;
  let other: User;

  beforeAll(async () => {
    owner = await prisma.user.create({
      data: {
        id: `summary-owner-${run}`,
        name: "Owner",
        email: `summary-owner-${run}@example.com`,
      },
    });
    other = await prisma.user.create({
      data: {
        id: `summary-other-${run}`,
        name: "Other",
        email: `summary-other-${run}@example.com`,
      },
    });
    const title = (label: string) => `${summaryMarker} ${label}`;
    await prisma.todo.createMany({
      data: [
        { title: title("done on time"), deadline: future, completedAt: past, userId: owner.id },
        { title: title("done late"), deadline: past, completedAt: now, userId: owner.id },
        { title: title("overdue"), deadline: past, userId: owner.id },
        { title: title("due exactly now"), deadline: now, userId: owner.id },
        { title: title("open"), deadline: future, userId: other.id },
      ],
    });
  });

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { id: { in: [owner.id, other.id] } } });
  });

  it("counts total, completed and overdue todos, with the completion percentage", async () => {
    expect(await todoSummaryQuery({ title: summaryMarker }).summary(now)).toEqual({
      completed: 2,
      overdue: 1,
      total: 5,
      percentage: 40,
    });
  });

  it("applies the same filters as the list", async () => {
    expect(await todoSummaryQuery({ title: `${summaryMarker} done` }).summary(now)).toEqual({
      completed: 2,
      overdue: 0,
      total: 2,
      percentage: 100,
    });
    expect(
      await todoSummaryQuery({ title: summaryMarker, ownerId: other.id }).summary(now),
    ).toEqual({
      completed: 0,
      overdue: 0,
      total: 1,
      percentage: 0,
    });
  });

  it("is all zeros when nothing matches", async () => {
    expect(await todoSummaryQuery({ title: `${summaryMarker}-nothing` }).summary(now)).toEqual({
      completed: 0,
      overdue: 0,
      total: 0,
      percentage: 0,
    });
  });
});
