import { describe, expect, it, vi } from "vitest";
import type { Mailer } from "../mailer/mailer";
import { parseEmailJob } from "./email-job";
import { handleEmailJob } from "./handle-email-job";
import {
  renderEmail,
  TodoCompletedAssignerEmail,
  TodoCompletedEmail,
  TodoDueTomorrowEmail,
  TodoStartsEmail,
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
};

const startsJob = {
  type: "todo-starts" as const,
  to: "ada@example.com",
  title: "Plan the trip",
  deadline: "Thu Dec 24 2099",
  assignerName: "Alan",
};

const dueTomorrowJob = {
  type: "todo-due-tomorrow" as const,
  to: "ada@example.com",
  title: "Plan the trip",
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

it("renders a todo-starts job with TodoStartsEmail", () => {
  const { type: _, to: __, ...props } = startsJob;

  expect(renderEmail(startsJob)).toEqual(TodoStartsEmail(props));
});

it("renders a todo-due-tomorrow job with TodoDueTomorrowEmail", () => {
  expect(renderEmail(dueTomorrowJob)).toEqual(TodoDueTomorrowEmail({ title: "Plan the trip" }));
});

describe("parseEmailJob", () => {
  it("reads a job back from its JSON", () => {
    expect(parseEmailJob(JSON.stringify(job))).toEqual(job);
    expect(parseEmailJob(JSON.stringify(todoCompletedJob))).toEqual(todoCompletedJob);
    expect(parseEmailJob(JSON.stringify(assignerJob))).toEqual(assignerJob);
    expect(parseEmailJob(JSON.stringify(startsJob))).toEqual(startsJob);
    expect(parseEmailJob(JSON.stringify(dueTomorrowJob))).toEqual(dueTomorrowJob);
  });

  it("reads a todo-starts job without an assigner", () => {
    const { assignerName: _, ...withoutAssigner } = startsJob;

    expect(parseEmailJob(JSON.stringify(withoutAssigner))).toEqual(withoutAssigner);
  });

  it("throws on a todo-starts job with a non-string assigner", () => {
    expect(() => parseEmailJob(JSON.stringify({ ...startsJob, assignerName: 1 }))).toThrow(
      /Not an email job/,
    );
  });

  it("throws on a todo-due-tomorrow job without a title", () => {
    const { title: _, ...missing } = dueTomorrowJob;

    expect(() => parseEmailJob(JSON.stringify(missing))).toThrow(/Not an email job/);
  });

  it("throws on a todo-completed job missing a field", () => {
    const { completedAt: _, ...missing } = todoCompletedJob;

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
