import "./env";
import { logger as rootLogger } from "./logger";
import { scheduledJobs } from "./scheduler/jobs";
import { runScheduler } from "./scheduler/run-scheduler";

const logger = rootLogger.child({ module: "scheduler" });
const stop = runScheduler(scheduledJobs(logger), logger);

for (const signal of ["SIGTERM", "SIGINT"] as const) {
  process.once(signal, () => {
    logger.info({ signal }, "stopping");
    stop().catch((err) => {
      logger.error({ err }, "stopping failed");
      process.exitCode = 1;
    });
  });
}
