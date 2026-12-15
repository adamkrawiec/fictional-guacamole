// The messages that go through the email queue (SQS in production). Add a type to the union for
// each email the app sends.
export type VerifyEmailJob = {
  type: "verify-email";
  to: string;
  name: string;
  url: string; // Better Auth's signed verification link
};

export type TodoCompletedEmailJob = {
  type: "todo-completed";
  to: string;
  title: string;
  completedAt: string;
};

export type EmailJob = VerifyEmailJob | TodoCompletedEmailJob;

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
  throw new Error(`Not an email job: ${body}`);
}
