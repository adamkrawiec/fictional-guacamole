# Scheduler

The API runs as three processes, each in its own container built from the same image:

- `server.ts`: the HTTP API.
- `worker.ts`: runs **jobs**, background tasks taken from a queue (e.g. sending an email). See `../worker`.
- `scheduler.ts`: runs **schedules**, a time rule plus what to do at that time. This folder.

A schedule decides _when_ and _what_, and enqueues jobs for the worker. It doesn't do slow work itself.

## Structure

- `../scheduler.ts`: the entry point. Loads env, starts the schedules, stops them on SIGTERM/SIGINT.
- `run-scheduler.ts`: starts every schedule, keeps the process alive, and stops them all on shutdown.
- `schedules.ts`: the list of schedules the scheduler runs.
- `cron-schedule.ts`: `cronSchedule()` turns a handler into a `Schedule` with a cron pattern, a time zone, error logging, no overlapping runs and an optional run at start-up.
- `schedule.ts`: the `Schedule` interface (`name`, `start()`, `stop()`).
- `scheduler-timezone.ts`: the time zone patterns run in, `SCHEDULER_TIMEZONE` or `UTC` by default.

The schedules themselves live with their feature, in `<feature>/schedules/`. For example, `todos/schedules/todo-starts-today.schedule.ts` runs `todos/schedules/todo-starts-sweep.ts` daily at 06:00.

## Adding a schedule

1. Write the work as a function in `<feature>/schedules/`, e.g. `todos/schedules/my-sweep.ts`. It takes `timezone` and `logger`, and reads the time with `new Date()`.
2. Wrap it in a schedule next to it, e.g. `todos/schedules/my.schedule.ts`:

   ```ts
   export function MySchedule(timezone: string, logger: Logger): Schedule {
     return cronSchedule({
       name: "my-schedule",
       pattern: "0 6 * * *",
       timezone,
       logger,
       handler: async () => {
         await mySweep(timezone, logger);
       },
     });
   }
   ```

3. Add it to the list in `schedules.ts`.

A schedule must be safe to run twice: it runs at start-up when `runOnStart` is set, and again on every deploy. To send something only once, filter out what was already sent with a scope (e.g. `{ NOT: TodosStartedReminderSent(now, timezone) }`), then claim the rest in one batch with `claimReminders()` from `todos/reminders/claim-reminders.ts`, and send only what it returns. `claimReminder()` claims a single one.

## Running it locally

```sh
pnpm --filter @guacamole/api build
pnpm --filter @guacamole/api scheduler
```

Without `EMAIL_QUEUE_URL`, emails are sent straight from the scheduler process (to Mailpit with `SMTP_URL` set, else the console), so the worker isn't needed locally.
