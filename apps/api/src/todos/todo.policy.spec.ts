import { describe, expect, it } from "vitest";
import type { AuthSession } from "../auth/auth.middleware";
import { todoPolicy } from "./todo.policy";

const actor = (id: string, role: "user" | "admin") => ({ id, role }) as AuthSession["user"];
const todoOf = (userId: string) => ({ userId });

const member = actor("member-1", "user");
const admin = actor("admin-1", "admin");
const own = todoOf("member-1");
const someoneElses = todoOf("someone");
const completed = (todo: { userId: string }) => ({
  ...todo,
  completedAt: new Date("2026-11-20T08:00:00.000Z"),
});

describe("todoPolicy", () => {
  describe("users", () => {
    it("may see their own todos list, but not every todo", async () => {
      expect(await todoPolicy.myTodos(member)).toBe(true);
      expect(await todoPolicy.index(member)).toBe(false);
    });

    it("may create todos only for themselves", async () => {
      expect(await todoPolicy.create(member, own)).toBe(true);
      expect(await todoPolicy.create(member, someoneElses)).toBe(false);
    });

    it("may update, complete and destroy only their own todos", async () => {
      for (const action of ["update", "complete", "destroy"] as const) {
        expect(await todoPolicy[action](member, own)).toBe(true);
        expect(await todoPolicy[action](member, someoneElses)).toBe(false);
        expect(await todoPolicy[action](member, undefined)).toBe(false);
      }
    });

    it("may not complete a todo that is already completed", async () => {
      expect(await todoPolicy.complete(member, completed(own))).toBe(false);
      expect(await todoPolicy.update(member, completed(own))).toBe(true);
      expect(await todoPolicy.destroy(member, completed(own))).toBe(true);
    });
  });

  it("only admins may see the todos summary", async () => {
    expect(await todoPolicy.summary(member)).toBe(false);
    expect(await todoPolicy.summary(admin)).toBe(true);
  });

  describe("admins", () => {
    it("may see every todo and their own list", async () => {
      expect(await todoPolicy.index(admin)).toBe(true);
      expect(await todoPolicy.myTodos(admin)).toBe(true);
    });

    it("may create todos for anyone", async () => {
      expect(await todoPolicy.create(admin, someoneElses)).toBe(true);
    });

    it("may update, complete and destroy anyone's todos", async () => {
      for (const action of ["update", "complete", "destroy"] as const) {
        expect(await todoPolicy[action](admin, someoneElses)).toBe(true);
      }
    });

    it("may not complete a todo that is already completed either", async () => {
      expect(await todoPolicy.complete(admin, completed(someoneElses))).toBe(false);
    });
  });
});
