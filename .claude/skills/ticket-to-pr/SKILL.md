---

name: ticket-to-pr
description: Take a Linear ticket (e.g. AKP-11) from fetch to an open GitHub PR - branch, code, verify, push, PR. Use when asked to work on, pick up or implement a ticket.
---

Input: a Linear ticket identifier, e.g. `AKP-11`. If none is given, ask for one.

Work through the steps in order. Do not skip verification. Stop and ask when a step says so.

## 1. Read the ticket

- Fetch the ticket from Linear: title, description, status, project, and `gitBranchName`.
- Read its comments too; they often change the scope.
- If the description is too thin to know what "done" means, ask before coding.

## 2. Plan

Follow the `planning-work` skill. Answer its three questions (terraform, CI/CD, new dependencies) in a short plan.

- New dependency, infra change or CI change: stop, present the plan, wait for approval.
- Terraform changes: follow `terraform-change-handoff`.
- GitHub Actions changes: follow `github-workflow` (workflow change first, code after).
- Otherwise state the plan in a few lines and continue.

## 3. Create the branch

New work always starts from the latest `main`.

- Check `git status`. If the working tree is dirty, stop and ask; never stash or discard someone's changes.
- Check the current branch (`git branch --show-current`). If it is not `main`, `git switch main`.
- `git fetch origin`, then `git pull --ff-only origin main`. If the pull can't fast-forward (local `main` has diverged), stop and ask.
- Only on the up-to-date `main`: `git switch -c <gitBranchName>` using the branch name from the ticket.
- If that branch already exists locally or on origin, ask whether to continue on it or start fresh.
- Move the Linear ticket to `In Progress` once the branch is ready. Leave it alone if it is already `In Progress` or `In Review`; if it is `Done` or `Canceled`, ask before touching it.

## 4. Implement

- Follow `backend-work` for `apps/api` and `frontend-work` for `apps/web`. A ticket touching both: say so in the plan.
- Stay inside the ticket's scope. Note unrelated problems in the PR description instead of fixing them.
- Add or update tests for the behaviour the ticket describes.
- Follow CLAUDE.md (no comments unless asked).

## 5. Verify

Run the same checks CI runs (`.github/workflows/test.yml`), only for the apps you touched:

- Always: `pnpm lint` (use `pnpm lint:fix` for formatting issues, then re-run).
- `apps/api`: needs Postgres - `docker compose up -d postgres` first. Then:
  - `pnpm --filter @guacamole/api db:generate`
  - `pnpm --filter @guacamole/api typecheck`
  - `pnpm --filter @guacamole/api test`
- `apps/web`:
  - `pnpm --filter @guacamole/web test`
  - `pnpm --filter @guacamole/web build`

Fix failures and re-run. If something still fails after three attempts, or fails for a reason outside the ticket (environment, flaky test, pre-existing failure on main), stop and report instead of pushing.

Do a last time check:
- check if all inputs labels start with capitalized letter,
- check for any typos
- check if imgs have alt attribute

## 6. Commit and push

- Commit message starts with the ticket identifier: `AKP-11: <short summary>`.
- `git push -u origin <branch>`.
- Never push to `main`. Never force-push.

## 7. Open the PR

- Base: `main`. Title: `AKP-11: <ticket title>`.
- If the repo has a PR template (`.github/pull_request_template.md` or `.github/PULL_REQUEST_TEMPLATE/`), use it. Otherwise the body has:
  - **Ticket** - link to the Linear issue.
  - **What changed** - a few bullets.
  - **How it was verified** - the commands from step 5 and their result.
  - **Notes** - anything out of scope you noticed, open questions.
- Use `gh pr create`, or the GitHub connector if `gh` is not available.
- Once the PR is open, move the Linear ticket to `In Review`.

## 8. Review

- Hand the PR to the `pr-reviewer` subagent with the PR number and ticket identifier. Do not review it yourself.
- It posts its findings as a review on the PR and returns the verdict.
- Do not fix its findings automatically. List the must-fix ones in your report; the user decides.

## 9. Report back

- Comment the PR link on the Linear ticket.
- Reply with the PR link, a one-line summary, and the reviewer's verdict with its must-fix findings. Mention anything that needs a human decision.
