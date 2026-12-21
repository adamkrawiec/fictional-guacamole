import type { EmailJob } from "../email-job.type";
import type { RenderedEmail } from "./rendered-email";
import { TodoCompletedAssignerEmail } from "./todos/completed-assigner-email";
import { TodoCompletedEmail } from "./todos/completed-email";
import { TodoDueTomorrowEmail } from "./todos/due-tomorrow-email";
import { TodoStartsEmail } from "./todos/starts-email";
import { VerifyAccountEmail } from "./users/verify-account-email";

export type { RenderedEmail } from "./rendered-email";
export { TodoCompletedAssignerEmail } from "./todos/completed-assigner-email";
export { TodoCompletedEmail } from "./todos/completed-email";
export { TodoDueTomorrowEmail } from "./todos/due-tomorrow-email";
export { TodoStartsEmail } from "./todos/starts-email";
export { VerifyAccountEmail } from "./users/verify-account-email";

// Picks the template for a queued job. Adding an email: create templates/<folder>/<name>-email.ts
// with its .html and .txt, add its job type to EmailJob (email-job.ts) and a case here;
// TypeScript flags a missing case.
export function renderEmail(job: EmailJob): RenderedEmail {
  switch (job.type) {
    case "verify-email":
      return VerifyAccountEmail({ name: job.name, url: job.url });
    case "todo-completed":
      return TodoCompletedEmail({ title: job.title, completedAt: job.completedAt });
    case "todo-completed-assigner":
      return TodoCompletedAssignerEmail(job);
    case "todo-starts":
      return TodoStartsEmail(job);
    case "todo-due-tomorrow":
      return TodoDueTomorrowEmail({ title: job.title });
    default: {
      const unhandled: never = job;
      throw new Error(`No template for email job: ${JSON.stringify(unhandled)}`);
    }
  }
}
