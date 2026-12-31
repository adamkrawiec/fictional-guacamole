---

name: start-ticket
description: Plan a Linear ticket and set up its branch without implementing it - plan, review the plan, branch from the latest main, move to In Progress. Use only when asked to plan a ticket or set up its branch without doing the work, or as the first step of ticket-to-pr.
---

Input: a Linear ticket identifier, e.g. `AKP-11`. If none is given, ask for one.

## 1. Read the ticket and plan

- Fetch the ticket's title, description, comments, status and `gitBranchName` from Linear. If it is `Done` or `Canceled`, ask before going on.
- Hand the ticket identifier to the `ticket-planner` subagent (it runs on Opus at high effort). It reads the ticket, its comments and the code, and returns a plan that answers the `planning-work` questions (terraform, CI/CD, new dependencies).
- If the plan says the ticket is too thin to know what "done" means, ask before coding.

## 2. Review the plan

Always do this before any code is written, also when you had to write the plan yourself because the planner failed.

- Hand these to the `plan-reviewer` subagent (it runs on Sonnet at high effort): the ticket identifier, the ticket's full text with its comments (it can't open Linear), the whole plan, and the path of the checkout to read.
- **Must fix:** check each one against the code and correct the plan. If you disagree with one, keep the plan as it is and say why when you state the plan.
- **Suggestions:** take the ones that make the plan better without widening the ticket's scope.
- **Questions for the user:** ask them before coding.
- Run one review per plan. Review again only if the fixes changed the approach, and at most once.
- If the reviewer can't run, say so when you state the plan, and go on.

## 3. Decide on the plan

- New dependency, infra change or CI change: stop, present the plan, wait for approval.
- Terraform changes: follow `terraform-change-handoff`.
- GitHub Actions changes: follow `github-workflow` (workflow change first, code after).
- Otherwise state the plan in a few lines, with the reviewer's verdict and what changed because of it, and continue.

## 4. Create the branch

New work always starts from the latest `main`. Never stash, discard or switch away from someone's work.

- `git fetch origin`. If the branch from `gitBranchName` already exists locally or on origin, ask whether to continue on it or start fresh.
- **Checkout clean and on `main`:** `git pull --ff-only origin main` (if it can't fast-forward, stop and ask), then `git switch -c <gitBranchName>`.
- **Checkout dirty, or on another branch:** the user may be working there, so leave it alone. Work in a git worktree in the session scratchpad instead:
  - `git worktree add -b <gitBranchName> <scratchpad>/wt-<ticket> origin/main`
  - `pnpm install --frozen-lockfile` inside it before running anything.
  - Run git commands for it as `cd <worktree> && git ...`, so the commit and push hooks check the worktree, not the main checkout.
  - Remove it as soon as the branch is pushed (`open-pr` says when). A leftover worktree blocks the user from switching to that branch.

## 5. Update Linear

Move the ticket to `In Progress` once the branch is ready. Leave it alone if it is already `In Progress` or `In Review`.
