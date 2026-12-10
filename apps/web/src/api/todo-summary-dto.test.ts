import { describe, expect, it } from "vitest";
import { toTodoSummary } from "./todo-summary-dto";

const zeros = { completed: 0, overdue: 0, total: 0, percentage: 0 };

describe("toTodoSummary", () => {
  it("keeps the API's counts", () => {
    const summary = { completed: 2, overdue: 1, total: 4, percentage: 50 };

    expect(toTodoSummary({ summary })).toEqual(summary);
  });

  it.each([
    ["an empty summary", { summary: {} }],
    ["a null summary", { summary: null }],
    ["no summary", { todos: [] }],
    ["null", null],
    ["a string", "oops"],
  ])("uses 0 for every count with %s", (_case, data) => {
    expect(toTodoSummary(data)).toEqual(zeros);
  });

  it("uses 0 for counts that are missing or not numbers", () => {
    expect(
      toTodoSummary({
        summary: { total: 5, completed: "2", overdue: null, percentage: Number.NaN },
      }),
    ).toEqual({ ...zeros, total: 5 });
  });
});
