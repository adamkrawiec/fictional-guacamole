# Scheduler

The scheduler runs recurring jobs (cron jobs) in its own process, `dist/scheduler.js`. In production it runs in the `scheduler` container, next to `app` and `worker`.

## Structure

- `../scheduler.ts`: the entry point. Loads env, starts the jobs, stops them on SIGTERM/SIGINT.
- `run-scheduler.ts`: starts every job, keeps the process alive, and stops all jobs on shutdown.
- `jobs.ts`: the list of jobs the scheduler runs.
- `cron-job.ts`: `cronJob()` turns a handler into a `ScheduledJob` with a cron pattern, a time zone, error logging, no overlapping runs and an optional run at start-up.
- `scheduled-job.ts`: the `ScheduledJob` interface (`name`, `start()`, `stop()`).
- `scheduler-timezone.ts`: the time zone patterns run in, `SCHEDULER_TIMEZONE` or `UTC` by default.

The jobs themselves live with their feature, not here. For example, `todos/todo-starting-today.cron-job.ts` runs `todos/scheduled-jobs/todo-starts-sweep.ts` daily at 06:00.

## Adding a job

1. Write the work as a function in the feature folder, e.g. `todos/scheduled-jobs/my-sweep.ts`. It takes `now`, `timezone` and `logger`.
2. Wrap it in a cron job next to the feature, e.g. `todos/my.cron-job.ts`:

   ```ts
   export function MyCronJob(timezone: string, logger: Logger): ScheduledJob {
     return cronJob({
       name: "my-job",
       pattern: "0 6 * * *",
       timezone,
       logger,
       handler: async () => {
         await mySweep(new Date(), timezone, logger);
       },
     });
   }
   ```

3. Add it to the list in `jobs.ts`.

A job must be safe to run twice: it runs at start-up when `runOnStart` is set, and again on every deploy. To send something only once, claim it first with `reminders/claim-reminder.ts`.

## Running it locally

```sh
pnpm --filter @guacamole/api build
pnpm --filter @guacamole/api scheduler
```

Emails go through the queue, so run the worker too if you want them delivered.
