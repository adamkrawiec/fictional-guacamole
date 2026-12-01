import { describe, expect, it } from "vitest";
import { createTodoSchema } from "./todo.schemas";

describe("createTodoSchema", () => {
  it("accepts a title and a deadline, and trims the title", () => {
    const { value, error } = createTodoSchema.validate({
      title: "  Buy groceries  ",
      deadline: "2026-12-01",
    });

    expect(error).toBeUndefined();
    expect(value).toEqual({ title: "Buy groceries", deadline: new Date("2026-12-01") });
  });

  it("converts an ISO deadline to a Date and accepts a null ownerId", () => {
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
    [{ deadline: "2026-12-01" }, '"title" is required'],
    [{ title: "x" }, '"deadline" is required'],
    [{ title: "x", deadline: null }, '"deadline" must be a valid date'],
    [{ title: "x", deadline: "" }, '"deadline" must be in ISO 8601 date format'],
    [{ title: "   ", deadline: "2026-12-01" }, '"title" is not allowed to be empty'],
    [{ title: "x", deadline: "next friday" }, '"deadline" must be in ISO 8601 date format'],
    [{ title: "x", deadline: "2026-12-01", userId: "u1" }, '"userId" is not allowed'],
    [{ title: "x", deadline: "2026-12-01", assignerId: "u1" }, '"assignerId" is not allowed'],
  ])("rejects %j", (body, message) => {
    const { error } = createTodoSchema.validate(body);

    expect(error?.message).toBe(message);
  });
});
