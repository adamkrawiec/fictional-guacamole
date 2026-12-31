import { describe, expect, it, vi } from "vitest";
import type { TodoWithOwnerAndAssigner } from "../../db/types/todo.type";
import { enqueueEmail } from "../../queue/email-queue";
import TodoStartsMailer from "./todo-starts.mailer";

vi.mock("../../queue/email-queue", () => ({ enqueueEmail: vi.fn(async () => {}) }));

const owner = { id: "owner", name: "Owner", email: "owner@example.com" };
const assigner = { id: "assigner", name: "Ada", email: "ada@example.com" };

const todo = (withAssigner: boolean) =>
  ({
    id: 1,
    title: "Plan the trip",
    deadline: new Date(2099, 11, 24, 12),
    user: owner,
    assigner: withAssigner ? assigner : null,
  }) as unknown as TodoWithOwnerAndAssigner;

describe("TodoStartsMailer", () => {
  it("addresses the email to the owner", () => {
    expect(new TodoStartsMailer(todo(true)).job().to).toBe("owner@example.com");
  });

  it("formats the deadline with toDateString", () => {
    expect(new TodoStartsMailer(todo(false)).job().deadline).toBe("Thu Dec 24 2099");
  });

  it("leaves out the assigner when there is none", () => {
    expect(new TodoStartsMailer(todo(false)).job()).not.toHaveProperty("assignerName");
  });

  it("names the assigner when there is one", () => {
    expect(new TodoStartsMailer(todo(true)).job().assignerName).toBe("Ada");
  });

  it("enqueues the job and reports success", async () => {
    const mailer = new TodoStartsMailer(todo(true));

    await expect(mailer.enqueue()).resolves.toBe(true);
    expect(enqueueEmail).toHaveBeenCalledWith(mailer.job());
  });

  it("reports a failed enqueue instead of throwing", async () => {
    vi.mocked(enqueueEmail).mockRejectedValueOnce(new Error("queue down"));

    await expect(new TodoStartsMailer(todo(false)).enqueue()).resolves.toBe(false);
  });
});
