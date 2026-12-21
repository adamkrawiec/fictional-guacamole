import { Cron } from "croner";
import type { Logger } from "pino";
import type { Schedule } from "./schedule";
import { schedulerTimezone } from "./scheduler-timezone";

type CronScheduleOptions = {
  name: string;
  pattern: string;
  handler: () => Promise<void>;
  logger: Logger;
  timezone?: string;
  runOnStart?: boolean;
};

export function cronSchedule({
  name,
  pattern,
  handler,
  logger,
  timezone = schedulerTimezone(),
  runOnStart = false,
}: CronScheduleOptions): Schedule {
  let cron: Cron | undefined;
  let running: Promise<void> | undefined;

  const run = async () => {
    if (running) return;
    running = handler().catch((err) => {
      logger.error({ err, schedule: name }, "schedule failed");
    });
    await running;
    running = undefined;
  };

  return {
    name,
    start() {
      cron = new Cron(pattern, { timezone, protect: true }, run);
      if (runOnStart) void run();
    },
    async stop() {
      cron?.stop();
      await running;
    },
  };
}
