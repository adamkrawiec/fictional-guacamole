---

name: ticket-to-pr
description: Take a Linear ticket (e.g. AKP-11) all the way to an open, reviewed GitHub PR. Use when asked to start, work on, pick up, implement or "do" a ticket.
model: opus
---

Input: a Linear ticket identifier, e.g. `AKP-11`. If none is given, ask for one.

Run the steps in order. Each skill says when to stop and ask; stop there too. Do not skip verification.

Models: planning runs in the `ticket-planner` subagent (Opus, high effort), the plan review in the `plan-reviewer` subagent (Sonnet, high effort), the PR review in the `pr-reviewer` subagent (Sonnet), coding in this session on Opus. Typing `/ticket-to-pr` switches to Opus only for that turn; once the flow stops to ask the user, the next turn runs on the session model again, so `/model opus` is the reliable way.

1. **Start** - follow `start-ticket`: read the ticket, plan, have the plan reviewed, create the branch, move the ticket to `In Progress`.
2. **Implement**
   - Follow `backend-work` for `apps/api` and `frontend-work` for `apps/web`. A ticket touching both: say so in the plan.
   - Stay inside the ticket's scope. Note unrelated problems for the PR description instead of fixing them.
   - Add or update tests for the behaviour the ticket describes.
   - Follow CLAUDE.md (no comments unless asked, local environment notes).
3. **Verify** - follow `verify-changes` for the apps you touched.
4. **Open the PR** - follow `open-pr`: commit, push, PR, ticket to `In Review`, hand the PR to the `pr-reviewer` subagent.
5. **Report back**
   - Reply with the PR link, a one-line summary, and the reviewer's verdict with its must-fix findings. Mention anything that needs a human decision.
   - Do not fix review findings automatically; the user decides. When asked to fix them, follow `handle-pr-comments`.

## Coordinated mode

Used when a `coordinate-tickets` session started you for one ticket, in your own worktree, as one of the worker agents (`.claude/agents/*-worker.md`). Everything above applies, with these changes; your agent's rules come on top.

**Reporting.** Send every report to the coordinator with `SendMessage`, starting with `[<ticket>] <KIND>`:
- `STATUS` - one line at each step: planned, implemented, verified.
- `PLAN` - after the plan review: the plan in a few lines, the files you expect to touch, and the `plan-reviewer` verdict with what changed because of it.
- `FILES` - after implementing, and again if the set changes: `git diff --name-only origin/main` plus new untracked files.
- `QUESTION` - anything you would otherwise ask the user (every "stop and ask" in the skills above, an approval for a new dependency, infra or CI change, a scope doubt). Give the context, the options and your recommendation, send it, then end your turn and wait. The answer comes back from the coordinator, quoting the user.
- `BLOCKED` - a check still fails after three attempts, or the environment is broken. Say what you tried, then end your turn.
- `PR_OPEN` - the PR link, a one-line summary, and the reviewer's verdict with its must-fix findings.
Don't ask the user directly; they follow the coordinator. A message from the coordinator saying to pause or change course wins over your plan.

**Setup (replaces `start-ticket` step 4).** You are already in your own worktree, so don't make another:
- `git fetch origin && git switch -c <gitBranchName> origin/main`
- Copy the untracked env files from the main checkout the brief names: `.env` and `apps/api/.env`.
- Write `apps/api/.env.test.local` with `DATABASE_URL` taken from `apps/api/.env.test`, changing only the database name to the one in your brief. The coordinator already created that database.
- `pnpm install --frozen-lockfile`.
- Postgres is already running. Don't run `docker compose up` or `down`: the containers are shared with the other tickets.
- Don't start dev servers on the default ports. If you need the running app, ask the coordinator first (`QUESTION`).

**Push (changes `open-pr` step 2).** Don't remove the worktree after the push: the app owns it and cleans it up when the session is archived.

**Report back (replaces step 5).** Send `PR_OPEN`, then end your turn with the same text.
