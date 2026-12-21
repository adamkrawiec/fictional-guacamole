import { describe, expect, it, vi } from "vitest";
import type { TodoWithOwnerAndAssigner } from "../../db/types/todo.type";
import { enqueueEmail } from "../../queue/email-queue";
import TodoDueTomorrowMailer from "./todo-due-tomorrow.mailer";

vi.mock("../../queue/email-queue", () => ({ enqueueEmail: vi.fn(async () => {}) }));

const todo = {
  id: 1,
  title: "Plan the trip",
  deadline: new Date(2099, 11, 24, 12),
  user: { id: "owner", name: "Owner", email: "owner@example.com" },
  assigner: { id: "assigner", name: "Ada", email: "ada@example.com" },
} as unknown as TodoWithOwnerAndAssigner;

describe("TodoDueTomorrowMailer", () => {
  it("builds a due tomorrow job addressed to the owner", () => {
    expect(new TodoDueTomorrowMailer(todo).job()).toEqual({
      type: "todo-due-tomorrow",
      to: "owner@example.com",
      title: "Plan the trip",
    });
  });

  it("enqueues the job and reports success", async () => {
    const mailer = new TodoDueTomorrowMailer(todo);

    await expect(mailer.enqueue()).resolves.toBe(true);
    expect(enqueueEmail).toHaveBeenCalledWith(mailer.job());
  });

  it("reports a failed enqueue instead of throwing", async () => {
    vi.mocked(enqueueEmail).mockRejectedValueOnce(new Error("queue down"));

    await expect(new TodoDueTomorrowMailer(todo).enqueue()).resolves.toBe(false);
  });
});
