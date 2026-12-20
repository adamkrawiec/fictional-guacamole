---
name: cron-jobs
description: How to add, change or debug a recurring (cron) job in the API scheduler - where the code goes, how to keep it safe to re-run, time zones, tests and deploy. Use when a ticket asks for something to happen on a schedule (daily emails, reminders, cleanups).
---

Read `apps/api/src/scheduler/README.md` first. It explains the structure.

## Where the code goes

- **The work:** a plain function in the feature folder, `apps/api/src/<feature>/scheduled-jobs/<name>.ts`, taking `(now: Date, timezone: string, logger: Logger)`. Never call `new Date()` inside it; take `now` so tests can pass any time.
- **The query:** filtering logic goes in `apps/api/src/<feature>/query/<name>.query.ts`, with its own spec (see `backend-work`).
- **The cron job:** `apps/api/src/<feature>/<name>.cron-job.ts`, exporting `<Name>CronJob(timezone, logger)` built with `cronJob()` from `scheduler/cron-job.ts`. Follow `todos/todo-starting-today.cron-job.ts`.
- **Registration:** add it to the list in `scheduler/jobs.ts`.
- **Emails:** enqueue them with a `QueuedMailer` class (see `backend-work`), never send them from the job.
- Don't change `scheduler/` for a new job. Change it only when every job needs the new behaviour.

## Safe to re-run

A job can run more than once for the same day: at start-up (`runOnStart`), on every deploy, and if two schedulers ever run at once.

- Anything sent to a person is claimed first with `claimReminder(todoId, kind, forDate)` from `reminders/claim-reminder.ts`. It returns `false` when it was already claimed; skip the todo then.
- A new kind of reminder needs a new value in `enum TodoReminderKind` in `prisma/schema.prisma`, and a migration.
- Use one sweep a day with a query over the whole day, not "everything due by now": a daily run would otherwise miss things later that day.
- Log one summary line per run (e.g. `{ found, enqueued }`), not one per item.

## Time

- Patterns run in `SCHEDULER_TIMEZONE` (default `UTC`). Pass the time zone down; don't read the env var in the job.
- Day boundaries come from `helpers/time/start-of-day.ts` (`startOfDay`, `startOfNextDay`), built on date-fns and `@date-fns/tz`. No hand-written date maths.
- Dates in emails use `toDateString()`.

## Tests

- **The work function:** run it against the test database with a fixed `now`. Cover today, tomorrow, yesterday, completed items, running twice, and a time zone where the local date differs from UTC (e.g. `Europe/Warsaw` around midnight).
- **The cron job:** use `vi.useFakeTimers()` and check the first run time and the run at start-up. See `todo-starting-today.cron-job.spec.ts`.
- **`jobs.spec.ts`:** add the new job's name.
- **End to end:** check the queued email through `recordedEmailJobs`, no mocks. See `todos/scheduled-jobs/todo-starts-reminder.spec.ts`.
- Use dates far in the future (e.g. 2097) so test data never clashes with real "today".

## Running and deploy

- Locally: `pnpm --filter @guacamole/api build`, then `pnpm --filter @guacamole/api scheduler`. Run the worker too for emails to be delivered (Mailpit locally).
- A new job needs no infra change: it ships in the same image, and the `scheduler` container picks it up on the next deploy.
- Changing how the container runs (`infra/app/deploy.sh.tftpl`) is a Terraform change: follow `terraform-change-handoff`.
- In production the scheduler only starts when emails are on (`email_queue_url` is set). Logs go to the `scheduler` stream in CloudWatch.
