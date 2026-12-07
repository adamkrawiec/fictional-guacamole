import "../env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { prisma } from "../db/prisma";
import type { User } from "../generated/prisma/client";
import { completionPercentage, parseTodoFilters, todoQuery } from "./todo.query";

const run = Date.now();
const marker = `zebra${run}`;

describe("parseTodoFilters", () => {
  it("trims the title and leaves out an empty one", () => {
    expect(parseTodoFilters({ title: "  milk  " })).toEqual({ ok: true, value: { title: "milk" } });
    expect(parseTodoFilters({ title: "   " })).toEqual({ ok: true, value: { title: undefined } });
    expect(parseTodoFilters({})).toEqual({ ok: true, value: { title: undefined } });
  });

  it("accepts a long title, but rejects one that isn't a single string", () => {
    expect(parseTodoFilters({ title: "x".repeat(500) })).toEqual({
      ok: true,
      value: { title: "x".repeat(500) },
    });
    expect(parseTodoFilters({ title: ["a", "b"] })).toMatchObject({ ok: false });
  });

  it("ignores other query params, such as pagination", () => {
    expect(parseTodoFilters({ page: "2", title: "a" })).toEqual({
      ok: true,
      value: { title: "a" },
    });
  });
});

describe("todoQuery", () => {
  let owner: User;
  let other: User;

  beforeAll(async () => {
    owner = await prisma.user.create({
      data: { id: `query-owner-${run}`, name: "Owner", email: `query-owner-${run}@example.com` },
    });
    other = await prisma.user.create({
      data: { id: `query-other-${run}`, name: "Other", email: `query-other-${run}@example.com` },
    });
    const deadline = new Date("2099-12-24");
    await prisma.todo.createMany({
      data: [
        { title: `${marker.toUpperCase()} at the start`, deadline, userId: owner.id },
        { title: `In the ${marker} middle`, deadline, userId: owner.id },
        { title: `At the end ${marker}`, deadline, userId: other.id },
        { title: `No match ${run}`, deadline, userId: owner.id },
        { title: `Literal 100%_${run}`, deadline, userId: owner.id },
        { title: `Back\\slash ${run}`, deadline, userId: owner.id },
      ],
    });
  });

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { id: { in: [owner.id, other.id] } } });
  });

  const titles = (todos: { title: string }[]) => todos.map(({ title }) => title);

  it("matches the title case-insensitively, at the start, middle or end", async () => {
    const { todos, totalCount } = await todoQuery({ title: marker }).page({
      page: 1,
      pageSize: 10,
    });

    expect(totalCount).toBe(3);
    expect(titles(todos)).toEqual([
      `${marker.toUpperCase()} at the start`,
      `In the ${marker} middle`,
      `At the end ${marker}`,
    ]);
  });

  it("narrows to one owner's todos", async () => {
    const { todos, totalCount } = await todoQuery({ title: marker, ownerId: owner.id }).page({
      page: 1,
      pageSize: 10,
    });

    expect(totalCount).toBe(2);
    expect(todos.every((todo) => todo.userId === owner.id)).toBe(true);
  });

  it("pages through the matches and counts all of them", async () => {
    const { todos, totalCount } = await todoQuery({ title: marker }).page({ page: 2, pageSize: 2 });

    expect(totalCount).toBe(3);
    expect(titles(todos)).toEqual([`At the end ${marker}`]);
  });

  it("treats % and _ as plain characters, not wildcards", async () => {
    const { totalCount: percent } = await todoQuery({ title: `%_${run}` }).page({
      page: 1,
      pageSize: 10,
    });
    const { totalCount: wildcardOnly } = await todoQuery({ title: `${run}%` }).page({
      page: 1,
      pageSize: 10,
    });

    expect(percent).toBe(1);
    expect(wildcardOnly).toBe(0);
    const { totalCount: backslash } = await todoQuery({ title: `k\\slash ${run}` }).page({
      page: 1,
      pageSize: 10,
    });
    expect(backslash).toBe(1);
  });

  it("returns everything in scope without a title", async () => {
    const { totalCount } = await todoQuery({ ownerId: other.id }).page({ page: 1, pageSize: 10 });

    expect(totalCount).toBe(1);
  });
});

describe("completionPercentage", () => {
  it("rounds to a whole percent, and is 0 without todos", () => {
    expect(completionPercentage(2, 5)).toBe(40);
    expect(completionPercentage(1, 3)).toBe(33);
    expect(completionPercentage(2, 3)).toBe(67);
    expect(completionPercentage(0, 0)).toBe(0);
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
    expect(await todoQuery({ title: summaryMarker }).summary(now)).toEqual({
      completed: 2,
      overdue: 1,
      total: 5,
      percentage: 40,
    });
  });

  it("applies the same filters as the list", async () => {
    expect(await todoQuery({ title: `${summaryMarker} done` }).summary(now)).toEqual({
      completed: 2,
      overdue: 0,
      total: 2,
      percentage: 100,
    });
    expect(await todoQuery({ title: summaryMarker, ownerId: other.id }).summary(now)).toEqual({
      completed: 0,
      overdue: 0,
      total: 1,
      percentage: 0,
    });
  });

  it("is all zeros when nothing matches", async () => {
    expect(await todoQuery({ title: `${summaryMarker}-nothing` }).summary(now)).toEqual({
      completed: 0,
      overdue: 0,
      total: 0,
      percentage: 0,
    });
  });
});
