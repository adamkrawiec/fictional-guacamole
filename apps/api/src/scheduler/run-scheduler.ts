import type { Logger } from "pino";
import type { ScheduledJob } from "./scheduled-job";

const MAX_TIMER_DELAY = 2 ** 31 - 1;

export function runScheduler(jobs: ScheduledJob[], logger: Logger): () => Promise<void> {
  const keepAlive = setInterval(() => {}, MAX_TIMER_DELAY);

  for (const job of jobs) {
    job.start();
    logger.info({ job: job.name }, "scheduled");
  }
  logger.info({ jobs: jobs.length }, "running");

  return async () => {
    clearInterval(keepAlive);
    await Promise.all(jobs.map((job) => job.stop()));
    logger.info("stopped");
  };
}
