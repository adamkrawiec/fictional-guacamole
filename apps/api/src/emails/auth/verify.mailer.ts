import type { QueuedMailer } from "../queued-mailer";
import { User } from "better-auth";
import { enqueueEmail } from "../../queue/email-queue";
import { VerifyEmailJob } from "../email-job.type";
import { logger } from "../../logger";

export default class AuthVerifyMailer implements QueuedMailer {
  user: User;
  url: string;

  constructor(user: User, url: string) {
    this.user = user;
    this.url = url;
  }

  enqueue() {
    enqueueEmail(this.job()).catch((err) => {
      logger.error(
        { err, module: "auth" },
        "could not enqueue the verification email"
      )
    })
  };

  private job(): VerifyEmailJob {
    return {
      type: "verify-email",
      to: this.user.email,
      name: this.user.name,
      url: this.url }
  }
}