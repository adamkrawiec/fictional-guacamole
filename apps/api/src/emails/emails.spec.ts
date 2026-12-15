import { describe, expect, it, vi } from "vitest";
import type { Mailer } from "../mailer/mailer";
import { parseEmailJob } from "./email-job";
import { handleEmailJob } from "./handle-email-job";
import {
  renderEmail,
  TodoCompletedAssignerEmail,
  TodoCompletedEmail,
  VerifyAccountEmail,
} from "./templates";

const job = {
  type: "verify-email" as const,
  to: "ada@example.com",
  name: "Ada",
  url: "https://example.com/api/auth/verify-email?token=abc&callbackURL=%2F",
};

const todoCompletedJob = {
  type: "todo-completed" as const,
  to: "ada@example.com",
  title: "Plan the trip",
  completedAt: "2026-12-15T14:03:00.000Z",
};

const assignerJob = {
  type: "todo-completed-assigner" as const,
  to: "alan@example.com",
  ownerName: "Ada",
  title: "Plan the trip",
  completedAt: "2026-12-15T14:03:00.000Z",
  completedByOwner: true,
};

describe("renderEmail", () => {
  it("renders a verify-email job with VerifyAccountEmail", () => {
    expect(renderEmail(job)).toEqual(VerifyAccountEmail({ name: job.name, url: job.url }));
  });

  it("renders a todo-completed-assigner job with TodoCompletedAssignerEmail", () => {
    const { type: _, to: __, ...props } = assignerJob;

    expect(renderEmail(assignerJob)).toEqual(TodoCompletedAssignerEmail(props));
  });

  it("renders a todo-completed job with TodoCompletedEmail", () => {
    expect(renderEmail(todoCompletedJob)).toEqual(
      TodoCompletedEmail({ title: "Plan the trip", completedAt: "2026-12-15T14:03:00.000Z" }),
    );
  });
});

describe("parseEmailJob", () => {
  it("reads a job back from its JSON", () => {
    expect(parseEmailJob(JSON.stringify(job))).toEqual(job);
    expect(parseEmailJob(JSON.stringify(todoCompletedJob))).toEqual(todoCompletedJob);
    expect(parseEmailJob(JSON.stringify(assignerJob))).toEqual(assignerJob);
  });

  it("throws on a todo-completed job missing a field", () => {
    const { completedAt: _, ...missing } = todoCompletedJob;

    expect(() => parseEmailJob(JSON.stringify(missing))).toThrow(/Not an email job/);
  });

  it("throws on a todo-completed-assigner job without completedByOwner", () => {
    const { completedByOwner: _, ...missing } = assignerJob;

    expect(() => parseEmailJob(JSON.stringify(missing))).toThrow(/Not an email job/);
  });

  it("throws on anything else, so SQS retries and dead-letters it", () => {
    expect(() => parseEmailJob("not json")).toThrow();
    expect(() => parseEmailJob(JSON.stringify({ type: "other" }))).toThrow(/Not an email job/);
    expect(() => parseEmailJob(undefined)).toThrow();
  });
});

describe("handleEmailJob", () => {
  it("sends the rendered email to the job's address", async () => {
    const send = vi.fn<Mailer["send"]>(async () => {});

    await handleEmailJob(job, { send });

    expect(send).toHaveBeenCalledWith({ to: job.to, ...renderEmail(job) });
  });
});
