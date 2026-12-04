import { describe, expect, it } from "vitest";
import type { AuthSession } from "../auth/auth.middleware";
import { todoPolicy } from "./todo.policy";

const actor = (id: string) => ({ id, role: "user" }) as AuthSession["user"];
const todoOf = (userId: string) => ({ userId });

const member = actor("member-1");
const own = todoOf("member-1");
const someoneElses = todoOf("someone");

describe("todoPolicy", () => {
  it("users may see their own todos list", async () => {
    expect(await todoPolicy.myTodos(member)).toBe(true);
  });

  it("users may create todos only for themselves", async () => {
    expect(await todoPolicy.create(member, own)).toBe(true);
    expect(await todoPolicy.create(member, someoneElses)).toBe(false);
  });

  it("users may not complete a todo that is already completed", async () => {
    const completed = { ...own, completedAt: new Date("2026-11-20T08:00:00.000Z") };

    expect(await todoPolicy.complete(member, completed)).toBe(false);
    expect(await todoPolicy.update(member, completed)).toBe(true);
    expect(await todoPolicy.destroy(member, completed)).toBe(true);
  });

  it("users may update, complete and destroy only their own todos", async () => {
    for (const action of ["update", "complete", "destroy"] as const) {
      expect(await todoPolicy[action](member, own)).toBe(true);
      expect(await todoPolicy[action](member, someoneElses)).toBe(false);
      expect(await todoPolicy[action](member, undefined)).toBe(false);
    }
  });
});
