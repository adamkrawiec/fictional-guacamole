---

name: start-ticket
description: Start work on a Linear ticket - read it and its comments, plan, create the branch from the latest main, move the ticket to In Progress. Use when asked to start or pick up a ticket, or as the first step of ticket-to-pr.
---

Input: a Linear ticket identifier, e.g. `AKP-11`. If none is given, ask for one.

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

New work always starts from the latest `main`. Never stash, discard or switch away from someone's work.

- `git fetch origin`. If the branch from `gitBranchName` already exists locally or on origin, ask whether to continue on it or start fresh.
- **Checkout clean and on `main`:** `git pull --ff-only origin main` (if it can't fast-forward, stop and ask), then `git switch -c <gitBranchName>`.
- **Checkout dirty, or on another branch:** the user may be working there, so leave it alone. Work in a git worktree in the session scratchpad instead:
  - `git worktree add -b <gitBranchName> <scratchpad>/wt-<ticket> origin/main`
  - `pnpm install --frozen-lockfile` inside it before running anything.
  - Remove it as soon as the branch is pushed (`open-pr` says when). A leftover worktree blocks the user from switching to that branch.

## 4. Update Linear

Move the ticket to `In Progress` once the branch is ready. Leave it alone if it is already `In Progress` or `In Review`; if it is `Done` or `Canceled`, ask before touching it.
