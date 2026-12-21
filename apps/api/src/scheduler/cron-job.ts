import { Cron } from "croner";
import type { Logger } from "pino";
import type { ScheduledJob } from "./scheduled-job";
import { schedulerTimezone } from "./scheduler-timezone";

type CronJobOptions = {
  name: string;
  pattern: string;
  handler: () => Promise<void>;
  logger: Logger;
  timezone?: string;
};

export function cronJob({
  name,
  pattern,
  handler,
  logger,
  timezone = schedulerTimezone(),
}: CronJobOptions): ScheduledJob {
  let cron: Cron | undefined;
  let running: Promise<void> | undefined;

  const run = async () => {
    running = handler().catch((err) => {
      logger.error({ err, job: name }, "job failed");
    });
    await running;
    running = undefined;
  };

  return {
    name,
    start() {
      cron = new Cron(pattern, { timezone, protect: true }, run);
    },
    async stop() {
      cron?.stop();
      await running;
    },
  };
}
