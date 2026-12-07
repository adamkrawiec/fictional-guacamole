import "../env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { prisma } from "../db/prisma";
import type { User } from "../generated/prisma/client";
import { parseTodoFilters, todoQuery } from "./todo.query";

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

  it("accepts completed or overdue as the status, and leaves out an empty one", () => {
    expect(parseTodoFilters({ status: "completed" })).toEqual({
      ok: true,
      value: { title: undefined, status: "completed" },
    });
    expect(parseTodoFilters({ status: " overdue " })).toEqual({
      ok: true,
      value: { title: undefined, status: "overdue" },
    });
    expect(parseTodoFilters({ status: "" })).toEqual({
      ok: true,
      value: { title: undefined, status: undefined },
    });
  });

  it.each([["todo"], ["COMPLETED"], [["completed", "overdue"]]])(
    "rejects %j as the status",
    (status) => {
      const parsed = parseTodoFilters({ status });

      expect(parsed.ok).toBe(false);
      expect(parsed.ok === false && parsed.error).toMatch(/"status"/);
    },
  );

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

describe("todoQuery status filter", () => {
  const statusMarker = `status${run}`;
  let statusOwner: User;

  beforeAll(async () => {
    statusOwner = await prisma.user.create({
      data: { id: `status-owner-${run}`, name: "Owner", email: `status-owner-${run}@example.com` },
    });
    const past = new Date("2020-01-01T00:00:00.000Z");
    const future = new Date("2099-12-24T00:00:00.000Z");
    await prisma.todo.createMany({
      data: [
        {
          title: `${statusMarker} done on time`,
          deadline: future,
          completedAt: past,
          userId: statusOwner.id,
        },
        {
          title: `${statusMarker} done late`,
          deadline: past,
          completedAt: future,
          userId: statusOwner.id,
        },
        { title: `${statusMarker} overdue`, deadline: past, userId: statusOwner.id },
        { title: `${statusMarker} open`, deadline: future, userId: statusOwner.id },
      ],
    });
  });

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { id: statusOwner.id } });
  });

  const titlesFor = async (status?: "completed" | "overdue") => {
    const { todos } = await todoQuery({ title: statusMarker, status }).page({
      page: 1,
      pageSize: 10,
    });
    return todos.map(({ title }) => title.replace(`${statusMarker} `, ""));
  };

  it("returns only completed todos, late ones included", async () => {
    expect(await titlesFor("completed")).toEqual(["done on time", "done late"]);
  });

  it("returns only overdue todos: not completed and past the deadline", async () => {
    expect(await titlesFor("overdue")).toEqual(["overdue"]);
  });

  it("returns every todo without a status", async () => {
    expect(await titlesFor()).toEqual(["done on time", "done late", "overdue", "open"]);
  });
});
