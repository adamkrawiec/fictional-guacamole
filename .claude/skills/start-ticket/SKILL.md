---

name: start-ticket
description: Plan a Linear ticket and set up its branch without implementing it - plan, branch from the latest main, move to In Progress. Use only when asked to plan a ticket or set up its branch without doing the work, or as the first step of ticket-to-pr.
---

Input: a Linear ticket identifier, e.g. `AKP-11`. If none is given, ask for one.

## 1. Read the ticket and plan

- Fetch the ticket's status and `gitBranchName` from Linear. If it is `Done` or `Canceled`, ask before going on.
- Hand the ticket identifier to the `ticket-planner` subagent (it runs on Sonnet). It reads the ticket, its comments and the code, and returns a plan that answers the `planning-work` questions (terraform, CI/CD, new dependencies).
- If the plan says the ticket is too thin to know what "done" means, ask before coding.

## 2. Decide on the plan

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
  - Run git commands for it as `cd <worktree> && git ...`, so the commit and push hooks check the worktree, not the main checkout.
  - Remove it as soon as the branch is pushed (`open-pr` says when). A leftover worktree blocks the user from switching to that branch.

## 4. Update Linear

Move the ticket to `In Progress` once the branch is ready. Leave it alone if it is already `In Progress` or `In Review`.
