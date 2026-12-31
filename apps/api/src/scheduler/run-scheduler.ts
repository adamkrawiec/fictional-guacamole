import type { Logger } from "pino";
import type { Schedule } from "./schedule";

const MAX_TIMER_DELAY = 2 ** 31 - 1;

export function runScheduler(schedules: Schedule[], logger: Logger): () => Promise<void> {
  const keepAlive = setInterval(() => {}, MAX_TIMER_DELAY);

  for (const schedule of schedules) {
    schedule.start();
    logger.info({ schedule: schedule.name }, "scheduled");
  }
  logger.info({ schedules: schedules.length }, "running");

  return async () => {
    clearInterval(keepAlive);
    await Promise.all(schedules.map((schedule) => schedule.stop()));
    logger.info("stopped");
  };
}
