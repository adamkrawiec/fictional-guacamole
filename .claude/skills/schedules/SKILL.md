---
name: schedules
description: How to add, change or debug a schedule (cron) in the API scheduler - where the code goes, how to keep it safe to re-run, time zones, tests and deploy. Use when a ticket asks for something to happen on a schedule (daily emails, reminders, cleanups).
---

Read `apps/api/src/scheduler/README.md` first. It explains the structure.

## Words

- **Job:** one background task on a queue, run once by the **worker** process (`EmailJob`). Code in `worker/`, `queue/`, `emails/`.
- **Schedule:** a time rule plus what to do at that time, run by the **scheduler** process. Code in `scheduler/` and `<feature>/schedules/`.
- Never call a schedule a "job". A schedule finds what's due and enqueues jobs; the worker does the slow work.

## Where the code goes

- **The work:** a plain function in `apps/api/src/<feature>/schedules/<name>.ts`, taking `(timezone: string, logger: Logger)`. It reads the time with `new Date()` once at the top and passes that `now` to the scopes.
- **The query:** filtering logic goes in `apps/api/src/<feature>/query/<name>.query.ts`, with its own spec (see `backend-work`).
- **The schedule:** `apps/api/src/<feature>/schedules/<name>.schedule.ts`, exporting `<Name>Schedule(timezone, logger)` built with `cronSchedule()` from `scheduler/cron-schedule.ts`. Follow `todos/schedules/todo-starts-today.schedule.ts`.
- **Registration:** add it to the list in `scheduler/schedules.ts`.
- **Emails:** enqueue them with a `QueuedMailer` class (see `backend-work`), never send them from the schedule.
- Don't change `scheduler/` for a new schedule. Change it only when every schedule needs the new behaviour.

## Safe to re-run

A schedule can run more than once for the same day: at start-up (`runOnStart`), on every deploy, and if two schedulers ever run at once.

- Write each condition as a scope: a function returning a `Prisma.TodoWhereInput` in `<feature>/query/`, e.g. `TodosStartingToday(now, timezone)` and `TodosStartedReminderSent(now, timezone)`. Combine them in the sweep: `{ AND: [TodosStartingToday(...), { NOT: TodosStartedReminderSent(...) }] }`.
- Claim what is left in one batch with `claimReminders(kind, claims)` from `todos/reminders/claim-reminders.ts`. It returns the ids this run claimed; send only those. Two concurrent runs never get the same todo. `claimReminder(todoId, kind, forDate)` claims one and returns a boolean.
- A new kind of reminder needs a new value in `enum TodoReminderKind` in `prisma/schema.prisma`, and a migration.
- Use one sweep a day with a query over the whole day, not "everything due by now": a daily run would otherwise miss things later that day.
- Log one summary line per run (e.g. `{ found, enqueued }`), not one per item.

## Time

- Patterns run in `SCHEDULER_TIMEZONE` (default `UTC`). Pass the time zone down; don't read the env var in the schedule.
- Day boundaries come from `helpers/time/start-of-day.ts` (`startOfDay`, `startOfNextDay`), built on date-fns and `@date-fns/tz`. No hand-written date maths.
- Dates in emails use `toDateString()`.

## Tests

- **The work function:** run it against the test database, setting the time with `vi.useFakeTimers({ toFake: ["Date"] })` and `vi.setSystemTime(...)` (fake only `Date`, so database calls keep real timers). Cover today, tomorrow, yesterday, completed items, running twice, and a time zone where the local date differs from UTC (e.g. `Europe/Warsaw` around midnight).
- **The schedule:** use `vi.useFakeTimers()` and check the first run time and the run at start-up. See `todos/schedules/todo-starts-today.schedule.spec.ts`.
- **`scheduler/schedules.spec.ts`:** add the new schedule's name.
- **End to end:** check the queued email through `recordedEmailJobs`, no mocks. See `todos/schedules/todo-starts-reminder.spec.ts`.
- Use dates far in the future (e.g. 2097) so test data never clashes with real "today".

## Running and deploy

- Locally: `pnpm --filter @guacamole/api build`, then `pnpm --filter @guacamole/api scheduler`. Without `EMAIL_QUEUE_URL` emails go straight to Mailpit (or the console); no worker needed.
- A new schedule needs no infra change: it ships in the same image, and the `scheduler` container picks it up on the next deploy.
- Changing how the container runs (`infra/app/deploy.sh.tftpl`) is a Terraform change: follow `terraform-change-handoff`.
- In production the scheduler only starts when emails are on (`email_queue_url` is set). Logs go to the `scheduler` stream in CloudWatch.
