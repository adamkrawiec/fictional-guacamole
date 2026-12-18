import type { EmailJob } from "./email-job.type";

const isString = (value: unknown): value is string => typeof value === "string";

// Queue messages are JSON strings; anything malformed throws, so SQS retries and then dead-letters it
export function parseEmailJob(body: string | undefined): EmailJob {
  const job = JSON.parse(body ?? "");
  if (job?.type === "verify-email" && isString(job.to) && isString(job.url)) {
    return { type: job.type, to: job.to, name: String(job.name ?? ""), url: job.url };
  }
  if (
    job?.type === "todo-completed" &&
    isString(job.to) &&
    isString(job.title) &&
    isString(job.completedAt)
  ) {
    return { type: job.type, to: job.to, title: job.title, completedAt: job.completedAt };
  }
  if (
    job?.type === "todo-completed-assigner" &&
    isString(job.to) &&
    isString(job.ownerName) &&
    isString(job.title) &&
    isString(job.completedAt)
  ) {
    const { type, to, ownerName, title, completedAt } = job;
    return { type, to, ownerName, title, completedAt };
  }
  throw new Error(`Not an email job: ${body}`);
}
