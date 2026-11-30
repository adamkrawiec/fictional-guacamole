import { describe, expect, it } from "vitest";
import { createTodoSchema } from "./todo.schemas";

describe("createTodoSchema", () => {
  it("accepts a title alone and trims it", () => {
    const { value, error } = createTodoSchema.validate({ title: "  Buy groceries  " });

    expect(error).toBeUndefined();
    expect(value).toEqual({ title: "Buy groceries" });
  });

  it("converts an ISO deadline to a Date and accepts null fields", () => {
    const { value, error } = createTodoSchema.validate({
      title: "Walk the dog",
      deadline: "2026-12-01T12:00:00.000Z",
      ownerId: null,
    });

    expect(error).toBeUndefined();
    expect(value.deadline).toEqual(new Date("2026-12-01T12:00:00.000Z"));
    expect(value.ownerId).toBeNull();
  });

  it.each([
    [{}, '"title" is required'],
    [{ title: "   " }, '"title" is not allowed to be empty'],
    [{ title: "x", deadline: "next friday" }, '"deadline" must be in ISO 8601 date format'],
    [{ title: "x", userId: "u1" }, '"userId" is not allowed'],
    [{ title: "x", assignerId: "u1" }, '"assignerId" is not allowed'],
  ])("rejects %j", (body, message) => {
    const { error } = createTodoSchema.validate(body);

    expect(error?.message).toBe(message);
  });
});
