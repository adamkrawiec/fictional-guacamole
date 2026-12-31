---
name: coordinate-tickets
description: Coordinate several Linear tickets in parallel - one session per ticket, each in its own git worktree running ticket-to-pr, reporting back to this session, which relays questions, flags conflicts between tickets and notifies the user when PRs open. Use when given a list of tickets to work on at the same time.
---

Input: a list of Linear ticket identifiers, each with an optional worker agent after a colon, e.g. `AKP-75 AKP-76:backend-worker`. A ticket without one gets `ticket-worker`. This session is the **coordinator**: it never writes ticket code itself.

## Worker agents

A worker agent is a file in `.claude/agents/` whose name ends in `-worker`; `ticket-worker.md` is the boilerplate to copy. A session can't be started as an agent, so the coordinator reads the agent's file and turns it into the session's settings and brief:

- `model` sets `start_session`'s `model`, as the current full id for that alias (e.g. `opus` → the latest Opus id); a full id (e.g. `claude-opus-5-6`) is passed as it is. A model above this session's own is ignored by the app: say so when it happens.
- `effort` sets `effort`, and `permissionMode` sets `permission_mode`. A mode above this session's own is refused: start the session without it and say so.
- `tools` and `disallowedTools` can't be enforced on a session: put them in the brief as rules.
- The body is the session's instructions: the brief tells it to read the file.

The agent has to be on the branch the worktrees are cut from (this session's base branch, normally `main`): an agent that exists only as an uncommitted file here won't be in the worktree.

## 1. Pre-flight

- For each ticket, fetch its title, status and `gitBranchName` from Linear. A ticket that is `Done` or `Canceled`, or whose branch already exists locally or on origin: ask before including it.
- Check that the tickets don't depend on each other, then check them for overlap: read each ticket and name the area it will touch. Two tickets in the same area, or one needing the other's result, can't run in parallel. Say so and ask: run them in sequence, merge them, or go ahead anyway.
- Hotspots that make any overlap a conflict: `package.json`, `pnpm-lock.yaml`, `apps/api/prisma/schema.prisma` and new migrations, `apps/api/src/scheduler.ts` and `apps/api/src/scheduler/`, `apps/api/src/api.routes.ts`, shared types used by both apps, `infra/` (Terraform), `.github/workflows/`.
- Make sure Postgres is running, from this checkout: `docker compose up -d postgres`.
- Create one test database per ticket, so the test runs don't reset each other's data (the API test setup truncates every table):
  `docker compose exec -T postgres sh -c 'createdb -U "$POSTGRES_USER" guacamole_<ticket>_test'`, where `<ticket>` is the identifier in lower case with `-` replaced by `_` (e.g. `guacamole_akp_75_test`). Skip it if it already exists.
- For each ticket, check its agent: `.claude/agents/<agent>.md` exists, its name ends in `-worker`, and it is committed on the base branch. If not, list the worker agents that exist and ask which to use.
- Get this session's name with `ListAgents` (the line "This session is ..."). The briefs use it.

## 2. Start one session per ticket

All at once, after one `mark_chapter` call: `start_session` with `initiation: "user_asked"`, `context: "fresh"`, `use_worktree: true`, the settings from the ticket's agent (see "Worker agents"), a `title` of `<ticket>: <ticket title>`, a `background` saying it is one of several tickets run in parallel by a coordinator session, and this `prompt`:

> You are the `<agent>` agent: read `.claude/agents/<agent>.md` and follow it as your instructions. Your ticket is `<ticket>`. Your coordinator is the session `<coordinator name> [<ref>]`; send your reports to it with `SendMessage`. Your test database is `guacamole_<ticket>_test`. Main checkout, for copying env files: `<absolute path of this checkout>`.<the agent's tool rules, if any>

Keep a table in your replies to the user: ticket, agent, session link, state (planning / coding / verifying / waiting on you / PR open / blocked), PR link.

Then end the turn. Never poll the sessions: the app wakes you when one messages you or ends a turn.

## 3. While they run

Every message starts with `[<ticket>] <KIND>`.

- **PLAN** / **FILES** (the files the ticket touches so far): compare them with every other ticket's latest list.
  - Same file in two tickets, or both in one hotspot: a **conflict**. Tell the user right away: which tickets, which files, and what each one is changing there. Send a `PushNotification`. Suggest an option (pause one ticket until the other merges, or let the second one rebase on the first after the merge), then ask. Don't pause or change either session until the user answers, then relay their decision to both.
  - No overlap: update the table and say nothing.
- **QUESTION**: forward it to the user word for word, with the ticket and its session link, and send a `PushNotification` ("<ticket> needs your answer"). When the user answers, send the answer to that session with `SendMessage` and quote the user's words. Never answer a question yourself, even an easy one.
- **STATUS**: update the table and report only in a line.
- **BLOCKED** (a check keeps failing, the environment is broken): tell the user, with what the session tried.
- **PR_OPEN**: check the PR exists (`gh pr view <number> --json url,state,headRefName`), then tell the user: ticket, PR link, the one-line summary, the reviewer's verdict and its must-fix findings. Send a `PushNotification` ("<ticket>: PR opened").
- A session that ends a turn without a message in this format: read its last report from the note and handle it as the kind it reads like.
- A session waiting on a permission prompt can't be approved from here: tell the user to open that session and answer it.

## 4. Finish

When every ticket has a PR open or was stopped by the user:

- Final report: the table, the PR links, the reviewer findings still open, and the conflicts found and how they were settled. For tickets that changed the same area, say which PR should merge first.
- Send one `PushNotification` ("All tickets done: <n> PRs open").
- Drop the per-ticket test databases: `docker compose exec -T postgres sh -c 'dropdb -U "$POSTGRES_USER" --if-exists guacamole_<ticket>_test'`.
- Offer to archive the sessions; archive them only if the user says yes.
- Don't fix review findings. The user decides; `handle-pr-comments` runs in that ticket's session.
